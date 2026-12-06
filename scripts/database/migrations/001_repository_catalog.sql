\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA IF NOT EXISTS catalog;
CREATE TABLE IF NOT EXISTS catalog.schema_version(version integer PRIMARY KEY, applied_at timestamptz DEFAULT now());
SELECT NOT EXISTS (SELECT FROM catalog.schema_version WHERE version=1) AS apply_catalog \gset
\if :apply_catalog
CREATE TABLE catalog.repository(
 id uuid PRIMARY KEY, root text NOT NULL, root_key text NOT NULL UNIQUE,
 name text NOT NULL, description text NOT NULL DEFAULT '', archived boolean NOT NULL DEFAULT false,
 imported_at timestamptz NOT NULL DEFAULT now(), last_scan_at timestamptz
);
CREATE TABLE catalog.scan(
 id uuid PRIMARY KEY, repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE,
 state text NOT NULL CHECK(state IN ('Pending','Scanning','Completed','Failed','Cancelled')),
 started_at timestamptz DEFAULT clock_timestamp(), finished_at timestamptz,
 visited integer NOT NULL DEFAULT 0, indexed integer NOT NULL DEFAULT 0,
 added integer DEFAULT 0, modified integer DEFAULT 0, deleted integer DEFAULT 0, unchanged integer DEFAULT 0,
 error text
);
CREATE UNIQUE INDEX one_active_scan ON catalog.scan(repo_id) WHERE state IN ('Pending','Scanning');
CREATE INDEX scan_history ON catalog.scan(repo_id,started_at DESC);
CREATE TABLE catalog.indexed_file(
 id uuid PRIMARY KEY, repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE,
 path text NOT NULL, language text NOT NULL, size bigint NOT NULL, lines integer NOT NULL,
 hash text NOT NULL, modified_at text NOT NULL, evidence jsonb NOT NULL, UNIQUE(repo_id,path)
);
CREATE INDEX files_by_size ON catalog.indexed_file(repo_id,size DESC);
CREATE TABLE catalog.technology(
 repo_id uuid NOT NULL REFERENCES catalog.repository ON DELETE CASCADE, name text NOT NULL,
 evidence text NOT NULL, confidence text NOT NULL, PRIMARY KEY(repo_id,name,evidence)
);
CREATE TABLE catalog.statistics(repo_id uuid PRIMARY KEY REFERENCES catalog.repository ON DELETE CASCADE,
 files integer NOT NULL, lines bigint NOT NULL, bytes bigint NOT NULL, languages jsonb NOT NULL);
CREATE TABLE catalog.git_metadata(repo_id uuid PRIMARY KEY REFERENCES catalog.repository ON DELETE CASCADE,
 branch text NOT NULL, revision text NOT NULL, remote text NOT NULL, history jsonb NOT NULL);
INSERT INTO catalog.schema_version(version) VALUES (1);
\endif
COMMIT;
