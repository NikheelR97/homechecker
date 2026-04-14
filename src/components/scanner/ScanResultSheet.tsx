"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import Image from "next/image";
import { PackageSearch } from "lucide-react";

import {
  clampScanQuantity,
  hasReachedMaxScanQuantity,
  mapProductCategoryToAppCategory,
  suggestRoomForCategory,
} from "@/lib/scanner";
import { cn } from "@/lib/utils";
import {
  APP_CATEGORY_VALUES,
  ROOM_VALUES,
  type AppCategory,
  type Room,
  type ScanSaveDraft,
  type ScanSheetState,
} from "@/types";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type ScanResultSheetProps = {
  onClose: () => void;
  onSave: (draft: ScanSaveDraft) => Promise<void>;
  open: boolean;
  saving: boolean;
  state: ScanSheetState;
};

type SheetFormState = {
  appCategory: AppCategory;
  name: string;
  quantity: number;
  room: Room;
};

function formatLabel(value: string) {
  return value
    .split("-")
    .map((part) => `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}`)
    .join(" ");
}

function buildStateKey(state: ScanSheetState) {
  if (state.kind === "resolved") {
    return `${state.kind}:${state.barcode}`;
  }

  if (state.kind === "loading" || state.kind === "not-found" || state.kind === "pending") {
    return `${state.kind}:${state.barcode}`;
  }

  return state.kind;
}

function createInitialFormState(state: ScanSheetState): SheetFormState {
  if (state.kind === "resolved") {
    const appCategory = mapProductCategoryToAppCategory(state.product.categoryRaw);

    return {
      appCategory,
      name: state.product.title,
      quantity: 1,
      room: suggestRoomForCategory(appCategory),
    };
  }

  return {
    appCategory: "other",
    name: "",
    quantity: 1,
    room: "other",
  };
}

function buildSheetTitle(state: ScanSheetState) {
  if (state.kind === "loading") {
    return "Checking barcode";
  }

  if (state.kind === "resolved") {
    return "Ready to add";
  }

  if (state.kind === "pending") {
    return "Add now, enrich later";
  }

  if (state.kind === "manual") {
    return "Manual entry";
  }

  return "Add item manually";
}

function buildSheetDescription(state: ScanSheetState) {
  if (state.kind === "loading") {
    return `We found ${state.barcode}. Hold on while we fetch product details.`;
  }

  if (state.kind === "resolved") {
    return "Review the detected item, choose a room, and save it into inventory.";
  }

  if (state.kind === "pending" || state.kind === "not-found") {
    return state.message;
  }

  return "Add an item without using the camera.";
}

function isManualState(state: ScanSheetState) {
  return (
    state.kind === "manual" ||
    state.kind === "not-found" ||
    state.kind === "pending"
  );
}

function ProductPreview({
  state,
}: {
  state: Extract<ScanSheetState, { kind: "resolved" }>;
}) {
  return (
    <div className="flex gap-4 rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-4">
      {state.product.imageUrl ? (
        <Image
          src={state.product.imageUrl}
          alt={state.product.title}
          width={96}
          height={96}
          className="h-24 w-24 rounded-[20px] object-cover"
        />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-[20px] bg-bg-surface">
          <PackageSearch className="h-8 w-8 text-text-secondary" />
        </div>
      )}
      <div className="min-w-0">
        <Badge size="sm" variant="success">
          Barcode matched
        </Badge>
        <h3 className="mt-3 text-xl font-semibold text-text-primary">
          {state.product.title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {state.product.brand ?? "Unknown brand"}
        </p>
        {state.product.categoryRaw ? (
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            {state.product.categoryRaw}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function QuantityStepper({
  disabled,
  onChange,
  quantity,
}: {
  disabled: boolean;
  onChange: (value: number) => void;
  quantity: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-[var(--radius-card)] border border-border-subtle bg-bg-surface px-4 py-3">
      <div>
        <p className="text-sm font-medium text-text-primary">Quantity</p>
        <p className="mt-1 text-sm text-text-secondary">
          Keep household counts accurate.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          aria-label="Decrease quantity"
          disabled={disabled || quantity <= 1}
          size="sm"
          variant="secondary"
          onClick={() => onChange(clampScanQuantity(quantity - 1))}
        >
          -
        </Button>
        <span className="min-w-8 text-center text-lg font-semibold text-text-primary">
          {quantity}
        </span>
        <Button
          aria-label="Increase quantity"
          disabled={disabled || hasReachedMaxScanQuantity(quantity)}
          size="sm"
          variant="secondary"
          onClick={() => onChange(clampScanQuantity(quantity + 1))}
        >
          +
        </Button>
      </div>
    </div>
  );
}

function RoomSelector({
  disabled,
  onChange,
  room,
}: {
  disabled: boolean;
  onChange: (value: Room) => void;
  room: Room;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-text-primary">Room</p>
      <div className="flex flex-wrap gap-2">
        {ROOM_VALUES.map((value) => (
          <button
            key={value}
            type="button"
            disabled={disabled}
            className={cn(
              "rounded-[var(--radius-pill)] border px-3 py-2 text-sm font-medium transition-colors",
              room === value
                ? "border-accent bg-accent text-white"
                : "border-border-subtle bg-bg-recessed text-text-secondary hover:bg-bg-surface hover:text-text-primary",
            )}
            onClick={() => onChange(value)}
          >
            {formatLabel(value)}
          </button>
        ))}
      </div>
    </div>
  );
}

function CategorySelect({
  appCategory,
  disabled,
  onChange,
}: {
  appCategory: AppCategory;
  disabled: boolean;
  onChange: (value: AppCategory) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-text-primary">Category</span>
      <select
        className="w-full rounded-[var(--radius-input)] border border-border-subtle bg-bg-recessed px-3 py-3 text-[15px] text-text-primary outline-none transition-[border-color,box-shadow,background-color] duration-150 focus:border-accent focus:bg-bg-surface focus:ring-4 focus:ring-[color-mix(in_srgb,var(--accent)_16%,transparent)]"
        disabled={disabled}
        value={appCategory}
        onChange={(event) => onChange(event.target.value as AppCategory)}
      >
        {APP_CATEGORY_VALUES.map((value) => (
          <option key={value} value={value}>
            {formatLabel(value)}
          </option>
        ))}
      </select>
    </label>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-5">
      <div className="h-3 w-24 rounded-full bg-border-subtle" />
      <div className="h-7 w-2/3 rounded-full bg-border-subtle" />
      <div className="h-4 w-full rounded-full bg-border-subtle" />
      <div className="h-4 w-5/6 rounded-full bg-border-subtle" />
    </div>
  );
}

function ManualModeBadge({ state }: { state: ScanSheetState }) {
  if (state.kind === "pending") {
    return <Badge variant="warning">Metadata will retry later</Badge>;
  }

  if (state.kind === "not-found") {
    return <Badge variant="default">Barcode not found</Badge>;
  }

  if (state.kind === "manual") {
    return <Badge variant="default">Manual entry</Badge>;
  }

  return null;
}

function buildSaveDraft(state: ScanSheetState, formState: SheetFormState): ScanSaveDraft {
  if (state.kind === "resolved") {
    return {
      barcode: state.barcode,
      kind: "resolved",
      product: state.product,
      quantity: formState.quantity,
      room: formState.room,
    };
  }

  if (state.kind === "pending" || state.kind === "not-found") {
    return {
      appCategory: formState.appCategory,
      barcode: state.barcode,
      kind: "manual",
      name: formState.name,
      quantity: formState.quantity,
      reason: state.kind,
      room: formState.room,
    };
  }

  return {
    appCategory: formState.appCategory,
    barcode: null,
    kind: "manual",
    name: formState.name,
    quantity: formState.quantity,
    reason: "manual",
    room: formState.room,
  };
}

function ManualFields({
  formState,
  saving,
  setFormState,
  state,
}: {
  formState: SheetFormState;
  saving: boolean;
  setFormState: Dispatch<SetStateAction<SheetFormState>>;
  state: ScanSheetState;
}) {
  if (!isManualState(state)) {
    return null;
  }

  return (
    <>
      <ManualModeBadge state={state} />
      <Input
        label="Item name"
        disabled={saving}
        placeholder="Add a clear household item name"
        value={formState.name}
        onChange={(event) =>
          setFormState((currentState) => ({
            ...currentState,
            name: event.target.value,
          }))
        }
      />
      <CategorySelect
        appCategory={formState.appCategory}
        disabled={saving}
        onChange={(appCategory) =>
          setFormState((currentState) => ({
            ...currentState,
            appCategory,
            room: suggestRoomForCategory(appCategory),
          }))
        }
      />
    </>
  );
}

function ScanResultFields({
  formState,
  saving,
  setFormState,
  state,
  submitError,
}: {
  formState: SheetFormState;
  saving: boolean;
  setFormState: Dispatch<SetStateAction<SheetFormState>>;
  state: ScanSheetState;
  submitError: string | null;
}) {
  return (
    <div className="space-y-4">
      {state.kind === "loading" ? <LoadingState /> : null}
      {state.kind === "resolved" ? <ProductPreview state={state} /> : null}
      <ManualFields
        formState={formState}
        saving={saving}
        setFormState={setFormState}
        state={state}
      />
      {state.kind !== "loading" ? (
        <QuantityStepper
          disabled={saving}
          quantity={formState.quantity}
          onChange={(quantity) =>
            setFormState((currentState) => ({
              ...currentState,
              quantity,
            }))
          }
        />
      ) : null}
      {state.kind !== "loading" ? (
        <RoomSelector
          disabled={saving}
          room={formState.room}
          onChange={(room) =>
            setFormState((currentState) => ({
              ...currentState,
              room,
            }))
          }
        />
      ) : null}
      {submitError ? <p className="text-sm font-medium text-error">{submitError}</p> : null}
    </div>
  );
}

function SheetFooter({
  onClose,
  onSave,
  saving,
  state,
}: {
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
  state: ScanSheetState;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
      <Button disabled={saving} variant="secondary" onClick={onClose}>
        {state.kind === "loading" ? "Cancel" : "Scan again"}
      </Button>
      {state.kind !== "loading" ? (
        <Button loading={saving} onClick={onSave}>
          Add to inventory
        </Button>
      ) : null}
    </div>
  );
}

function ScanResultPanel({
  onClose,
  onSave,
  saving,
  state,
}: Omit<ScanResultSheetProps, "open">) {
  const [formState, setFormState] = useState<SheetFormState>(() =>
    createInitialFormState(state),
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSave() {
    try {
      setSubmitError(null);
      await onSave(buildSaveDraft(state, formState));
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save this inventory item.",
      );
    }
  }

  return (
    <BottomSheet
      open
      title={buildSheetTitle(state)}
      description={buildSheetDescription(state)}
      onClose={onClose}
      footer={
        <SheetFooter
          saving={saving}
          state={state}
          onClose={onClose}
          onSave={() => void handleSave()}
        />
      }
    >
      <ScanResultFields
        formState={formState}
        saving={saving}
        setFormState={setFormState}
        state={state}
        submitError={submitError}
      />
    </BottomSheet>
  );
}

export function ScanResultSheet({
  onClose,
  onSave,
  open,
  saving,
  state,
}: ScanResultSheetProps) {
  if (!open || state.kind === "closed") {
    return null;
  }

  return (
    <ScanResultPanel
      key={buildStateKey(state)}
      saving={saving}
      state={state}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
