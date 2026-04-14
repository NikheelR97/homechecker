"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Trash2 } from "lucide-react";

import { MAX_BRAND_LENGTH, MAX_ITEM_NAME_LENGTH, MAX_NOTES_LENGTH, MAX_QUANTITY } from "@/lib/constants";
import { cn, formatLabel } from "@/lib/utils";
import {
  APP_CATEGORY_VALUES,
  ROOM_VALUES,
  type AppCategory,
  type InventoryItem,
  type Room,
} from "@/types";
import { useInventoryStore } from "@/stores/inventoryStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type EditorFormState = {
  appCategory: AppCategory;
  brand: string;
  name: string;
  notes: string;
  quantity: number;
  room: Room;
};

type SetFormState = Dispatch<SetStateAction<EditorFormState>>;

function buildInitialFormState(item: InventoryItem): EditorFormState {
  return {
    appCategory: item.appCategory,
    brand: item.brand ?? "",
    name: item.name,
    notes: item.notes,
    quantity: item.quantity,
    room: item.room,
  };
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
      <p className="text-sm font-medium text-text-primary">Quantity</p>
      <div className="flex items-center gap-2">
        <Button
          aria-label="Decrease quantity"
          disabled={disabled || quantity <= 1}
          size="sm"
          variant="secondary"
          onClick={() => onChange(Math.max(1, quantity - 1))}
        >
          -
        </Button>
        <span
          aria-label={`Quantity: ${quantity}`}
          className="min-w-8 text-center text-lg font-semibold text-text-primary"
        >
          {quantity}
        </span>
        <Button
          aria-label="Increase quantity"
          disabled={disabled || quantity >= MAX_QUANTITY}
          size="sm"
          variant="secondary"
          onClick={() => onChange(Math.min(MAX_QUANTITY, quantity + 1))}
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

function EditorFields({
  disabled,
  formState,
  setFormState,
}: {
  disabled: boolean;
  formState: EditorFormState;
  setFormState: SetFormState;
}) {
  return (
    <div className="space-y-4">
      <Input
        label="Item name"
        disabled={disabled}
        maxLength={MAX_ITEM_NAME_LENGTH}
        value={formState.name}
        onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
      />
      <Input
        label="Brand"
        disabled={disabled}
        maxLength={MAX_BRAND_LENGTH}
        placeholder="Optional"
        value={formState.brand}
        onChange={(e) => setFormState((s) => ({ ...s, brand: e.target.value }))}
      />
      <CategorySelect
        appCategory={formState.appCategory}
        disabled={disabled}
        onChange={(appCategory) => setFormState((s) => ({ ...s, appCategory }))}
      />
      <RoomSelector
        disabled={disabled}
        room={formState.room}
        onChange={(room) => setFormState((s) => ({ ...s, room }))}
      />
      <QuantityStepper
        disabled={disabled}
        quantity={formState.quantity}
        onChange={(quantity) => setFormState((s) => ({ ...s, quantity }))}
      />
      <label className="block space-y-2">
        <span className="text-sm font-medium text-text-primary">Notes</span>
        <textarea
          className="w-full rounded-[var(--radius-input)] border border-border-subtle bg-bg-recessed px-3 py-3 text-[15px] text-text-primary outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-text-secondary focus:border-accent focus:bg-bg-surface focus:ring-4 focus:ring-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:cursor-not-allowed disabled:text-text-disabled"
          disabled={disabled}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="Optional notes\u2026"
          rows={3}
          value={formState.notes}
          onChange={(e) => setFormState((s) => ({ ...s, notes: e.target.value }))}
        />
      </label>
    </div>
  );
}

type EditorActionsProps = {
  deleting: boolean;
  disabled: boolean;
  itemName: string;
  onCancel: () => void;
  onDelete: () => void;
  onSave: () => void;
  saving: boolean;
  submitError: string | null;
};

function EditorActions({
  deleting,
  disabled,
  itemName,
  onCancel,
  onDelete,
  onSave,
  saving,
  submitError,
}: EditorActionsProps) {
  return (
    <div className="space-y-3 pt-2">
      {submitError ? (
        <p className="text-sm font-medium text-error">{submitError}</p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button
          aria-label={`Delete ${itemName}`}
          className="text-error"
          disabled={disabled}
          loading={deleting}
          size="sm"
          variant="ghost"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
          Delete item
        </Button>
        <div className="flex gap-3">
          <Button disabled={disabled} variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={disabled} loading={saving} onClick={onSave}>
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

export type ItemEditorProps = {
  item: InventoryItem;
  onCancel: () => void;
  onDelete: () => void;
  onSave: () => void;
};

export function ItemEditor({ item, onCancel, onDelete, onSave }: ItemEditorProps) {
  const [formState, setFormState] = useState(() => buildInitialFormState(item));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const updateItem = useInventoryStore((s) => s.updateItem);
  const deleteItem = useInventoryStore((s) => s.deleteItem);

  async function handleSave() {
    if (formState.name.trim().length === 0) {
      setSubmitError("Item name is required");
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      await updateItem(item.id, {
        appCategory: formState.appCategory,
        brand: formState.brand.trim() || null,
        name: formState.name.trim(),
        notes: formState.notes.trim(),
        quantity: formState.quantity,
        room: formState.room,
      });
      onSave();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteItem(item.id);
      onDelete();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to delete item.");
    } finally {
      setDeleting(false);
    }
  }

  const disabled = saving || deleting;

  return (
    <div className="space-y-4">
      <EditorFields disabled={disabled} formState={formState} setFormState={setFormState} />
      <EditorActions
        deleting={deleting}
        disabled={disabled}
        itemName={item.name}
        onCancel={onCancel}
        onDelete={() => void handleDelete()}
        onSave={() => void handleSave()}
        saving={saving}
        submitError={submitError}
      />
    </div>
  );
}
