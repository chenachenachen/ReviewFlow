import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";

export const command = z.object({
  expectedRevision: z.string().regex(/^[1-9][0-9]{0,18}$/),
  versionId: z.string().min(1).max(200),
  operation: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("resolve"),
      issueId: z.string().min(1),
      resolution: z.string().trim().min(1).max(5000),
    }),
    z.object({
      type: z.literal("review"),
      status: z.enum([
        "pending",
        "approved",
        "rejected",
        "needs_clarification",
      ]),
    }),
    z.object({
      type: z.literal("save"),
      content: z.string().trim().min(1).max(20000),
    }),
    z.object({ type: z.literal("release") }),
  ]),
});
export class WorkflowError extends Error {
  readonly status: number;
  constructor(message: string, status = 422) {
    super(message);
    this.status = status;
  }
}

// Caller owns the transaction. Every change locks the same requirement first.
export async function applyCommand(
  db: PoolClient,
  id: string,
  input: z.infer<typeof command>,
) {
  const { versionId, expectedRevision, operation: op } = input;
  const {
    rows: [r],
  } = await db.query("SELECT * FROM requirements WHERE id=$1 FOR UPDATE", [id]);
  if (!r) throw new WorkflowError("Requirement not found.", 404);
  if (
    String(r.revision) !== expectedRevision ||
    r.latest_version_id !== versionId
  )
    throw new WorkflowError(
      "This requirement changed. Reload and review the latest version.",
      409,
    );
  const {
    rows: [v],
  } = await db.query(
    "SELECT * FROM requirement_versions WHERE id=$1 AND requirement_id=$2",
    [versionId, id],
  );
  if (!v) throw new WorkflowError("Missing version.", 409);
  const status = v.review_status;
  let eventVersion = versionId;
  let action: string;
  let details: Record<string, unknown>;
  switch (op.type) {
    case "resolve": {
      if (!["pending", "needs_clarification"].includes(status))
        throw new WorkflowError("Review closed.");
      const result = await db.query(
        `UPDATE issues SET status='resolved',resolution=$1
        WHERE id=$2 AND requirement_version_id=$3 AND status='open'`,
        [op.resolution, op.issueId, versionId],
      );
      if (!result.rowCount)
        throw new WorkflowError("Issue unavailable for this version.");
      action = "issue_resolved";
      details = { issueId: op.issueId, resolution: op.resolution };
      break;
    }
    case "review": {
      const next = op.status;
      if (
        next === "pending"
          ? status !== "needs_clarification"
          : status !== "pending"
      )
        throw new WorkflowError("Invalid review transition.");
      if (
        next === "approved" &&
        (
          await db.query(
            "SELECT 1 FROM issues WHERE requirement_version_id=$1 AND status='open' LIMIT 1",
            [versionId],
          )
        ).rowCount
      )
        throw new WorkflowError("Resolve open issues first.");
      await db.query(
        "UPDATE requirement_versions SET review_status=$1 WHERE id=$2",
        [next, versionId],
      );
      action = {
        approved: "approved",
        rejected: "rejected",
        needs_clarification: "clarification_requested",
        pending: "review_resumed",
      }[next];
      details = { previousStatus: status, newStatus: next };
      break;
    }
    case "release": {
      if (status !== "approved" || r.effective_version_id === versionId)
        throw new WorkflowError(
          "Only an unreleased approved version can be released.",
        );
      await db.query(
        "UPDATE requirements SET effective_version_id=$1 WHERE id=$2",
        [versionId, id],
      );
      action = "released";
      details = {
        previousEffectiveVersionId: r.effective_version_id,
        newEffectiveVersionId: versionId,
      };
      break;
    }
    case "save": {
      if (v.content.trim() === op.content)
        throw new WorkflowError("No changes to save.");
      const number = v.version_number + 1;
      eventVersion = id + "-V" + number;
      await db.query(
        `INSERT INTO requirement_versions(id,requirement_id,version_number,content,category)
        VALUES($1,$2,$3,$4,$5)`,
        [eventVersion, id, number, op.content, v.category],
      );
      await db.query(
        `INSERT INTO version_source_references(document_id,requirement_id,version_id,source_reference_id)
        SELECT document_id,requirement_id,$1,source_reference_id FROM version_source_references WHERE version_id=$2`,
        [eventVersion, versionId],
      );
      const old = await db.query(
        "SELECT id,type,description FROM issues WHERE requirement_version_id=$1",
        [versionId],
      );
      for (const issue of old.rows) {
        const copy = "ISS-" + randomUUID();
        await db.query(
          "INSERT INTO issues(id,requirement_version_id,type,description) VALUES($1,$2,$3,$4)",
          [copy, eventVersion, issue.type, issue.description],
        );
        await db.query(
          `INSERT INTO issue_source_references(issue_id,version_id,source_reference_id)
          SELECT $1,$2,source_reference_id FROM issue_source_references WHERE issue_id=$3`,
          [copy, eventVersion, issue.id],
        );
      }
      await db.query(
        "UPDATE requirements SET latest_version_id=$1 WHERE id=$2",
        [eventVersion, id],
      );
      action = "version_created";
      details = {
        previousVersionId: versionId,
        previousContent: v.content,
        newContent: op.content,
      };
      break;
    }
  }
  await db.query("UPDATE requirements SET revision=revision+1 WHERE id=$1", [
    id,
  ]);
  await db.query(
    `INSERT INTO review_events(id,requirement_id,version_id,action,actor,details,occurred_at)
    VALUES($1,$2,$3,$4,'Reviewer',$5,clock_timestamp())`,
    ["EVT-" + randomUUID(), id, eventVersion, action, details],
  );
  return r.document_id as string;
}
