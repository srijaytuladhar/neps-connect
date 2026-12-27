"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Header } from "./header";
import { Live } from "./live";
import { StoreProvider, useStore } from "./store";

function StorageError() {
  const { error } = useStore();
  if (!error) return null;
  return (
    <p role="alert" className="bg-destructive/10 px-4 py-2 text-center text-sm text-destructive">
      {error}
    </p>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <StoreProvider>
        <Header />
        <StorageError />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
          Demo only. Your data stays in this browser.
        </footer>
        <Live />
      </StoreProvider>
    </ThemeProvider>
  );
}
