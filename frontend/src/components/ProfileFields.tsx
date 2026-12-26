import type { ReactNode } from "react";
import { ALLERGENS, CITIES, DIETS, type Diet, type Profile } from "@/lib/types";
import { VegMark } from "./VegMark";

const MARKS: Record<Diet, "veg" | "egg" | "nonveg"> = { veg: "veg", jain: "veg", eggetarian: "egg", nonveg: "nonveg" };

const choice =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] border-field bg-white px-3.5 font-semibold hover:border-black has-checked:border-black has-checked:bg-black has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-black";

/** Shared by sign-up and the profile page. Read the values with `readProfile`. */
export function ProfileFields({ profile }: { profile?: Profile }) {
  return (
    <div className="@container space-y-6 @2xl:space-y-8">
      <Group title="Food" hint="Genie never adds a dish that breaks these rules, not even when you ask for it.">
        <fieldset>
          <legend className="mb-1.5 text-lg font-bold">What do you eat?</legend>
          <div className="grid grid-cols-2 gap-2">
            {DIETS.map(({ value, label }) => (
              <label key={value} className={choice}>
                <input
                  type="radio"
                  name="diet"
                  value={value}
                  defaultChecked={value === (profile?.diet ?? "veg")}
                  className="size-4 accent-haldi focus-visible:shadow-none focus-visible:outline-none"
                />
                <span className="flex-1">{label}</span>
                <span aria-hidden>
                  <VegMark type={MARKS[value]} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-lg font-bold">Any allergies?</legend>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map(({ value, label }) => (
              <label key={value} className={choice}>
                <input
                  type="checkbox"
                  name="allergens"
                  value={value}
                  defaultChecked={profile?.allergens.includes(value)}
                  className="size-4 accent-haldi focus-visible:shadow-none focus-visible:outline-none"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </Group>
      <Group title="Delivery" hint="Genie only shows kitchens that deliver in your city.">
        <label className="block font-semibold">
          Your name
          <input
            name="name"
            autoComplete="given-name"
            maxLength={50}
            defaultValue={profile?.name ?? ""}
            className="field mt-1.5 font-normal"
          />
        </label>
        <label className="block font-semibold">
          City
          <select name="city" defaultValue={profile?.city ?? CITIES[0]} className="field mt-1.5 font-normal">
            {CITIES.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          Delivery address
          <input
            name="address"
            required
            minLength={5}
            maxLength={300}
            autoComplete="street-address"
            defaultValue={profile?.address ?? ""}
            className="field mt-1.5 font-normal"
          />
        </label>
      </Group>
      <Group title="Money" hint="Genie warns you when an order costs more than this.">
        <label className="block font-semibold">
          Usual budget in ₹ (optional)
          <input
            name="budget"
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            defaultValue={profile?.budget ?? ""}
            className="field mt-1.5 font-normal"
          />
        </label>
      </Group>
    </div>
  );
}

/** Where there is room, the title stands next to its fields. In the narrow sign-up form it is left out. */
function Group({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="@2xl:grid @2xl:grid-cols-[15rem_1fr] @2xl:gap-10 @2xl:border-t-2 @2xl:border-black @2xl:pt-6">
      <div className="hidden @2xl:block">
        <h2 className="display text-[2rem]">{title}</h2>
        <p className="mt-2 text-muted">{hint}</p>
      </div>
      <div className="space-y-6">{children}</div>
    </section>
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
