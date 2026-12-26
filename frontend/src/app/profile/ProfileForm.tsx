"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { api, errorText } from "@/lib/api";
import type { Profile } from "@/lib/types";

export function ProfileForm() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Profile>("/profile").then(setProfile, (cause) => setError(errorText(cause)));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = readProfile(new FormData(event.currentTarget));
    setState("saving");
    setError("");
    try {
      await api("/profile", { method: "PUT", body: next });
      setState("saved");
    } catch (cause) {
      setError(errorText(cause));
      setState("idle");
    }
  }

  return (
    <form onSubmit={save} onChange={() => setState("idle")} className="mt-8">
      {profile && (
        <>
          <ProfileFields profile={profile} />
          <div className="mt-8 flex items-center gap-4 border-t-2 border-black pt-6">
            <button className="btn btn-main min-h-13 px-8 text-lg" disabled={state === "saving"}>
              Save profile
            </button>
            <span role="status" className="font-semibold text-good">
              {state === "saved" && "Profile saved"}
            </span>
          </div>
        </>
      )}
      {!profile && !error && (
        <>
          <p role="status" className="sr-only">
            Loading your profile
          </p>
          <div className="skeleton h-80" />
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-3.5 py-2.5 text-bad">
          {error}
        </p>
      )}
    </form>
  );
}
