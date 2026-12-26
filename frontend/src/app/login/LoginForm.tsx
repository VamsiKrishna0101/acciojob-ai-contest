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
        <div className="mt-8">
          <button
            className="btn btn-main min-h-12 w-full"
            disabled={busy}
            onClick={() => enter("/eval/token", DEMO_PROFILE)}
          >
            Try it without an account
          </button>
          <p className="mt-2 text-[0.8125rem] text-muted">
            You get a test user in Bengaluru: vegetarian, no peanuts, ₹500 budget.
          </p>
        </div>
      )}
      <h2 className="mt-8 border-t border-line pt-7 text-lg">{isNew ? "Create your account" : "Log in"}</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1.5 font-normal" />
        </label>
        <label className="block font-medium">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={isNew ? 8 : undefined}
            autoComplete={isNew ? "new-password" : "current-password"}
            className="field mt-1.5 font-normal"
          />
          {isNew && <span className="text-[0.8125rem] font-normal text-muted">At least 8 characters</span>}
        </label>
        {isNew && <ProfileFields />}
        {error && (
          <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2.5 text-bad">
            {error}
          </p>
        )}
        <button className={`btn min-h-12 w-full ${isNew ? "btn-main" : "btn-plain"}`} disabled={busy}>
          {isNew ? "Create account" : "Log in"}
        </button>
      </form>
      <p className="mt-5 text-muted">
        {isNew ? "Already have an account? " : "New here? "}
        <button
          onClick={() => {
            setIsNew(!isNew);
            setError("");
          }}
          className="link-inline font-medium"
        >
          {isNew ? "Log in" : "Create an account"}
        </button>
      </p>
    </>
  );
}
