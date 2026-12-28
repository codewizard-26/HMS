CREATE TABLE visits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 stay_id uuid NOT NULL REFERENCES stays,
 guest text NOT NULL,
 purpose text NOT NULL,
 expected date NOT NULL,
 state text NOT NULL DEFAULT 'Pending' CHECK (state IN ('Pending','Approved','Declined','Inside','Left')),
 reviewed_by text,
 entered_at timestamptz,
 exited_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX visits_by_stay ON visits(stay_id,expected);
CREATE UNIQUE INDEX current_visit ON visits(stay_id,lower(guest),expected)
 WHERE state IN ('Pending','Approved','Inside');
