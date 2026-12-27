"use client";

import { useState } from "react";
import { Section } from "@/components/section";
import { resetDemo } from "../actions";
import { chime, isMuted, setMuted, unlockSound } from "../sound";
import { ConfirmButton, muted, SignedIn, Title } from "../ui";

function SoundSetting() {
  const [on, setOn] = useState(() => !isMuted());
  return (
    <Section title="Sound">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => {
            setOn(e.target.checked);
            setMuted(!e.target.checked);
            // Lets you hear what you just turned on.
            unlockSound();
            chime();
          }}
        />
        Play a sound for new notifications and messages
      </label>
    </Section>
  );
}

export const SettingsScreen = () => (
  <SignedIn>
    {({ run }) => (
      <div className="mx-auto max-w-2xl space-y-4">
        <Title>Settings</Title>
        <SoundSetting />
        <Section title="Demo data">
          <p className={muted}>
            Everything you do is saved only in this browser. Resetting removes your changes and
            brings back the sample data.
          </p>
          <ConfirmButton variant="destructive" onConfirm={() => run(resetDemo())}>
            Reset demo data
          </ConfirmButton>
        </Section>
      </div>
    )}
  </SignedIn>
);
