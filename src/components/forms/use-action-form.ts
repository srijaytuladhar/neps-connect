"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { z } from "zod";
import type { ActionResult, ErrorCode } from "@/lib/action-core";

/** React Hook Form wired to a Server Action: same Zod schema on both sides. */
export function useActionForm<Input extends FieldValues, Output, Data>(options: {
  schema: z.ZodType<Output, Input>;
  action: (values: Output) => Promise<ActionResult<Data>>;
  defaultValues: DefaultValues<Input>;
  onSuccess?: (data: Data) => void;
}) {
  const [error, setError] = useState<ErrorCode | null>(null);
  const [saved, setSaved] = useState(false);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(options.schema),
    defaultValues: options.defaultValues,
  });

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    try {
      const result = await options.action(values as Output);
      if (result.ok) {
        setSaved(true);
        options.onSuccess?.(result.data);
        return;
      }
      const fields = Object.entries(result.error.fields ?? {});
      for (const [name, message] of fields) form.setError(name as Path<Input>, { message });
      if (fields.length === 0) setError(result.error.code);
    } catch {
      setError("unknown"); // usually a lost connection
    }
  });

  return { form, submit, error, saved, pending: form.formState.isSubmitting };
}
