"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { api, errorText } from "@/lib/api";

const DEMO_PROFILE = { diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 500 };

export function LoginForm() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function enter(path: string, body: object) {
    setBusy(true);
    setError("");
    try {
      await api(path, { method: "POST", body });
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(errorText(cause));
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const account = { email: form.get("email"), password: form.get("password") };
    void (isNew ? enter("/auth/signup", { ...account, profile: readProfile(form) }) : enter("/auth/login", account));
  }

  return (
    <>
      {!isNew && (
        <div>
          <button
            className="btn btn-main min-h-15 w-full text-xl"
            disabled={busy}
            onClick={() => enter("/eval/token", DEMO_PROFILE)}
          >
            Try it without an account
          </button>
          <p className="mt-2.5 text-[0.9375rem] leading-snug text-muted">
            You get a test user in Bengaluru: vegetarian, no peanuts, ₹500 budget.
          </p>
        </div>
      )}
      <h2 className={`display text-[2.25rem] ${isNew ? "" : "mt-7 border-t-2 border-black pt-6"}`}>
        {isNew ? "Create your account" : "Log in"}
      </h2>
      <form onSubmit={submit} className="mt-4 space-y-3.5">
        <label className="block font-semibold">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1.5 font-normal" />
        </label>
        <label className="block font-semibold">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={isNew ? 8 : undefined}
            autoComplete={isNew ? "new-password" : "current-password"}
            className="field mt-1.5 font-normal"
          />
          {isNew && <span className="text-sm font-normal text-muted">At least 8 characters</span>}
        </label>
        {isNew && <ProfileFields />}
        {error && (
          <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-2.5 text-bad">
            {error}
          </p>
        )}
        <button className={`btn min-h-13 w-full text-lg ${isNew ? "btn-main" : "btn-plain"}`} disabled={busy}>
          {isNew ? "Create account" : "Log in"}
        </button>
      </form>
      <p className="mt-4">
        {isNew ? "Already have an account? " : "New here? "}
        <button
          onClick={() => {
            setIsNew(!isNew);
            setError("");
          }}
          className="link-inline font-bold"
        >
          {isNew ? "Log in" : "Create an account"}
        </button>
      </p>
    </>
  );
}
