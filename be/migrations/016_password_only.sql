-- Disabling mail must never unlock accounts awaiting email verification.
ALTER TABLE accounts ADD COLUMN password_only boolean NOT NULL DEFAULT false;
