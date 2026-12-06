\set ON_ERROR_STOP on
BEGIN;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=2) AS apply_structure \gset
\if :apply_structure
ALTER TABLE catalog.statistics ADD COLUMN structure jsonb NOT NULL DEFAULT '{}', ADD COLUMN source_lines bigint NOT NULL DEFAULT 0;
INSERT INTO catalog.schema_version(version) VALUES(2);
\endif
COMMIT;
