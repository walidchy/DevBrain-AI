\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA IF NOT EXISTS catalog;
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=6) AS apply_ai \gset
\if :apply_ai
CREATE TABLE catalog.conversation(
 id uuid PRIMARY KEY,
 repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE,
 title text NOT NULL,
 model text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE catalog.conversation_message(
 id uuid PRIMARY KEY,
 conversation_id uuid NOT NULL REFERENCES catalog.conversation ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('user','assistant','system')),
 content text NOT NULL,
 evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX conversation_by_repo ON catalog.conversation(repo_id,updated_at DESC);
CREATE INDEX conversation_messages ON catalog.conversation_message(conversation_id,created_at);
INSERT INTO catalog.schema_version(version) VALUES(6);
\endif
COMMIT;
