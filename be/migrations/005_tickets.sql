CREATE TABLE tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms,
  stay_id uuid REFERENCES stays,
  kind text NOT NULL CHECK (kind IN ('Complaint','Maintenance')),
  title text NOT NULL,
  details text NOT NULL,
  priority text NOT NULL CHECK (priority IN ('Normal','High','Urgent')),
  created_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 0
);
CREATE INDEX tickets_by_room ON tickets(room_id);

CREATE TABLE ticket_updates (
  ticket_id uuid NOT NULL REFERENCES tickets,
  version integer NOT NULL,
  status text NOT NULL CHECK (status IN ('Open','In progress','Resolved')),
  assignee text NOT NULL,
  note text NOT NULL,
  author text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(ticket_id, version)
);
