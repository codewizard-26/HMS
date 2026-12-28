ALTER TABLE accounts
  ADD COLUMN role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','warden','accountant')),
  ADD COLUMN enabled boolean NOT NULL DEFAULT true;
ALTER TABLE accounts ALTER COLUMN role DROP DEFAULT;
CREATE INDEX accounts_org ON accounts(organization_id);
CREATE INDEX sessions_account ON sessions(account_id);

CREATE TABLE staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('warden','accountant')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
  UNIQUE (organization_id,email)
);
