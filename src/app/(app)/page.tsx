import { Camera, CloudOff, ShieldCheck, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/Card";

const foundationCards = [
  {
    icon: Camera,
    title: "Scanner-first flow",
    body: "The root route is reserved for barcode capture, result review, and quick household entry.",
  },
  {
    icon: CloudOff,
    title: "Offline by default",
    body: "Items will persist locally first, then enrich metadata later when the network is available again.",
  },
  {
    icon: ShieldCheck,
    title: "QA guardrails live here",
    body: "Power of Ten rules, strict typing, and layered automated tests are part of the build from day one.",
  },
];

export default function ScannerHomePage() {
  return (
    <section className="grid gap-4 lg:grid-cols-[1.25fr_0.9fr]">
      <Card className="overflow-hidden">
        <div className="inline-flex items-center gap-2 rounded-full bg-bg-recessed px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-text-secondary">
          <Sparkles className="h-4 w-4 text-accent" />
          Sprint 0 Foundation
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-[-0.02em] text-text-primary">
          Home Inventory
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-7 text-text-secondary">
          The application shell is in place. Next up is turning this calm foundation into a
          scanner-driven PWA with offline inventory tracking and frictionless editing.
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {foundationCards.map(({ body, icon: Icon, title }) => (
            <div
              key={title}
              className="rounded-[var(--radius-input)] border border-border-subtle bg-bg-recessed p-4"
            >
              <Icon className="h-5 w-5 text-accent" />
              <h2 className="mt-3 text-lg font-semibold text-text-primary">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{body}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card className="bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bg-surface)_92%,var(--accent)_8%)_0%,var(--bg-surface)_100%)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-text-secondary">
          Current Focus
        </p>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-text-secondary">
          <li>Scaffolded Next.js 16, Tailwind v4, and the App Router shell.</li>
          <li>Installed the runtime stack for state, validation, motion, IndexedDB, and scanning.</li>
          <li>Added baseline lint, typecheck, unit test, and Playwright workflows.</li>
        </ul>
      </Card>
    </section>
  );
}
