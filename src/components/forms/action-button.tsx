"use client";

import { useState, useTransition, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { ActionResult, ErrorCode } from "@/lib/action-core";
import { FormError } from "./fields";

interface Props extends Omit<ComponentProps<typeof Button>, "onClick"> {
  action: () => Promise<ActionResult<unknown>>;
  /** When set, the first click shows this label and the second one runs the action. */
  confirmLabel?: string;
  /** Message shown after success, for actions that change nothing on screen. */
  doneLabel?: string;
}

/** A button that runs a Server Action and refreshes the page. */
export function ActionButton({ action, confirmLabel, doneLabel, children, ...props }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);

  function onClick() {
    if (confirmLabel && !armed) {
      setArmed(true);
      return;
    }
    startTransition(async () => {
      setError(null);
      try {
        const result = await action();
        if (!result.ok) setError(result.error.code);
        else {
          setDone(true);
          router.refresh();
        }
      } catch {
        setError("unknown");
      }
      setArmed(false);
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="ghost"
        {...props}
        disabled={pending || (done && Boolean(doneLabel))}
        onClick={onClick}
        onBlur={() => setArmed(false)}
      >
        {done && doneLabel ? doneLabel : armed ? confirmLabel : children}
      </Button>
      <FormError code={error} />
    </span>
  );
}
