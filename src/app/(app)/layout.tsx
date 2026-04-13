import type { ReactNode } from "react";

import { BottomNav } from "@/components/navigation/BottomNav";

type AppLayoutProps = {
  children: ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col pb-28">
      <header className="px-4 pt-6 sm:px-6">
        <div className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-surface px-4 py-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-text-secondary">
            Homechecker
          </p>
          <p className="mt-2 text-sm text-text-secondary">
            Local-first household inventory designed for calm, confident organization.
          </p>
        </div>
      </header>
      <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      <BottomNav />
    </div>
  );
}
