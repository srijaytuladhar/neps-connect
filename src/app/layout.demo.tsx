// Demo root layout: all data lives in the browser. See README, "Demo mode".
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Shell } from "@/demo/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "NepsConnect (demo)",
  description: "The professional network for Nepal.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the theme class before React loads, hence the suppression.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
