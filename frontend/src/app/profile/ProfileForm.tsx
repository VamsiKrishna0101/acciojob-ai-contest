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
    <form onSubmit={save} onChange={() => setState("idle")} className="mt-6 space-y-5">
      {profile ? (
        <>
          <ProfileFields profile={profile} />
          <button className="btn btn-main" disabled={state === "saving"}>
            Save profile
          </button>
          <span role="status" className="ml-3 text-leaf">
            {state === "saved" && "Profile saved"}
          </span>
        </>
      ) : (
        !error && <p role="status">Loading your profile</p>
      )}
      {error && (
        <p role="alert" className="rounded-md bg-mirchi-soft px-3 py-2 text-mirchi">
          {error}
        </p>
      )}
    </form>
  );
}
