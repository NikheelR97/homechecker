"use client";

import { useState } from "react";
import { ArrowRight, Layers3 } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

const roomOptions = ["Kitchen", "Bedroom", "Bathroom", "Office"];

function PreviewFooter({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button variant="secondary" className="sm:flex-1" onClick={onClose}>
        Cancel
      </Button>
      <Button className="sm:flex-1" onClick={onClose}>
        Add to Inventory
      </Button>
    </div>
  );
}

function PreviewSheetContent({
  itemName,
  selectedRoom,
  setItemName,
  setSelectedRoom,
}: {
  itemName: string;
  selectedRoom: string;
  setItemName: (value: string) => void;
  setSelectedRoom: (value: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-4">
        <div className="rounded-full bg-bg-surface p-3 text-accent shadow-[var(--shadow-card)]">
          <Layers3 className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-text-primary">Scanned metadata preview</p>
          <p className="text-sm text-text-secondary">Barcode lookup will hydrate this summary.</p>
        </div>
      </div>
      <Input
        label="Item name"
        helperText="Bound by MAX_ITEM_NAME_LENGTH and validated before persistence."
        value={itemName}
        onChange={(event) => setItemName(event.target.value)}
      />
      <div>
        <p className="text-sm font-medium text-text-primary">Room</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {roomOptions.map((room) => (
            <Button
              key={room}
              size="sm"
              variant={selectedRoom === room ? "primary" : "secondary"}
              onClick={() => setSelectedRoom(room)}
            >
              {room}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between rounded-[var(--radius-card)] border border-border-subtle bg-bg-base p-4">
        <div>
          <p className="text-sm font-medium text-text-primary">Selected location</p>
          <p className="mt-1 text-sm text-text-secondary">
            The active chip styling and sheet motion are production-bound.
          </p>
        </div>
        <Badge variant="success">{selectedRoom}</Badge>
      </div>
    </div>
  );
}

export function ScannerPreviewPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [itemName, setItemName] = useState("Kitchen Blender");
  const [selectedRoom, setSelectedRoom] = useState("Kitchen");

  return (
    <>
      <Card className="bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bg-surface)_92%,var(--accent)_8%)_0%,var(--bg-surface)_100%)]">
        <Badge size="sm">Design System Preview</Badge>
        <h2 className="mt-4 text-2xl font-semibold tracking-[-0.01em] text-text-primary">
          Quick add rehearsal
        </h2>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          This sprint focuses on the primitives every later flow will compose. Open the sheet to
          preview the motion, spacing, and input treatment.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => setIsOpen(true)}>Open Preview Sheet</Button>
          <Button variant="secondary">
            Manual entry
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
      <BottomSheet
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title="Review scanned item"
        description="This preview mirrors the sheet architecture we will reuse for scanner results and item details."
        footer={<PreviewFooter onClose={() => setIsOpen(false)} />}
      >
        <PreviewSheetContent
          itemName={itemName}
          selectedRoom={selectedRoom}
          setItemName={setItemName}
          setSelectedRoom={setSelectedRoom}
        />
      </BottomSheet>
    </>
  );
}
