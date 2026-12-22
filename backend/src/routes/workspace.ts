import { Router, json } from "express";
import { inWorkspace } from "../demo.js";
import { readWorkspace } from "../workspace.js";
import { command, applyCommand, WorkflowError } from "../workflow.js";

const router = Router();
router.get("/workspace", async (req, res) => {
  await inWorkspace(req, res, (db) =>
    readWorkspace(db, String(req.query.documentId ?? "DOC-001")),
  );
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
    try {
      await inWorkspace(req, res, async (db) => {
        const documentId = await applyCommand(db, req.params.id, input.data);
        return readWorkspace(db, documentId);
      });
    } catch (error) {
      if (error instanceof WorkflowError)
        res.status(error.status).json({ error: error.message });
      else throw error;
    }
  },
);
export default router;
