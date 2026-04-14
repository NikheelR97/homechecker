import { WifiOff } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-4 py-10 sm:px-6">
      <Card className="w-full text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-bg-recessed text-warning">
          <WifiOff className="h-6 w-6" />
        </div>
        <Badge className="mt-4" variant="warning">
          Offline
        </Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-text-primary">
          You are offline right now
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-text-secondary">
          Homechecker will keep working with locally saved inventory data. Reconnect
          to refresh barcode details and complete any pending enrichment.
        </p>
      </Card>
    </main>
  );
}
