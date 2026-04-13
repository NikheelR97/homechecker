import { Package2 } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function InventoryPage() {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="rounded-full bg-bg-recessed p-3 text-accent">
          <Package2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.01em] text-text-primary">
            Inventory
          </h1>
          <p className="text-sm text-text-secondary">
            This view will evolve into the searchable, swipeable item grid in Sprint 4.
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge>Filters</Badge>
        <Badge>Swipe gestures</Badge>
        <Badge variant="success">Offline queue</Badge>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="secondary">Grid coming soon</Button>
        <Button variant="ghost">Use design system</Button>
      </div>
    </Card>
  );
}
