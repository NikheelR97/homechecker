import { Camera, CloudOff, ShieldCheck } from "lucide-react";

import { ScannerPreviewPanel } from "@/components/home/ScannerPreviewPanel";
import { Badge } from "@/components/ui/Badge";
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
        <Badge size="sm">Sprint 1 Design System</Badge>
        <h1 className="mt-4 text-4xl font-bold tracking-[-0.02em] text-text-primary">
          Home Inventory
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-7 text-text-secondary">
          The application shell is ready for the first real UX layer: shared primitives, motion,
          and theme handling that every later feature will build on.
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
      <ScannerPreviewPanel />
    </section>
  );
}
