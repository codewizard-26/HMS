import type { Role } from "../../auth/session";
import { today } from "../../dues/data";
import { read } from "../../../lib/read";
import { listStays } from "../../stays/data";
import { inventory } from "../../inventory/data";
import { publish } from "../actions";
import { MealCard, type Meal } from "./MealCard";
export async function Meals({ role, error }: { role: Role; error?: string }) {
  const staff = role !== "resident";
  const [meals, stays, stock] = await Promise.all([
    read<Meal[]>("mess"),
    staff ? listStays() : [],
    staff ? inventory() : null,
  ]);
  const properties = stock?.properties ?? [];
  const active = stays.filter((s) => !s.departed);
  return (
    <>
      {error && (
        <p role="alert">
          Check the date and property. Served meals cannot be marked twice or
          changed by residents.
        </p>
      )}
      <div className={staff ? "columns" : undefined}>
        <div>
          {!meals.length && (
            <section>
              <h3>No menus yet</h3>
              <p>Published meals appear here.</p>
            </section>
          )}
          {meals.map((meal) => (
            <MealCard
              key={meal.id}
              meal={meal}
              guests={
                staff
                  ? active.filter((s) => s.property === meal.property)
                  : null
              }
            />
          ))}
        </div>
        {staff && (
          <aside>
            {properties.length ? (
              <form action={publish}>
                <h3>Publish menu</h3>
                <label>
                  Property
                  <select name="propertyId">
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Date
                  <input
                    name="day"
                    type="date"
                    min={today()}
                    defaultValue={today()}
                    required
                  />
                </label>
                <label>
                  Meal
                  <select name="slot">
                    <option>Breakfast</option>
                    <option>Lunch</option>
                    <option>Dinner</option>
                  </select>
                </label>
                <label>
                  Menu
                  <textarea name="menu" maxLength={500} required />
                </label>
                <p>
                  Publishing the same meal for this date and property replaces
                  the menu and keeps existing responses.
                </p>
                <button>Publish menu</button>
              </form>
            ) : (
              <section>
                {role === "owner"
                  ? "Add a property before publishing a menu."
                  : "Ask the owner to add a property before publishing a menu."}
              </section>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
