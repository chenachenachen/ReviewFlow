import { Router } from "express";
import { pool } from "../db.js";

const router = Router();
const selectLatest = `
  SELECT r.id, r.document_id AS "documentId",
         r.latest_version_id AS "latestVersionId",
         r.effective_version_id AS "effectiveVersionId",
         r.revision::text AS revision,
         v.version_number AS "versionNumber", v.content, v.category,
         v.review_status AS "reviewStatus", v.created_at AS "createdAt",
         (SELECT count(*)::int FROM issues i
          WHERE i.requirement_version_id = v.id AND i.status = 'open') AS "openIssueCount",
         ARRAY(SELECT s.source_reference_id FROM version_source_references s
               WHERE s.version_id = v.id ORDER BY s.source_reference_id) AS "sourceReferenceIds"
    FROM requirements r
    JOIN requirement_versions v ON v.id = r.latest_version_id
`;

router.get("/", async (_req, res, next) => {
  try {
    const result = await pool.query(selectLatest + " ORDER BY r.id");
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(selectLatest + " WHERE r.id = $1", [req.params.id]);
    if (!result.rows.length) {
      res.status(404).json({error: "Requirement not found"});
      return;
    }
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

export default router;
