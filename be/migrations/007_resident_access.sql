ALTER TABLE accounts DROP CONSTRAINT accounts_role_check,
 ADD COLUMN stay_id uuid UNIQUE REFERENCES stays,
 ADD CHECK (role IN ('owner','warden','accountant','resident')),
 ADD CHECK ((role='resident') = (stay_id IS NOT NULL));

ALTER TABLE staff_invites DROP CONSTRAINT staff_invites_role_check,
 ADD COLUMN stay_id uuid REFERENCES stays,
 ADD CHECK (role IN ('warden','accountant','resident')),
 ADD CHECK ((role='resident') = (stay_id IS NOT NULL));
CREATE INDEX invites_by_stay ON staff_invites(stay_id);
