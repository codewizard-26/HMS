CREATE TABLE activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations,
  actor text NOT NULL,
  role text NOT NULL,
  action text NOT NULL,
  subject uuid,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_by_org ON activity(organization_id,id DESC);

-- Session credentials and invitation codes must never enter the activity log.
CREATE FUNCTION log_session_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO activity(organization_id,actor,role,action,subject)
  SELECT organization_id,email,role,
    CASE WHEN TG_OP='INSERT' THEN 'Session started' ELSE 'Session revoked' END,id
  FROM accounts WHERE id=CASE WHEN TG_OP='INSERT' THEN NEW.account_id ELSE OLD.account_id END;
  RETURN NULL;
END $$;
CREATE TRIGGER session_event AFTER INSERT OR DELETE ON sessions
FOR EACH ROW EXECUTE FUNCTION log_session_event();
