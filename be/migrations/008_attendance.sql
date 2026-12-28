CREATE TABLE attendance (
  stay_id uuid NOT NULL REFERENCES stays,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  status text NOT NULL CHECK(status IN ('Present','Absent')),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(stay_id,day)
);
CREATE TABLE leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stay_id uuid NOT NULL REFERENCES stays,
  starts date NOT NULL,
  ends date NOT NULL,
  reason text NOT NULL,
  decision text NOT NULL DEFAULT 'Pending' CHECK(decision IN ('Pending','Approved','Declined')),
  reviewed_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK(ends-starts BETWEEN 0 AND 89)
);
CREATE INDEX leave_by_stay ON leave_requests(stay_id);
CREATE TABLE leave_days (
  stay_id uuid NOT NULL REFERENCES stays,
  day date NOT NULL,
  request_id uuid NOT NULL REFERENCES leave_requests,
  PRIMARY KEY(stay_id,day)
);
