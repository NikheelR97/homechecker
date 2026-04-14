"use client";

import { useInventoryStore } from "@/stores/inventoryStore";
import { useUiStore } from "@/stores/uiStore";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ItemEditor } from "@/components/inventory/ItemEditor";

export function ItemDetailSheet() {
  const activeSheet = useUiStore((s) => s.activeSheet);
  const selectedItemId = useUiStore((s) => s.selectedItemId);
  const closeSheet = useUiStore((s) => s.closeSheet);
  const items = useInventoryStore((s) => s.items);

  const open = activeSheet === "item-detail" && selectedItemId !== null;
  const item = open ? items.find((i) => i.id === selectedItemId) : undefined;

  if (!open || !item) {
    return null;
  }

  return (
    <BottomSheet
      open
      description="Update the details for this inventory item."
      title="Edit item"
      onClose={closeSheet}
    >
      <ItemEditor
        item={item}
        onCancel={closeSheet}
        onDelete={closeSheet}
        onSave={closeSheet}
      />
    </BottomSheet>
  );
}
