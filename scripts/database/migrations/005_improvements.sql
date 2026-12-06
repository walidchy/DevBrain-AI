\set ON_ERROR_STOP on
BEGIN;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=5) AS apply_improvements \gset
\if :apply_improvements
CREATE TABLE catalog.improvement (
 id uuid PRIMARY KEY,
 repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE,
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
 notes text NOT NULL CHECK(length(notes)<=4000),
 priority text NOT NULL CHECK(priority IN ('Low','Normal','High')),
 status text NOT NULL CHECK(status IN ('Open','In progress','Done')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX improvements_by_repo ON catalog.improvement(repo_id,updated_at DESC);
INSERT INTO catalog.schema_version(version) VALUES(5);
\endif
COMMIT;
