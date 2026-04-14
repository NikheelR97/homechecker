import { fireEvent, render, screen } from "@testing-library/react";

import { FilterBar } from "@/components/inventory/FilterBar";
import { useUiStore } from "@/stores/uiStore";

function resetUiStore() {
  useUiStore.setState({
    activeSheet: null,
    filterCategory: "all",
    scannerActive: false,
    searchQuery: "",
    selectedItemId: null,
    sortBy: "updated-desc",
  });
}

beforeEach(resetUiStore);

it("renders a search input", () => {
  render(<FilterBar />);
  expect(screen.getByRole("textbox", { name: /search inventory/i })).toBeInTheDocument();
});

it("marks the All chip as active by default", () => {
  render(<FilterBar />);
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
});

it("marks a category chip as active when that category is selected in the store", () => {
  useUiStore.setState({ filterCategory: "electronics" });
  render(<FilterBar />);
  expect(screen.getByRole("button", { name: "Electronics" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");
});

it("updates filterCategory in the store when a chip is clicked", () => {
  render(<FilterBar />);
  fireEvent.click(screen.getByRole("button", { name: "Electronics" }));
  expect(useUiStore.getState().filterCategory).toBe("electronics");
});

it("resets to all when the All chip is clicked", () => {
  useUiStore.setState({ filterCategory: "electronics" });
  render(<FilterBar />);
  fireEvent.click(screen.getByRole("button", { name: "All" }));
  expect(useUiStore.getState().filterCategory).toBe("all");
});

it("updates searchQuery in the store on input change", () => {
  render(<FilterBar />);
  fireEvent.change(screen.getByRole("textbox", { name: /search inventory/i }), {
    target: { value: "lamp" },
  });
  expect(useUiStore.getState().searchQuery).toBe("lamp");
});

it("updates sortBy in the store when the dropdown changes", () => {
  render(<FilterBar />);
  fireEvent.change(screen.getByRole("combobox", { name: /sort items/i }), {
    target: { value: "name-asc" },
  });
  expect(useUiStore.getState().sortBy).toBe("name-asc");
});
