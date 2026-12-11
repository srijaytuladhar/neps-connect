import { defineRouting } from "next-intl/routing";

// Phase 8 adds "ne" here, together with messages/ne.json.
export const routing = defineRouting({
  locales: ["en"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});
