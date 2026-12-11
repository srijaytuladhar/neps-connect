"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ErrorCode } from "@/lib/action-core";
import { cn } from "@/lib/utils";

export function Field(props: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("Errors.fields");
  const { id, label, error, hint, className, children } = props;

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {t.has(error) ? t(error) : t("invalid")}
        </p>
      )}
    </div>
  );
}

/** Native select: no JavaScript cost and the platform picker on phones. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function FormError({ code }: { code: ErrorCode | null }) {
  const t = useTranslations("Errors.codes");
  if (!code) return null;

  return (
    <p
      role="alert"
      className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive dark:bg-destructive/20"
    >
      {t(code)}
    </p>
  );
}

export function SubmitButton({
  pending,
  ...props
}: ComponentProps<typeof Button> & { pending: boolean }) {
  return <Button type="submit" size="lg" disabled={pending} aria-busy={pending} {...props} />;
}
