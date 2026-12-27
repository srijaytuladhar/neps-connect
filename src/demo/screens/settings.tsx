"use client";

import { Section } from "@/components/section";
import { resetDemo } from "../actions";
import { ConfirmButton, muted, SignedIn, Title } from "../ui";

export const SettingsScreen = () => (
  <SignedIn>
    {({ run }) => (
      <div className="mx-auto max-w-2xl space-y-4">
        <Title>Settings</Title>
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
