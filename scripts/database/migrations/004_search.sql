\set ON_ERROR_STOP on
BEGIN;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=4) AS apply_search \gset
\if :apply_search
CREATE TABLE catalog.search_chunk (
 file_id uuid NOT NULL REFERENCES catalog.indexed_file ON DELETE CASCADE,
 content_hash text NOT NULL,
 version integer NOT NULL,
 start_line integer NOT NULL CHECK(start_line>0),
 end_line integer NOT NULL CHECK(end_line>=start_line),
 terms tsvector NOT NULL,
 PRIMARY KEY(file_id,start_line)
);
CREATE INDEX search_terms ON catalog.search_chunk USING gin(terms);
INSERT INTO catalog.schema_version(version) VALUES(4);
\endif
COMMIT;
