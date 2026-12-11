"use client";

import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { FormError } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { ErrorCode } from "@/lib/action-core";
import { isAllowedUpload, UPLOAD_RULES, type UploadKind } from "@/lib/storage/files";
import { finalizeUpload } from "../upload-actions";

interface Props {
  purpose: UploadKind;
  label: string;
  companyId?: string;
  /** False until the storage keys are configured. */
  enabled: boolean;
}

/** Sends the file straight to storage with a presigned URL, then asks the server to check it. */
export function FileUpload({ purpose, label, companyId, enabled }: Props) {
  const t = useTranslations("Upload");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);

  async function upload(file: File): Promise<ErrorCode | null> {
    if (!isAllowedUpload(purpose, file.type, file.size)) return "invalid_file";

    const signed = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, companyId, contentType: file.type, size: file.size }),
    }).then((response) => response.json());
    if (!signed.ok) return signed.code as ErrorCode;

    const stored = await fetch(signed.url, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!stored.ok) return "unavailable";

    const result = await finalizeUpload({ uploadId: signed.uploadId, fileName: file.name });
    return result.ok ? null : result.error.code;
  }

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same file again
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      const failure = await upload(file);
      if (failure) setError(failure);
      else router.refresh();
    } catch {
      setError("unknown");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        data-testid={`upload-${purpose}`}
        accept={UPLOAD_RULES[purpose].types.join(",")}
        onChange={onChange}
        disabled={!enabled || busy}
      />
      <Button
        type="button"
        variant="outline"
        disabled={!enabled || busy}
        aria-busy={busy}
        onClick={() => input.current?.click()}
      >
        <Upload aria-hidden />
        {busy ? t("uploading") : label}
      </Button>
      {!enabled && <p className="text-xs text-muted-foreground">{t("notConfigured")}</p>}
      <FormError code={error} />
    </div>
  );
}
