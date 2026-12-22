# 09 — ReviewFlow Database Design

**2026-12-21 · Proposed MVP design**  
Target: React + TypeScript → REST/JSON → Node.js + TypeScript → PostgreSQL.  
Baseline: REF-004 frontend behavior. Migration: [001_initial.sql](../backend/database/migrations/001_initial.sql).

## 1. What must survive a refresh?

R01 has an approved, released V1 (“within 5 seconds”). A reviewer saves a stricter V2 (“within 3 seconds”). The workspace opens V2 for review while consumers continue using V1.

| Action | Latest | Effective | V2 review status |
|---|---|---|---|
| Save V2 | V2 | V1 | pending |
| Approve V2 | V2 | V1 | approved |
| Release V2 | V2 | V2 | approved |

The requirement has a stable identity. Each version owns its text, review status, issues and evidence. Approval and release are separate decisions. A previous release stays in history. Derive “Historical” and “Effective” from the pointers, so an older version can carry both labels.

## 2. Relationships

~~~mermaid
erDiagram
  DOCUMENTS ||--o{ REQUIREMENTS : contains
  DOCUMENTS ||--o{ SOURCE_REFERENCES : identifies
  REQUIREMENTS ||--|{ REQUIREMENT_VERSIONS : owns
  REQUIREMENT_VERSIONS ||--o{ ISSUES : raises
  REQUIREMENT_VERSIONS ||--o{ REVIEW_EVENTS : records
  REQUIREMENT_VERSIONS ||--o{ VERSION_SOURCE_REFERENCES : cites
  SOURCE_REFERENCES ||--o{ VERSION_SOURCE_REFERENCES : supports
~~~

Read each line from left to right. A version may cite several passages. A passage may support several versions. The seventh table stores each link once.

## 3. Table design

The companion migration defines all column types and constraints. Primary IDs are text to preserve demo IDs such as R01-V2. Timestamps use timestamptz. The API maps snake_case to the existing camelCase properties.

| Table | Stored fields and purpose |
|---|---|
| documents | id, title, content, created_at. Keep each imported document as an immutable snapshot. |
| requirements | id, document_id, latest_version_id, nullable effective_version_id, revision. The two pointers must belong to this requirement. |
| requirement_versions | id, requirement_id, version_number, content, review_status, created_at. Version numbers are positive and unique within a requirement. |
| source_references | id, document_id, start_offset, end_offset, excerpt. Proposed offsets use JavaScript UTF-16 units, zero-based with an exclusive end. Validate against the original text at import. |
| version_source_references | version_id + source_reference_id form the key. document_id and requirement_id enforce that both belong to the same document. Return the links as sourceReferenceIds. |
| issues | id, requirement_version_id, type, description, status, resolution, created_at. An open issue has no resolution. A resolved issue requires text. |
| review_events | id, requirement_id, version_id, action, actor, occurred_at, details. Map occurred_at to timestamp. Store action-specific context as JSONB. |

**First insert.** Generate the requirement and V1 IDs first. Within one transaction insert the requirement pointing to V1, then insert V1. PostgreSQL checks the two version pointers at commit. A missing version fails the transaction.

**Read paths.** Join the two pointers separately. Load issues for the selected version. Sort versions by version_number descending and events by occurred_at descending. The migration indexes version numbers, issue status per version and event time per requirement.

~~~sql
SELECT r.id, latest.content AS review_text, latest.review_status,
       live.content AS effective_text, r.revision
FROM requirements r
JOIN requirement_versions latest ON latest.id = r.latest_version_id
LEFT JOIN requirement_versions live ON live.id = r.effective_version_id
ORDER BY r.id;
~~~

The left join keeps unreleased requirements visible.

## 4. Rules enforced by the Node.js service

| Command | Required state | Changes in one transaction |
|---|---|---|
| Resolve issue | Latest version pending or needs_clarification, issue open, nonblank explanation | Resolve only the specified issue and record issue_resolved. |
| Request clarification / resume | pending / needs_clarification respectively | Change status and record clarification_requested / review_resumed. |
| Approve | Latest pending version, zero open issues | Mark approved and log approved. Keep the effective pointer unchanged. |
| Reject | Latest pending version | Mark rejected and log rejected. |
| Save edited text | Latest base version, changed nonblank text | Insert pending version, copy evidence links and reopen copies of all previous issues with new IDs. Move latest only. Log version_created against the new version. |
| Release | Latest version approved and not already effective | Move the effective pointer and log released with previous and new IDs. |

Preserve previous text, issues and events. Approved and rejected versions are closed to direct edits. The UI keeps selection, unsaved drafts and editing restrictions locally. Recheck all persisted rules on the server. Use parameterized queries. Only the server connects to PostgreSQL.

## 5. Concurrent edits and failed writes

Proposed API addition: return revision with each requirement. Every write sends expectedRevision and the target version ID. Revision counts successful changes, including issue and status updates that do not create a version.

1. Begin a transaction and lock the requirement row with SELECT ... FOR UPDATE. All writers must take this lock first.
2. Compare the submitted revision and version with the stored revision and latest ID. On conflict roll back and return HTTP 409. Preserve the user's draft and ask them to review the latest state.
3. Recheck the command rules, apply changes, append one event and increment revision once.
4. Commit and return the new state. Roll back every change if any step fails.

The database enforces ownership, uniqueness and allowed values. The service enforces transitions, approval eligibility and append-only history. The migration alone does not enforce those policies.

## 6. Local verification and scope

From the repository root, against a fresh reviewflow_dev database:

~~~sh
psql -X -v ON_ERROR_STOP=1 -d reviewflow_dev -f backend/db/migrations/001_initial.sql
psql -d reviewflow_dev -c '\dt'
~~~

Expect seven tables. Apply once. Import the sample data separately after confirming actual document fields, IDs and offsets. Keep credentials outside Git.

- [ ] Import a requirement and V1 in one transaction. Verify no release is shown.
- [ ] An open issue blocks approval. Resolve it, approve and release V1.
- [ ] Save and approve V2. Verify V1 remains effective until release.
- [ ] Submit two changes from one revision. Only the first succeeds.
- [ ] Force event insertion to fail. Verify no partial update remains.
- [ ] Reload and confirm source links, history and effective content persist.

MVP assumptions: one document per requirement, simulated reviewer, no privileged approval override. Add authorization and a dedicated audit action before enabling exceptions. Real-time updates and AI extraction are deferred.

## 7. Documentation alignment

Update 03 (domain field mappings), 04 (runtime, data access, deployment diagram) and 05 (record the stack change and clarify separate atomic approval and release). Preserve historical decisions and mark superseded choices. Check setup instructions, roadmap and tests for obsolete commands. Keep 08 as the historical refactoring record.
