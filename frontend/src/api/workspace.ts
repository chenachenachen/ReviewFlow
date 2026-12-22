import type { Workflow } from "../domain/workflow";
import type {
  Document,
  SourceReference,
  Requirement,
  ReviewStatus,
} from "../types/requirement";

export type Workspace = Omit<Workflow, "requirements"> & {
  requirements: (Requirement & { revision: string })[];
  sampleDocument: Document;
  sourceReferences: SourceReference[];
};
export type Command =
  | { type: "resolve"; issueId: string; resolution: string }
  | { type: "save"; content: string }
  | { type: "review"; status: ReviewStatus }
  | { type: "release" };

export class Conflict extends Error {}
async function request(path: string, options: RequestInit): Promise<Workspace> {
  const response = await fetch(path, { cache: "no-store", ...options });
  const data = await response.json().catch(() => null);
  if (response.status === 409) throw new Conflict(data?.error);
  if (!response.ok || !Array.isArray(data?.requirements))
    throw new Error(
      data?.error || "Workspace unavailable. Check the API server.",
    );
  if (!data.requirements.length)
    throw new Error("No requirements found. Check the database seed.");
  return data;
}
export function loadWorkspace(signal?: AbortSignal) {
  return request("/api/workspace", { signal });
}
export function submit(
  requirement: Workspace["requirements"][number],
  operation: Command,
) {
  return request(
    "/api/requirements/" + encodeURIComponent(requirement.id) + "/actions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        expectedRevision: requirement.revision,
        versionId: requirement.latestVersionId,
        operation,
      }),
    },
  );
}

// Preserve the revision that other tabs or drafts in this workspace were based on.
export function replaceRequirement(
  current: Workspace,
  next: Workspace,
  id: string,
): Workspace {
  const owns = (row: { requirementId: string }) => row.requirementId === id;
  const previousIds = new Set(
    current.requirementVersions.filter(owns).map((v) => v.id),
  );
  const nextIds = new Set(
    next.requirementVersions.filter(owns).map((v) => v.id),
  );
  const selected = next.requirements.find((r) => r.id === id);
  if (!selected) throw new Error("Requirement unavailable. Reload the page.");
  return {
    ...current,
    requirements: current.requirements.map((r) => (r.id === id ? selected : r)),
    requirementVersions: [
      ...current.requirementVersions.filter((v) => !owns(v)),
      ...next.requirementVersions.filter(owns),
    ],
    issues: [
      ...current.issues.filter((i) => !previousIds.has(i.requirementVersionId)),
      ...next.issues.filter((i) => nextIds.has(i.requirementVersionId)),
    ],
    reviewEvents: [
      ...current.reviewEvents.filter((e) => !owns(e)),
      ...next.reviewEvents.filter(owns),
    ],
  };
}
