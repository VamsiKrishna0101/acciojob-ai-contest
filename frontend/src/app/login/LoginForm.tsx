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
    <div className="w-full max-w-md">
      <h2 className="text-4xl">{isNew ? "Create your account" : "Log in"}</h2>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1" />
        </label>
        <label className="block">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={isNew ? 8 : undefined}
            autoComplete={isNew ? "new-password" : "current-password"}
            className="field mt-1"
          />
          {isNew && <span className="text-sm text-kokum-soft">At least 8 characters</span>}
        </label>
        {isNew && <ProfileFields />}
        {error && (
          <p role="alert" className="rounded-md bg-mirchi-soft px-3 py-2 text-mirchi">
            {error}
          </p>
        )}
        <button className="btn btn-main w-full" disabled={busy}>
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
          className="text-leaf underline underline-offset-4"
        >
          {isNew ? "Log in" : "Create an account"}
        </button>
      </p>
      <div className="mt-6 border-t-[1.5px] border-steel-line pt-6">
        <button className="btn btn-plain w-full" disabled={busy} onClick={() => enter("/eval/token", DEMO_PROFILE)}>
          Try it without an account
        </button>
        <p className="mt-2 text-sm text-kokum-soft">
          You get a test user in Bengaluru: vegetarian, no peanuts, ₹500 budget. No real food or money is involved.
        </p>
      </div>
    </div>
  );
}
