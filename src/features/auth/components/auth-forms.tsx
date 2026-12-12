"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Field, FormError, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/i18n/navigation";
import { login, register, requestPasswordReset, resetPassword, verifyEmail } from "../actions";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../schema";

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="space-y-3 rounded-lg bg-muted p-4 text-sm">
      {children}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: loginSchema,
    action: login,
    defaultValues: { email: "", password: "", next },
    onSuccess: (data) => router.replace(data.next),
  });
  const errors = form.formState.errors;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="email" label={t("email")} error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <Field id="password" label={t("password")} error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          {...form.register("password")}
        />
      </Field>
      <Link href="/forgot-password" className="block text-sm underline underline-offset-4">
        {t("forgotLink")}
      </Link>
      <SubmitButton pending={pending} className="w-full">
        {t("logIn")}
      </SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const t = useTranslations("Auth");
  const [confirmEmail, setConfirmEmail] = useState(true);
  const { form, submit, error, saved, pending } = useActionForm({
    schema: registerSchema,
    action: register,
    defaultValues: { name: "", email: "", password: "" },
    onSuccess: (data) => setConfirmEmail(data.confirmEmail),
  });
  const errors = form.formState.errors;

  if (saved) {
    return (
      <Notice>
        <p className="font-medium">{t(confirmEmail ? "checkEmailTitle" : "readyTitle")}</p>
        <p>{t(confirmEmail ? "checkEmailBody" : "readyBody")}</p>
        <Link href="/login" className="underline underline-offset-4">
          {t("goToLogin")}
        </Link>
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="name" label={t("name")} error={errors.name?.message}>
        <Input id="name" autoComplete="name" {...form.register("name")} />
      </Field>
      <Field id="email" label={t("email")} error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <Field
        id="password"
        label={t("password")}
        hint={t("passwordHint")}
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          {...form.register("password")}
        />
      </Field>
      <SubmitButton pending={pending} className="w-full">
        {t("createAccount")}
      </SubmitButton>
    </form>
  );
}

/** Confirming takes a click, so mail scanners that open links cannot use the token. */
export function VerifyEmailForm({ token }: { token: string }) {
  const t = useTranslations("Auth");
  const { submit, error, saved, pending, form } = useActionForm({
    schema: verifyEmailSchema,
    action: verifyEmail,
    defaultValues: { token },
  });

  if (saved) {
    return (
      <Notice>
        <p>{t("emailVerified")}</p>
        <Link href="/profile/edit" className="underline underline-offset-4">
          {t("continue")}
        </Link>
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} method="post" className="space-y-4">
      <FormError code={error ?? (form.formState.errors.token ? "invalid_token" : null)} />
      <SubmitButton pending={pending} className="w-full">
        {t("confirmEmail")}
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const { form, submit, error, saved, pending } = useActionForm({
    schema: forgotPasswordSchema,
    action: requestPasswordReset,
    defaultValues: { email: "" },
  });

  if (saved) {
    return (
      <Notice>
        <p>{t("resetSent")}</p>
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="email" label={t("email")} error={form.formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <SubmitButton pending={pending} className="w-full">
        {t("sendResetLink")}
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("Auth");
  const [done, setDone] = useState(false);
  const { form, submit, error, pending } = useActionForm({
    schema: resetPasswordSchema,
    action: resetPassword,
    defaultValues: { token, password: "" },
    onSuccess: () => setDone(true),
  });
  const errors = form.formState.errors;

  if (done) {
    return (
      <Notice>
        <p>{t("passwordChanged")}</p>
        <Link href="/login" className="underline underline-offset-4">
          {t("goToLogin")}
        </Link>
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error ?? (errors.token ? "invalid_token" : null)} />
      <Field
        id="password"
        label={t("newPassword")}
        hint={t("passwordHint")}
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          {...form.register("password")}
        />
      </Field>
      <SubmitButton pending={pending} className="w-full">
        {t("changePassword")}
      </SubmitButton>
    </form>
  );
}
