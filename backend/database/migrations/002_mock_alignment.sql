-- Apply once after 001_initial.sql. Existing rows are preserved.
BEGIN;
ALTER TABLE requirement_versions ADD COLUMN category text;
ALTER TABLE issues ADD CONSTRAINT issue_version_pair UNIQUE (id, requirement_version_id);
CREATE TABLE issue_source_references (
  issue_id text NOT NULL,
  version_id text NOT NULL,
  source_reference_id text NOT NULL,
  PRIMARY KEY (issue_id, source_reference_id),
  FOREIGN KEY (issue_id, version_id) REFERENCES issues(id, requirement_version_id),
  FOREIGN KEY (version_id, source_reference_id)
    REFERENCES version_source_references(version_id, source_reference_id)
);
ALTER TABLE review_events DROP CONSTRAINT review_events_action_check,
  ADD CONSTRAINT review_events_action_check CHECK (action IN
    ('requirement_created','version_created','issue_resolved','approved','rejected',
     'clarification_requested','review_resumed','released'));
COMMIT;
