import { ALLERGENS, CITIES, DIETS, type Diet, type Profile } from "@/lib/types";
import { VegMark } from "./VegMark";

const MARKS: Record<Diet, "veg" | "egg" | "nonveg"> = { veg: "veg", jain: "veg", eggetarian: "egg", nonveg: "nonveg" };

const choice =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-[1.5px] border-steel-line bg-white px-3 has-checked:border-leaf has-checked:bg-leaf-soft has-focus-visible:outline-3 has-focus-visible:outline-haldi";

/** Shared by sign-up and the profile page. Read the values with `readProfile`. */
export function ProfileFields({ profile }: { profile?: Profile }) {
  return (
    <>
      <label className="block">
        Your name
        <input name="name" autoComplete="given-name" maxLength={50} defaultValue={profile?.name ?? ""} className="field mt-1" />
      </label>
      <fieldset>
        <legend className="mb-1">What do you eat?</legend>
        <div className="grid grid-cols-2 gap-2">
          {DIETS.map(({ value, label }) => (
            <label key={value} className={choice}>
              <input type="radio" name="diet" value={value} defaultChecked={value === (profile?.diet ?? "veg")} className="accent-leaf" />
              <VegMark type={MARKS[value]} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1">Any allergies? Genie never adds a dish that contains them.</legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map(({ value, label }) => (
            <label key={value} className={choice}>
              <input type="checkbox" name="allergens" value={value} defaultChecked={profile?.allergens.includes(value)} className="accent-leaf" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          City
          <select name="city" defaultValue={profile?.city ?? CITIES[0]} className="field mt-1">
            {CITIES.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>
        <label className="block">
          Usual budget in ₹ (optional)
          <input name="budget" type="number" inputMode="numeric" min={1} max={100000} defaultValue={profile?.budget ?? ""} className="field mt-1" />
        </label>
      </div>
      <label className="block">
        Delivery address
        <input name="address" required minLength={5} maxLength={300} autoComplete="street-address" defaultValue={profile?.address ?? ""} className="field mt-1" />
      </label>
    </>
  );
}

export function readProfile(form: FormData): Profile {
  return {
    name: String(form.get("name")).trim() || null,
    diet: form.get("diet") as Diet,
    allergens: form.getAll("allergens").map(String),
    city: String(form.get("city")),
    budget: Number(form.get("budget")) || null,
    address: String(form.get("address")).trim(),
  };
}
