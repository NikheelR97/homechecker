import type { ReactNode } from "react";

import { AppStatusBanner } from "@/components/app/AppStatusBanner";
import { Badge } from "@/components/ui/Badge";
import { BottomNav } from "@/components/navigation/BottomNav";
import { Card } from "@/components/ui/Card";

type AppLayoutProps = {
  children: ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col pb-28">
      <AppStatusBanner />
      <header className="px-4 pt-6 sm:px-6">
        <Card className="bg-[color-mix(in_srgb,var(--bg-surface)_96%,var(--accent)_4%)]">
          <Badge size="sm">Local first</Badge>
          <p className="mt-2 text-sm text-text-secondary">
            Local-first household inventory designed for calm, confident organization.
          </p>
        </Card>
      </header>
      <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      <BottomNav />
    </div>
  );
}
