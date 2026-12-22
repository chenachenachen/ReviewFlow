import { Router, json } from "express";
import { pool } from "../db.js";
import { readWorkspace } from "../workspace.js";
import { command, applyCommand, WorkflowError } from "../workflow.js";

const router = Router();
router.get("/workspace", async (req, res) => {
  const db = await pool.connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const result = await readWorkspace(
      db,
      String(req.query.documentId ?? "DOC-001"),
    );
    await db.query("COMMIT");
    if (!result) res.status(404).json({ error: "Document not found." });
    else res.json(result);
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
});

router.post(
  "/requirements/:id/actions",
  json({ limit: "128kb" }),
  async (req, res) => {
    const input = command.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "Check the submitted text and version." });
      return;
    }
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const documentId = await applyCommand(db, req.params.id, input.data);
      const result = await readWorkspace(db, documentId);
      await db.query("COMMIT");
      res.json(result);
    } catch (error) {
      await db.query("ROLLBACK");
      if (error instanceof WorkflowError)
        res.status(error.status).json({ error: error.message });
      else throw error;
    } finally {
      db.release();
    }
  },
);
export default router;
