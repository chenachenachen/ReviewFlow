import { Router } from "express";
import { inWorkspace } from "../demo.js";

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

router.get("/", async (req, res) => {
  await inWorkspace(
    req,
    res,
    async (db) => (await db.query(selectLatest + " ORDER BY r.id")).rows,
  );
});
router.get("/:id", async (req, res) => {
  await inWorkspace(
    req,
    res,
    async (db) =>
      (await db.query(selectLatest + " WHERE r.id=$1", [req.params.id]))
        .rows[0],
  );
});
export default router;
