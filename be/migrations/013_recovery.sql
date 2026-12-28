ALTER TABLE accounts ADD COLUMN verified_at timestamptz;
CREATE TABLE account_codes (
 account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 purpose text NOT NULL CHECK(purpose IN ('verify','reset')),
 code_hash text NOT NULL,
 issued_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '20 minutes',
 PRIMARY KEY(account_id,purpose)
);
