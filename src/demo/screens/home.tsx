"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { login } from "../actions";
import { currentUser, useStore } from "../store";
import { card, muted, PersonRow } from "../ui";

export function HomeScreen() {
  const { state, run } = useStore();
  const router = useRouter();
  const me = currentUser(state);

  return (
    <div className="mx-auto max-w-xl space-y-8 py-6">
      <section className="space-y-3 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Your professional network, made for Nepal
        </h1>
        <p className="text-muted-foreground">
          This is a demo. Pick an account to try the feed, network, messages and jobs.
        </p>
      </section>

      <section aria-labelledby="accounts" className={`${card} space-y-4`}>
        <h2 id="accounts" className="text-lg font-medium">
          {me ? "You are logged in" : "Log in as"}
        </h2>
        {!state && <p className={muted}>Loading…</p>}
        {me ? (
          <PersonRow user={me}>
            <Button asChild>
              <Link href="/feed">Go to my feed</Link>
            </Button>
          </PersonRow>
        ) : (
          state?.users
            .filter((u) => u.canLogin)
            .map((user) => {
              const study = user.educations[0]?.school;
              const since = user.experiences[0]?.start.slice(0, 4);
              return (
                <PersonRow
                  key={user.id}
                  user={user}
                  extra={
                    <p className={muted}>
                      {[since && `Since ${since}`, study].filter(Boolean).join(" · ")}
                    </p>
                  }
                >
                  <Button
                    onClick={async () => {
                      await run(login(user.id));
                      router.push("/feed");
                    }}
                  >
                    Log in
                  </Button>
                </PersonRow>
              );
            })
        )}
      </section>
    </div>
  );
}
