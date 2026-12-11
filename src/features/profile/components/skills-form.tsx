"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import type { ErrorCode } from "@/lib/action-core";
import { setSkills } from "../actions";

/** Each change saves the whole list. */
export function SkillsForm({ skills }: { skills: string[] }) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<ErrorCode | null>(null);
  const [pending, startTransition] = useTransition();

  function save(next: string[], done?: () => void) {
    startTransition(async () => {
      setError(null);
      try {
        const result = await setSkills({ skills: next });
        if (!result.ok) setError(result.error.code);
        else {
          done?.();
          router.refresh();
        }
      } catch {
        setError("unknown");
      }
    });
  }

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <li
            key={skill}
            className="flex items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-sm"
          >
            {skill}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={pending}
              aria-label={t("removeSkill", { skill })}
              onClick={() => save(skills.filter((s) => s !== skill))}
            >
              <X aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const name = draft.trim();
          if (name) save([...skills, name], () => setDraft(""));
        }}
      >
        <Input
          value={draft}
          maxLength={60}
          aria-label={t("newSkill")}
          placeholder={t("newSkill")}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={pending || !draft.trim()}>
          {t("addSkill")}
        </Button>
      </form>
      <FormError code={error} />
    </div>
  );
}
