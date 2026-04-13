import { Settings2 } from "lucide-react";

import { Card } from "@/components/ui/Card";

export default function SettingsPage() {
  return (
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
            Theme preferences, install guidance, and app controls will land here as the PWA matures.
          </p>
        </div>
      </div>
    </Card>
  );
}
