CREATE TABLE meals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 property_id uuid NOT NULL REFERENCES properties,
 day date NOT NULL,
 slot text NOT NULL CHECK(slot IN ('Breakfast','Lunch','Dinner')),
 menu text NOT NULL,
 UNIQUE(property_id,day,slot)
);
CREATE TABLE meal_choices (
 meal_id uuid NOT NULL REFERENCES meals,
 stay_id uuid NOT NULL REFERENCES stays,
 choice text NOT NULL CHECK(choice IN ('Eating','Skipping','Served')),
 changed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(meal_id,stay_id)
);
