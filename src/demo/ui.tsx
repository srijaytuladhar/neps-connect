"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type ComponentProps, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { provinces } from "../../prisma/seed/geo";
import { currentUser, useStore, type Session } from "./store";
import type { Company, User } from "./types";

export const districts = provinces.flatMap((p) => p.districts.map(([name]) => name)).sort();

export const card = "rounded-xl border bg-card p-4 sm:p-5";
export const muted = "text-sm text-muted-foreground";

/** Renders its children only for a logged-in person, with the data loaded. */
export function SignedIn({
  children,
  loading = <p className={muted}>Loading…</p>,
}: {
  children: (session: Session) => ReactNode;
  loading?: ReactNode;
}) {
  const { state, run } = useStore();
  if (!state) return loading;
  const me = currentUser(state);
  if (!me) {
    return (
      <div className={`${card} mx-auto max-w-md space-y-3 text-center`}>
        <p>Log in to see this page.</p>
        <Button asChild>
          <Link href="/">Choose a demo account</Link>
        </Button>
      </div>
    );
  }
  return children({ s: state, me, run });
}

export const UserAvatar = ({ user, size }: { user: User; size?: number }) => (
  <Avatar name={user.name} image={user.avatar} size={size} />
);

export const CompanyLogo = ({ company, size }: { company: Company; size?: number }) => (
  <Avatar name={company.name} image={company.logo} size={size} square />
);

export function PersonRow({
  user,
  extra,
  children,
}: {
  user: User;
  extra?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <UserAvatar user={user} />
      <div className="min-w-0 flex-1 basis-40">
        <Link href={`/in/${user.username}`} className="font-medium hover:underline">
          {user.name}
        </Link>
        <p className={`${muted} truncate`}>{user.headline}</p>
        {extra}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Title = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
    {action}
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className={muted}>{children}</p>;

/** A button that must be clicked twice. */
export function ConfirmButton({
  onConfirm,
  children,
  confirm = "Click again to confirm",
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick"> & { onConfirm: () => void; confirm?: string }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      {...props}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
    >
      {armed ? confirm : children}
    </Button>
  );
}

export function FilePicker({
  label,
  accept,
  onFile,
}: {
  label: string;
  accept: string;
  onFile: (file: File) => Promise<void>;
}) {
  const [error, setError] = useState("");
  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      await onFile(file);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      setError(message.startsWith("Choose") ? message : "That file could not be read.");
    }
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <Button asChild variant="outline" size="sm">
        <label className="cursor-pointer focus-within:ring-3 focus-within:ring-ring/50">
          {label}
          <input type="file" accept={accept} className="sr-only" onChange={pick} />
        </label>
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export function Select({ children, ...props }: ComponentProps<"select">) {
  return (
    <select
      {...props}
      className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal"
    >
      {children}
    </select>
  );
}

export const Options = ({ values }: { values: Record<string, string> }) =>
  Object.entries(values).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

export const DistrictOptions = () =>
  districts.map((name) => (
    <option key={name} value={name}>
      {name}
    </option>
  ));

export function timeAgo(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (60 * 24))}d ago`;
}

/** Reads a submitted form as trimmed strings. */
export function formValues(form: HTMLFormElement) {
  const data = new FormData(form);
  return (name: string) => String(data.get(name) ?? "").trim();
}
