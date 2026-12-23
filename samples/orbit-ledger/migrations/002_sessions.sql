CREATE TABLE observer_session (
  digest      bytea PRIMARY KEY,
  observer    text NOT NULL,
  expires_at  timestamptz NOT NULL
);

CREATE INDEX observer_session_expiry ON observer_session (expires_at);
