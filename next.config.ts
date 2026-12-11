import type { NextConfig } from "next";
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
