import "server-only";
import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend } from "resend";

interface Email {
  to: string;
  subject: string;
  element: ReactElement;
}

function sender() {
  const from = process.env.EMAIL_FROM || "NepsConnect <no-reply@localhost>";
  const match = /^(.*?)\s*<([^>]+)>$/.exec(from);
  return { from, name: match?.[1] ?? "", address: match?.[2] ?? from };
}

/** Resend when an API key is set, otherwise Mailpit's HTTP API for local development. */
export async function sendEmail({ to, subject, element }: Email) {
  const html = await render(element);
  const text = await render(element, { plainText: true });
  const { from, name, address } = sender();

  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({ from, to, subject, html, text });
    if (error) throw new Error(`Resend rejected the email: ${error.name}`);
    return;
  }

  const mailpit = process.env.MAILPIT_URL;
  if (!mailpit) throw new Error("No email transport: set RESEND_API_KEY or MAILPIT_URL");

  const response = await fetch(`${mailpit}/api/v1/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      From: { Email: address, Name: name },
      To: [{ Email: to }],
      Subject: subject,
      HTML: html,
      Text: text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Mailpit returned ${response.status}`);
}
