ALTER TABLE staff_invites DROP CONSTRAINT staff_invites_role_check,
 ADD CHECK (role IN ('owner','warden','accountant','resident'));
CREATE UNIQUE INDEX pending_owner_org ON staff_invites(organization_id) WHERE role='owner';
CREATE UNIQUE INDEX pending_owner_email ON staff_invites(email) WHERE role='owner';
