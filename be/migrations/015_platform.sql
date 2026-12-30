ALTER TABLE organizations ADD COLUMN suspended_at timestamptz;

-- Support organization views and account lists without scanning unrelated tenants.
CREATE INDEX accounts_org_email ON accounts(organization_id, email);
CREATE INDEX organizations_name_id ON organizations(lower(name), id);
