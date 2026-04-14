import { Download, Wifi } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export function PwaSettingsPanel() {
  return (
    <Card className="grid gap-4 md:grid-cols-2">
      <div className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-4">
        <div className="flex items-center gap-3">
          <Download className="h-5 w-5 text-accent" />
          <Badge>Installable</Badge>
        </div>
        <h2 className="mt-4 text-lg font-semibold text-text-primary">Install the app</h2>
        <p className="mt-2 text-sm leading-6 text-text-primary">
          Use your browser install action to save Homechecker to the home screen
          for a cleaner, full-screen inventory experience.
        </p>
      </div>
      <div className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-4">
        <div className="flex items-center gap-3">
          <Wifi className="h-5 w-5 text-success" />
          <Badge variant="success">Offline ready</Badge>
        </div>
        <h2 className="mt-4 text-lg font-semibold text-text-primary">Reconnect calmly</h2>
        <p className="mt-2 text-sm leading-6 text-text-primary">
          Inventory changes stay local first. If barcode enrichment is interrupted,
          the app retries that metadata lookup the next time connectivity returns.
        </p>
      </div>
    </Card>
  );
}
