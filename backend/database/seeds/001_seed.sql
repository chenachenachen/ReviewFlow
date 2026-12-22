-- ReviewFlow demo data from mockData.ts. Run once after 002_mock_alignment.sql.
BEGIN;

INSERT INTO documents (id,title,content,created_at) VALUES
  ('DOC-001', 'Equipment Monitoring System', 'The system shall display the current status of all monitored equipment.

The system shall allow users to export historical data in CSV format.

Critical alerts shall require acknowledgment by a supervisor.

The system shall respond quickly to user interactions.

The main dashboard shall refresh every five seconds.

The main dashboard shall refresh every second.', '2026-12-13T10:00:00Z');

INSERT INTO requirements (id,document_id,latest_version_id,effective_version_id) VALUES
  ('REQ-001', 'DOC-001', 'REQ-001-V1', NULL),
  ('REQ-002', 'DOC-001', 'REQ-002-V1', NULL),
  ('REQ-003', 'DOC-001', 'REQ-003-V1', NULL),
  ('REQ-004', 'DOC-001', 'REQ-004-V1', NULL),
  ('REQ-005', 'DOC-001', 'REQ-005-V1', NULL);

INSERT INTO requirement_versions (id,requirement_id,version_number,content,category,review_status,created_at) VALUES
  ('REQ-001-V1', 'REQ-001', 1, 'Display the current status of all monitored equipment.', 'functional', 'pending', '2026-12-13T10:00:00Z'),
  ('REQ-002-V1', 'REQ-002', 1, 'Allow users to export historical data in CSV format.', 'functional', 'pending', '2026-12-13T10:00:00Z'),
  ('REQ-003-V1', 'REQ-003', 1, 'Require supervisor acknowledgment of critical alerts.', 'operational', 'pending', '2026-12-13T10:00:00Z'),
  ('REQ-004-V1', 'REQ-004', 1, 'Respond quickly to user interactions.', 'performance', 'pending', '2026-12-13T10:00:00Z'),
  ('REQ-005-V1', 'REQ-005', 1, 'Refresh the main dashboard every five seconds.', 'performance', 'pending', '2026-12-13T10:00:00Z');

INSERT INTO source_references (id,document_id,start_offset,end_offset,excerpt) VALUES
  ('REF-001', 'DOC-001', 0, 71, 'The system shall display the current status of all monitored equipment.'),
  ('REF-002', 'DOC-001', 73, 142, 'The system shall allow users to export historical data in CSV format.'),
  ('REF-003', 'DOC-001', 144, 205, 'Critical alerts shall require acknowledgment by a supervisor.'),
  ('REF-004', 'DOC-001', 207, 261, 'The system shall respond quickly to user interactions.'),
  ('REF-005', 'DOC-001', 263, 315, 'The main dashboard shall refresh every five seconds.'),
  ('REF-006', 'DOC-001', 317, 363, 'The main dashboard shall refresh every second.');

INSERT INTO version_source_references (document_id,requirement_id,version_id,source_reference_id) VALUES
  ('DOC-001', 'REQ-001', 'REQ-001-V1', 'REF-001'),
  ('DOC-001', 'REQ-002', 'REQ-002-V1', 'REF-002'),
  ('DOC-001', 'REQ-003', 'REQ-003-V1', 'REF-003'),
  ('DOC-001', 'REQ-004', 'REQ-004-V1', 'REF-004'),
  ('DOC-001', 'REQ-005', 'REQ-005-V1', 'REF-005'),
  ('DOC-001', 'REQ-005', 'REQ-005-V1', 'REF-006');

INSERT INTO issues (id,requirement_version_id,type,description,status,resolution,created_at) VALUES
  ('ISS-001', 'REQ-004-V1', 'ambiguous', 'The term ''quickly'' is not measurable.', 'open', NULL, '2026-12-13T10:00:00Z'),
  ('ISS-002', 'REQ-005-V1', 'conflicting', 'Conflicting refresh intervals: 1 second vs. 5 seconds.', 'open', NULL, '2026-12-13T10:00:00Z');

INSERT INTO issue_source_references (issue_id,version_id,source_reference_id) VALUES
  ('ISS-001', 'REQ-004-V1', 'REF-004'),
  ('ISS-002', 'REQ-005-V1', 'REF-005'),
  ('ISS-002', 'REQ-005-V1', 'REF-006');

INSERT INTO review_events (id,requirement_id,version_id,action,actor,occurred_at,details) VALUES
  ('EVT-001', 'REQ-001', 'REQ-001-V1', 'requirement_created', 'MockAIProvider', '2026-12-13T10:00:00Z', NULL),
  ('EVT-002', 'REQ-002', 'REQ-002-V1', 'requirement_created', 'MockAIProvider', '2026-12-13T10:00:00Z', NULL),
  ('EVT-003', 'REQ-003', 'REQ-003-V1', 'requirement_created', 'MockAIProvider', '2026-12-13T10:00:00Z', NULL),
  ('EVT-004', 'REQ-004', 'REQ-004-V1', 'requirement_created', 'MockAIProvider', '2026-12-13T10:00:00Z', NULL),
  ('EVT-005', 'REQ-005', 'REQ-005-V1', 'requirement_created', 'MockAIProvider', '2026-12-13T10:00:00Z', NULL);

COMMIT;

SELECT 'documents' AS table_name, count(*) AS row_count FROM documents
UNION ALL
SELECT 'requirements' AS table_name, count(*) AS row_count FROM requirements
UNION ALL
SELECT 'requirement_versions' AS table_name, count(*) AS row_count FROM requirement_versions
UNION ALL
SELECT 'source_references' AS table_name, count(*) AS row_count FROM source_references
UNION ALL
SELECT 'version_source_references' AS table_name, count(*) AS row_count FROM version_source_references
UNION ALL
SELECT 'issues' AS table_name, count(*) AS row_count FROM issues
UNION ALL
SELECT 'issue_source_references' AS table_name, count(*) AS row_count FROM issue_source_references
UNION ALL
SELECT 'review_events' AS table_name, count(*) AS row_count FROM review_events;
