import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/lib/security-headers";

const parse = (value: string | undefined) => {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
};

// Read at build time: rebuild after changing the storage settings.
const storagePublic = parse(process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL);
const storageApi = parse(process.env.S3_ENDPOINT);
const storageIsLocal = ["localhost", "127.0.0.1"].includes(storagePublic?.hostname ?? "");

// The app runs as a browser-only demo (src/demo) unless this is set to "supabase",
// which brings back the database-backed routes. Each mode has its own route files.
const demo = process.env.NEXT_PUBLIC_DATA_SOURCE !== "supabase";

// This computer's own network addresses, so phones and other computers on the same
// Wi-Fi can use the dev server. Read at start-up: restart after changing network.
const lanAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: lanAddresses,
  poweredByHeader: false,
  pageExtensions: demo ? ["demo.tsx", "demo.ts"] : ["tsx", "ts"],
  // The end-to-end tests build into their own folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      ...(storagePublic ? [new URL(`${storagePublic.href.replace(/\/$/, "")}/**`)] : []),
    ],
    // Only for the fake storage server used in tests.
    dangerouslyAllowLocalIP: storageIsLocal,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const origins = [...new Set([storagePublic?.origin, storageApi?.origin])].filter(
      (origin): origin is string => Boolean(origin),
    );
    return [
      {
        source: "/:path*",
        headers: securityHeaders(process.env.NODE_ENV === "development", origins),
      },
    ];
  },
};

export default createNextIntlPlugin()(nextConfig);
