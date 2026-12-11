/**
 * Sent with every response (see next.config.ts).
 * Inline scripts stay allowed: Next.js and the theme script need them, and
 * nonces would force every page to render dynamically.
 */
export function securityHeaders(isDev: boolean, storageOrigins: string[] = []) {
  const storage = storageOrigins.map((origin) => ` ${origin}`).join("");
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com${storage}`,
    "font-src 'self'",
    `connect-src 'self' https://*.supabase.co https://*.pusher.com wss://*.pusher.com${storage}${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
}
