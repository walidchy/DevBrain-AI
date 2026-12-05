\set ON_ERROR_STOP on
\getenv app_password DEVBRAIN_BOOTSTRAP_APP
-- The admin connection is limited to provisioning. The runtime only needs CONNECT.
SELECT format('CREATE ROLE devbrain_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'devbrain_app') \gexec
SELECT 'CREATE DATABASE devbrain'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'devbrain') \gexec
REVOKE ALL ON DATABASE devbrain FROM PUBLIC;
GRANT CONNECT ON DATABASE devbrain TO devbrain_app;
\connect devbrain
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
