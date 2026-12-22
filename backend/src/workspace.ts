import type { PoolClient } from "pg";

// One read snapshot, including earlier versions. This demo uses one document.
export async function readWorkspace(db: PoolClient, documentId: string) {
  async function rows(sql: string) {
    return (await db.query(sql, [documentId])).rows;
  }
  const [sampleDocument] = await rows(
    'SELECT id,title,content,created_at AS "createdAt" FROM documents WHERE id=$1',
  );
  if (!sampleDocument) return null;
  const requirements =
    await rows(`SELECT id,document_id AS "documentId", latest_version_id AS "latestVersionId",
    effective_version_id AS "effectiveVersionId", revision::text AS revision
    FROM requirements WHERE document_id=$1 ORDER BY id`);
  const requirementVersions =
    await rows(`SELECT v.id,v.requirement_id AS "requirementId",
    v.version_number AS "versionNumber", v.content,coalesce(v.category,'other') AS category,
    v.review_status AS "reviewStatus",v.created_at AS "createdAt",
    ARRAY(SELECT source_reference_id FROM version_source_references WHERE version_id=v.id ORDER BY source_reference_id) AS "sourceReferenceIds"
    FROM requirement_versions v JOIN requirements r ON r.id=v.requirement_id
    WHERE r.document_id=$1 ORDER BY v.requirement_id,v.version_number`);
  const sourceReferences =
    await rows(`SELECT id,document_id AS "documentId", start_offset AS "startOffset",
    end_offset AS "endOffset",excerpt FROM source_references WHERE document_id=$1 ORDER BY start_offset`);
  const issues =
    await rows(`SELECT i.id, i.requirement_version_id AS "requirementVersionId", i.type,
    i.description,i.status,i.resolution,i.created_at AS "createdAt",
    ARRAY(SELECT source_reference_id FROM issue_source_references WHERE issue_id=i.id ORDER BY source_reference_id) AS "sourceReferenceIds"
    FROM issues i JOIN requirement_versions v ON v.id=i.requirement_version_id
    JOIN requirements r ON r.id=v.requirement_id WHERE r.document_id=$1 ORDER BY i.created_at,i.id`);
  const reviewEvents =
    await rows(`SELECT e.id,e.requirement_id AS "requirementId",e.version_id AS "versionId",
    e.action,e.actor,e.occurred_at AS "timestamp",e.details FROM review_events e
    JOIN requirements r ON r.id=e.requirement_id WHERE r.document_id=$1 ORDER BY e.occurred_at,e.id`);
  return {
    sampleDocument,
    requirements,
    requirementVersions,
    sourceReferences,
    issues,
    reviewEvents,
  };
}
