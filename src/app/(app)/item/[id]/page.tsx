"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Package2 } from "lucide-react";

import { useInventoryStore } from "@/stores/inventoryStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ItemEditor } from "@/components/inventory/ItemEditor";

function LoadingShell() {
  return (
    <Card>
      <div className="animate-pulse space-y-4">
        <div className="h-6 w-1/2 rounded-full bg-bg-recessed" />
        <div className="h-4 w-full rounded-full bg-bg-recessed" />
        <div className="h-4 w-5/6 rounded-full bg-bg-recessed" />
        <div className="h-4 w-3/4 rounded-full bg-bg-recessed" />
      </div>
    </Card>
  );
}

function NotFoundState({ onBack }: { onBack: () => void }) {
  return (
    <Card>
      <div className="flex flex-col items-center py-10 text-center">
        <Package2 aria-hidden="true" className="h-12 w-12 text-text-secondary" />
        <h1 className="mt-4 text-xl font-semibold text-text-primary">Item not found</h1>
        <p className="mt-2 text-sm text-text-secondary">
          This item may have been deleted or may not exist.
        </p>
        <Button className="mt-6" variant="secondary" onClick={onBack}>
          Back to inventory
        </Button>
      </div>
    </Card>
  );
}

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";

  const hasHydrated = useInventoryStore((s) => s.hasHydrated);
  const hydrate = useInventoryStore((s) => s.hydrate);
  const items = useInventoryStore((s) => s.items);

  useEffect(() => {
    if (!hasHydrated) {
      void hydrate();
    }
  }, [hasHydrated, hydrate]);

  const item = items.find((i) => i.id === id);

  if (!hasHydrated) {
    return <LoadingShell />;
  }

  if (!item) {
    return <NotFoundState onBack={() => router.push("/inventory")} />;
  }

  return (
    <Card>
      <div className="mb-5 flex items-center gap-2">
        <Button
          aria-label="Back to inventory"
          size="sm"
          variant="ghost"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>
      <ItemEditor
        item={item}
        onCancel={() => router.back()}
        onDelete={() => router.push("/inventory")}
        onSave={() => router.back()}
      />
    </Card>
  );
}
