import "server-only";
import { headers } from "next/headers";

/** Used only as a hashed rate-limit identifier. */
export async function clientIp() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
}

/**
 * Base URL for links in emails. Production uses the configured value only, because
 * the Host header is attacker-controlled. Development follows the actual port.
 */
export async function appUrl() {
  if (process.env.NODE_ENV !== "production") {
    const host = (await headers()).get("host");
    if (host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (!configured) throw new Error("NEXT_PUBLIC_APP_URL is not set");
  return configured.replace(/\/$/, "");
}
