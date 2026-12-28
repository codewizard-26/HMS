CREATE TABLE subscription_preferences (
 organization_id uuid PRIMARY KEY REFERENCES organizations,
 cycle text NOT NULL CHECK(cycle IN ('Monthly','Annual')),
 contact text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
