import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { SwipeableItem } from "@/components/inventory/SwipeableItem";
import type { InventoryItem } from "@/types";

const baseItem: InventoryItem = {
  id: "c1d2e3f4-a5b6-4c7d-8e9f-a0b1c2d3e4f5",
  barcode: null,
  name: "Desk Lamp",
  brand: null,
  appCategory: "electronics",
  sourceCategoryRaw: null,
  room: "office",
  quantity: 2,
  notes: "",
  imageUrl: null,
  source: "manual",
  barcodeLookupStatus: "manual",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

function renderItem(overrides: Partial<{
  onDecrement: () => Promise<void>;
  onDelete: () => Promise<void>;
  onEdit: () => void;
  onIncrement: () => Promise<void>;
}> = {}) {
  const props = {
    item: baseItem,
    onDecrement: vi.fn().mockResolvedValue(undefined) as () => Promise<void>,
    onDelete: vi.fn().mockResolvedValue(undefined) as () => Promise<void>,
    onEdit: vi.fn(),
    onIncrement: vi.fn().mockResolvedValue(undefined) as () => Promise<void>,
    ...overrides,
  };

  render(<SwipeableItem {...props} />);

  return props;
}

it("renders the item name", () => {
  renderItem();
  expect(screen.getByText("Desk Lamp")).toBeInTheDocument();
});

it("exposes an accessible listitem with item name and quantity in the label", () => {
  renderItem();
  expect(
    screen.getByRole("listitem", { name: /desk lamp.*quantity 2/i }),
  ).toBeInTheDocument();
});

it("calls onIncrement once when ArrowRight is pressed", () => {
  const { onIncrement } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "ArrowRight" });
  expect(onIncrement).toHaveBeenCalledTimes(1);
});

it("calls onDecrement once when ArrowLeft is pressed", () => {
  const { onDecrement } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "ArrowLeft" });
  expect(onDecrement).toHaveBeenCalledTimes(1);
});

it("calls onDelete once when Delete is pressed", () => {
  const { onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  expect(onDelete).toHaveBeenCalledTimes(1);
});

it("calls onDelete once when Backspace is pressed as alternative", () => {
  const { onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Backspace" });
  expect(onDelete).toHaveBeenCalledTimes(1);
});

it("fires a separate increment per keypress — no merged double-fire", () => {
  const { onIncrement } = renderItem();
  const el = screen.getByRole("listitem");
  fireEvent.keyDown(el, { key: "ArrowRight" });
  fireEvent.keyDown(el, { key: "ArrowRight" });
  expect(onIncrement).toHaveBeenCalledTimes(2);
});

it("does not call any action for unrelated keys", () => {
  const { onIncrement, onDecrement, onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Enter" });
  expect(onIncrement).not.toHaveBeenCalled();
  expect(onDecrement).not.toHaveBeenCalled();
  expect(onDelete).not.toHaveBeenCalled();
});
