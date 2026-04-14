import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

function renderItem(
  overrides: Partial<{
    onDecrement: () => Promise<void>;
    onDelete: () => Promise<void>;
    onEdit: () => void;
    onIncrement: () => Promise<void>;
  }> = {},
) {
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

function createDeferredDelete() {
  let resolvePromise = () => {};
  const promise = new Promise<void>((resolve) => {
    resolvePromise = resolve;
  });

  return { promise, resolvePromise };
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

it("shows the confirm overlay when Delete is pressed - does not immediately delete", () => {
  const { onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  expect(onDelete).not.toHaveBeenCalled();
});

it("shows the confirm overlay when Backspace is pressed - does not immediately delete", () => {
  const { onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Backspace" });
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  expect(onDelete).not.toHaveBeenCalled();
});

it("calls onDelete after tapping the Delete confirm button", async () => {
  const { onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
});

it("dismisses the overlay without deleting when Cancel is tapped", () => {
  const { onDelete } = renderItem();
  const listItem = screen.getByRole("listitem");

  fireEvent.keyDown(listItem, { key: "Delete" });
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(onDelete).not.toHaveBeenCalled();
  expect(listItem).toHaveFocus();
});

it("dismisses the overlay when Escape is pressed", () => {
  renderItem();
  const listItem = screen.getByRole("listitem");

  fireEvent.keyDown(listItem, { key: "Delete" });
  fireEvent.keyDown(listItem, { key: "Escape" });

  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(listItem).toHaveFocus();
});

it("suspends row shortcuts while the confirm overlay is open", () => {
  const { onDecrement, onEdit, onIncrement } = renderItem();
  const listItem = screen.getByRole("listitem");

  fireEvent.keyDown(listItem, { key: "Delete" });
  fireEvent.keyDown(listItem, { key: "ArrowRight" });
  fireEvent.keyDown(listItem, { key: "ArrowLeft" });
  fireEvent.keyDown(listItem, { key: "Enter" });

  expect(onIncrement).not.toHaveBeenCalled();
  expect(onDecrement).not.toHaveBeenCalled();
  expect(onEdit).not.toHaveBeenCalled();
});

it("shows the deleting state while a delete request is in flight", async () => {
  const deferredDelete = createDeferredDelete();
  const onDelete = vi.fn().mockReturnValue(deferredDelete.promise);

  renderItem({ onDelete });
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled(),
  );
  expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

  deferredDelete.resolvePromise();
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});

it("keeps the confirm overlay open and shows an error when delete fails", async () => {
  const onDelete = vi.fn().mockRejectedValue(new Error("Unable to delete item."));
  renderItem({ onDelete });

  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() =>
    expect(screen.getByText("Unable to delete item.")).toBeInTheDocument(),
  );
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

it("shows a fallback error when delete rejects with a non-Error value", async () => {
  const onDelete = vi.fn().mockRejectedValue("nope");
  renderItem({ onDelete });

  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Delete" });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() =>
    expect(screen.getByText("Unable to delete this item.")).toBeInTheDocument(),
  );
});

it("calls onEdit when Enter is pressed", () => {
  const { onEdit } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Enter" });
  expect(onEdit).toHaveBeenCalledTimes(1);
});

it("fires a separate increment per keypress - no merged double-fire", () => {
  const { onIncrement } = renderItem();
  const listItem = screen.getByRole("listitem");

  fireEvent.keyDown(listItem, { key: "ArrowRight" });
  fireEvent.keyDown(listItem, { key: "ArrowRight" });

  expect(onIncrement).toHaveBeenCalledTimes(2);
});

it("does not call any action for unrelated keys", () => {
  const { onIncrement, onDecrement, onDelete } = renderItem();
  fireEvent.keyDown(screen.getByRole("listitem"), { key: "Escape" });
  expect(onIncrement).not.toHaveBeenCalled();
  expect(onDecrement).not.toHaveBeenCalled();
  expect(onDelete).not.toHaveBeenCalled();
});
