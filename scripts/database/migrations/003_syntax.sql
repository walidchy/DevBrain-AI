\set ON_ERROR_STOP on
BEGIN;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=3) AS apply_syntax \gset
\if :apply_syntax
CREATE TABLE catalog.syntax_run (
 scan_id uuid PRIMARY KEY REFERENCES catalog.scan ON DELETE CASCADE,
 started_at timestamptz NOT NULL DEFAULT clock_timestamp(), finished_at timestamptz,
 supported integer NOT NULL, unsupported integer NOT NULL,
 processed integer NOT NULL DEFAULT 0, reused integer NOT NULL DEFAULT 0, failures integer NOT NULL DEFAULT 0
);
CREATE TABLE catalog.file_syntax (
 file_id uuid PRIMARY KEY REFERENCES catalog.indexed_file ON DELETE CASCADE,
 scan_id uuid NOT NULL REFERENCES catalog.scan ON DELETE CASCADE,
 attempt_hash text NOT NULL, contract text NOT NULL, status text NOT NULL,
 success_hash text, facts jsonb
);
-- The previous successful document may survive a failed attempt; this view only serves current spans.
CREATE VIEW catalog.current_syntax AS
SELECT f.repo_id,f.id AS file_id,f.path,f.language,f.hash,s.contract,s.facts
FROM catalog.indexed_file f JOIN catalog.file_syntax s ON s.file_id=f.id
WHERE s.status='ok' AND f.hash=s.attempt_hash AND f.hash=s.success_hash;
CREATE VIEW catalog.syntax_symbol AS
SELECT c.repo_id,c.file_id,c.path,c.hash,c.contract,d.ordinality-1 AS symbol_id,d.record AS symbol
FROM catalog.current_syntax c CROSS JOIN LATERAL
jsonb_array_elements(c.facts->'definitions') WITH ORDINALITY AS d(record,ordinality);
INSERT INTO catalog.schema_version(version) VALUES(3);
\endif
COMMIT;
