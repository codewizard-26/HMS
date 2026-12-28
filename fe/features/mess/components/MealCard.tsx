import { today, indiaDate } from "../../dues/data";
import type { Stay } from "../../stays/data";
import { serve, selectMeal } from "../actions";
export type Meal = {
  id: string;
  property: string;
  propertyId: string;
  slot: string;
  menu: string;
  day: string;
  choices: { stayId: string; choice: string }[];
};
export function MealCard({
  meal,
  guests,
}: {
  meal: Meal;
  guests: Stay[] | null;
}) {
  const choices = new Map(meal.choices.map((c) => [c.stayId, c.choice]));
  const count = (status: string) =>
    meal.choices.filter((c) => c.choice === status).length;
  const choice = meal.choices[0]?.choice;
  return (
    <section>
      <div className="row">
        <h3>
          {meal.slot} · {indiaDate(meal.day)}
        </h3>
        <b>{meal.property}</b>
      </div>
      <p className="menu">{meal.menu}</p>
      {guests ? (
        <>
          <p>
            {count("Eating")} eating · {count("Skipping")} skipping ·{" "}
            {count("Served")} served
          </p>
          {meal.day === today() && (
            <details>
              <summary>Serving register</summary>
              {!guests.length && <p>No active stays.</p>}
              {guests.map((s) => (
                <article key={s.id}>
                  <div>
                    <b>{s.resident}</b>
                    <p>
                      Room {s.number} / Bed {s.bed} ·{" "}
                      {choices.get(s.id) ?? "No response"}
                    </p>
                  </div>
                  {choices.get(s.id) !== "Served" && (
                    <form action={serve}>
                      <input type="hidden" name="mealId" value={meal.id} />
                      <input type="hidden" name="stayId" value={s.id} />
                      <button>Mark served</button>
                    </form>
                  )}
                </article>
              ))}
            </details>
          )}
        </>
      ) : (
        <>
          <p>{choice ?? "No response"}</p>
          {meal.day >= today() && choice !== "Served" && (
            <form className="row" action={selectMeal}>
              <input type="hidden" name="mealId" value={meal.id} />
              <button name="choice" value="Eating">
                Count me in
              </button>
              <button name="choice" value="Skipping">
                Skip meal
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
