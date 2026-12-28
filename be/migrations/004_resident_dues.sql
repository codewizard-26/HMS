CREATE TABLE dues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  stay_id uuid NOT NULL REFERENCES stays,
  description text NOT NULL,
  due_on date NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  paid integer NOT NULL DEFAULT 0 CHECK (paid BETWEEN 0 AND amount),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX dues_by_stay ON dues(stay_id);

CREATE TABLE receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  due_id uuid NOT NULL REFERENCES dues,
  amount integer NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('Cash', 'UPI', 'Bank transfer')),
  reference text NOT NULL DEFAULT '',
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX receipts_by_due ON receipts(due_id);
