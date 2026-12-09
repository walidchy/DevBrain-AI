\set ON_ERROR_STOP on
BEGIN;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=7) AS apply_embeddings \gset
\if :apply_embeddings
ALTER TABLE catalog.indexed_file
  ADD CONSTRAINT indexed_file_repo_id_id_unique UNIQUE(repo_id,id);
CREATE TABLE catalog.ai_embedding(
 repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE,
 file_id uuid NOT NULL,
 path text NOT NULL,
 language text NOT NULL,
 symbol text NOT NULL DEFAULT '',
 content_hash text NOT NULL,
 source_revision text NOT NULL DEFAULT '',
 start_line integer NOT NULL CHECK(start_line>0),
 end_line integer NOT NULL CHECK(end_line>=start_line),
 model text NOT NULL,
 dimensions integer NOT NULL CHECK(dimensions BETWEEN 1 AND 4096),
 vector jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(file_id,start_line,model),
 FOREIGN KEY(repo_id,file_id) REFERENCES catalog.indexed_file(repo_id,id) ON DELETE CASCADE
);
CREATE INDEX ai_embedding_repo_model ON catalog.ai_embedding(repo_id,model);
INSERT INTO catalog.schema_version(version) VALUES(7);
\endif
COMMIT;
