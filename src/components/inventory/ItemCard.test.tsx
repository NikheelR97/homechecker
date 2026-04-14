import { render, screen } from "@testing-library/react";

import { ItemCard } from "@/components/inventory/ItemCard";
import type { InventoryItem } from "@/types";

const baseItem: InventoryItem = {
  id: "a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5",
  barcode: null,
  name: "Desk Lamp",
  brand: "Lumina",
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

it("renders the item name", () => {
  render(<ItemCard item={baseItem} />);
  expect(screen.getByText("Desk Lamp")).toBeInTheDocument();
});

it("renders the brand when present", () => {
  render(<ItemCard item={baseItem} />);
  expect(screen.getByText("Lumina")).toBeInTheDocument();
});

it("renders the quantity with an accessible label", () => {
  render(<ItemCard item={baseItem} />);
  expect(screen.getByLabelText("Quantity: 2")).toBeInTheDocument();
});

it("renders room and category badges", () => {
  render(<ItemCard item={baseItem} />);
  expect(screen.getByText("Office")).toBeInTheDocument();
  expect(screen.getByText("Electronics")).toBeInTheDocument();
});

it("omits the brand when brand is null", () => {
  render(<ItemCard item={{ ...baseItem, brand: null }} />);
  expect(screen.queryByText("Lumina")).toBeNull();
});

it("renders no img element when imageUrl is null", () => {
  render(<ItemCard item={{ ...baseItem, imageUrl: null }} />);
  expect(screen.queryByRole("img")).toBeNull();
});

it("shows a pending badge when barcodeLookupStatus is pending", () => {
  render(<ItemCard item={{ ...baseItem, barcodeLookupStatus: "pending" }} />);
  expect(screen.getByText("Pending")).toBeInTheDocument();
});

it("does not show a pending badge for resolved items", () => {
  render(<ItemCard item={{ ...baseItem, barcodeLookupStatus: "resolved" }} />);
  expect(screen.queryByText("Pending")).toBeNull();
});
