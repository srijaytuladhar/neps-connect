// Shared by Auth.js and our password sign-in, so both write the same cookie.
export const useSecureCookies =
  (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://") || process.env.VERCEL === "1";

export const SESSION_COOKIE = `${useSecureCookies ? "__Secure-" : ""}authjs.session-token`;

export const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;
