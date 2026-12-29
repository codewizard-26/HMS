ALTER TABLE accounts DROP CONSTRAINT accounts_role_check,
 ADD CHECK (role IN ('owner','warden','accountant','resident','super_admin'));

-- Only the demo fixture marks an organization for the preview dashboard.
ALTER TABLE organizations ADD COLUMN is_demo boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX one_demo_organization ON organizations(is_demo) WHERE is_demo;
