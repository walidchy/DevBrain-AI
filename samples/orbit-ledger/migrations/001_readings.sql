CREATE TABLE sensor (
  id     text PRIMARY KEY,
  label  text NOT NULL,
  unit   text NOT NULL CHECK (unit IN ('C', 'hPa', 'm/s')),
  gain   double precision NOT NULL DEFAULT 1,
  shift  double precision NOT NULL DEFAULT 0
);

CREATE TABLE reading (
  sensor     text NOT NULL REFERENCES sensor (id),
  taken_at   timestamptz NOT NULL,
  raw        double precision NOT NULL,
  value      double precision NOT NULL,
  PRIMARY KEY (sensor, taken_at)
);

CREATE INDEX reading_day ON reading (taken_at DESC);
