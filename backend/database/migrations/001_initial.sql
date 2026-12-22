-- ReviewFlow | Run once in an empty development database.
BEGIN;

CREATE TABLE documents (
  id text PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE requirements (
  id text PRIMARY KEY,
  document_id text NOT NULL REFERENCES documents(id),
  latest_version_id text NOT NULL,
  effective_version_id text,
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  UNIQUE (document_id, id)
);

CREATE TABLE requirement_versions (
  id text PRIMARY KEY,
  requirement_id text NOT NULL REFERENCES requirements(id),
  version_number integer NOT NULL CHECK (version_number > 0),
  content text NOT NULL CHECK (btrim(content) <> ''),
  review_status text NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending','needs_clarification','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requirement_id, version_number),
  UNIQUE (requirement_id, id)
);

ALTER TABLE requirements
  ADD CONSTRAINT latest_belongs_to_requirement
    FOREIGN KEY (id, latest_version_id) REFERENCES requirement_versions(requirement_id, id)
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT effective_belongs_to_requirement
    FOREIGN KEY (id, effective_version_id) REFERENCES requirement_versions(requirement_id, id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE source_references (
  id text PRIMARY KEY,
  document_id text NOT NULL REFERENCES documents(id),
  start_offset integer NOT NULL CHECK (start_offset >= 0),
  end_offset integer NOT NULL CHECK (end_offset > start_offset),
  excerpt text NOT NULL,
  UNIQUE (document_id, id)
);

CREATE TABLE version_source_references (
  document_id text NOT NULL,
  requirement_id text NOT NULL,
  version_id text NOT NULL,
  source_reference_id text NOT NULL,
  PRIMARY KEY (version_id, source_reference_id),
  FOREIGN KEY (document_id, requirement_id) REFERENCES requirements(document_id, id),
  FOREIGN KEY (requirement_id, version_id) REFERENCES requirement_versions(requirement_id, id),
  FOREIGN KEY (document_id, source_reference_id) REFERENCES source_references(document_id, id)
);

CREATE TABLE issues (
  id text PRIMARY KEY,
  requirement_version_id text NOT NULL REFERENCES requirement_versions(id),
  type text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolution text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'open' AND resolution IS NULL) OR
         (status = 'resolved' AND resolution IS NOT NULL AND btrim(resolution) <> ''))
);

CREATE TABLE review_events (
  id text PRIMARY KEY,
  requirement_id text NOT NULL,
  version_id text NOT NULL,
  action text NOT NULL CHECK (action IN
    ('version_created','issue_resolved','approved','rejected',
     'clarification_requested','review_resumed','released')),
  actor text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  details jsonb,
  FOREIGN KEY (requirement_id, version_id) REFERENCES requirement_versions(requirement_id, id)
);

CREATE INDEX issues_version_status ON issues(requirement_version_id, status);
CREATE INDEX events_requirement_time ON review_events(requirement_id, occurred_at DESC);
COMMIT;