import Image from "next/image";
import { Package2 } from "lucide-react";

import { formatLabel } from "@/lib/utils";
import type { InventoryItem } from "@/types";
import { Badge } from "@/components/ui/Badge";

function ItemImage({ imageUrl, name }: { imageUrl: string | null; name: string }) {
  if (imageUrl) {
    return (
      <div className="aspect-square w-full overflow-hidden rounded-[var(--radius-input)]">
        <Image
          alt={name}
          className="h-full w-full object-cover"
          height={200}
          src={imageUrl}
          width={200}
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-square w-full items-center justify-center rounded-[var(--radius-input)] bg-bg-recessed">
      <Package2 aria-hidden="true" className="h-8 w-8 text-text-secondary" />
    </div>
  );
}

function ItemHeader({ item }: { item: InventoryItem }) {
  return (
    <div className="mt-2 space-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-text-primary">
          {item.name}
        </h3>
        <span
          aria-label={`Quantity: ${item.quantity}`}
          className="shrink-0 text-sm font-medium text-text-secondary"
        >
          \u00d7{item.quantity}
        </span>
      </div>
      {item.brand ? (
        <p className="text-xs text-text-secondary">{item.brand}</p>
      ) : null}
    </div>
  );
}

function ItemMeta({ item }: { item: InventoryItem }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      <Badge size="sm">{formatLabel(item.room)}</Badge>
      <Badge size="sm">{formatLabel(item.appCategory)}</Badge>
      {item.barcodeLookupStatus === "pending" ? (
        <Badge size="sm" variant="warning">
          Pending
        </Badge>
      ) : null}
    </div>
  );
}

type ItemCardProps = {
  item: InventoryItem;
};

export function ItemCard({ item }: ItemCardProps) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-surface p-3 shadow-[var(--shadow-card)]">
      <ItemImage imageUrl={item.imageUrl} name={item.name} />
      <ItemHeader item={item} />
      <ItemMeta item={item} />
    </div>
  );
}
