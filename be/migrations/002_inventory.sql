CREATE TABLE properties (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id uuid NOT NULL REFERENCES organizations,
 name text NOT NULL,
 UNIQUE (organization_id,name)
);
CREATE TABLE rooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 property_id uuid NOT NULL REFERENCES properties,
 number text NOT NULL,
 capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 100),
 UNIQUE (property_id,number)
);
