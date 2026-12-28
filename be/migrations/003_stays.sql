CREATE TABLE stays (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 room_id uuid NOT NULL REFERENCES rooms,
 bed integer NOT NULL CHECK (bed > 0),
 resident text NOT NULL,
 arrived timestamptz NOT NULL DEFAULT now(),
 departed timestamptz
);
CREATE UNIQUE INDEX one_active_stay_per_bed ON stays(room_id, bed) WHERE departed IS NULL;
CREATE INDEX stays_by_room ON stays(room_id);
