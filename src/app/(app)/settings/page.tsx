import { Settings2, ShieldCheck } from "lucide-react";

import { PwaSettingsPanel } from "@/components/settings/PwaSettingsPanel";
import { ThemeSettingsPanel } from "@/components/settings/ThemeSettingsPanel";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export default function SettingsPage() {
  return (
    <section className="grid gap-4">
      <Card>
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-bg-recessed p-3 text-accent">
            <Settings2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.01em] text-text-primary">
              Settings
            </h1>
            <p className="text-sm text-text-secondary">
              Theme preferences, install guidance, and app controls start here.
            </p>
          </div>
        </div>
      </Card>
      <ThemeSettingsPanel />
      <PwaSettingsPanel />
      <Card className="bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bg-surface)_94%,var(--success)_6%)_0%,var(--bg-surface)_100%)]">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-success" />
          <Badge variant="success">QA Ready</Badge>
        </div>
        <p className="mt-4 text-sm leading-6 text-text-secondary">
          Launch polish stays grounded in the same rules as feature work: bounded
          async flows, explicit offline recovery, and regression coverage for each
          new behavior before release.
        </p>
      </Card>
    </section>
  );
}
