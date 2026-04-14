import { MAX_ITEM_NAME_LENGTH } from "@/lib/constants";
import { useUiStore } from "@/stores/uiStore";

describe("ui store", () => {
  beforeEach(() => {
    useUiStore.setState({
      activeSheet: null,
      filterCategory: "all",
      scannerActive: true,
      searchQuery: "",
      selectedItemId: null,
      sortBy: "updated-desc",
    });
  });

  it("opens and closes sheets while tracking the selected item", () => {
    useUiStore.getState().openSheet("item-detail", "item-1");

    expect(useUiStore.getState().activeSheet).toBe("item-detail");
    expect(useUiStore.getState().selectedItemId).toBe("item-1");

    useUiStore.getState().closeSheet();

    expect(useUiStore.getState().activeSheet).toBeNull();
    expect(useUiStore.getState().selectedItemId).toBeNull();
  });

  it("updates bounded filter state", () => {
    useUiStore.getState().setFilterCategory("decor");
    useUiStore.getState().setSortBy("name-asc");
    useUiStore.getState().setSearchQuery(" desk lamp");

    expect(useUiStore.getState().filterCategory).toBe("decor");
    expect(useUiStore.getState().sortBy).toBe("name-asc");
    expect(useUiStore.getState().searchQuery).toBe("desk lamp");

    expect(() =>
      useUiStore.getState().setSearchQuery("a".repeat(MAX_ITEM_NAME_LENGTH + 1)),
    ).toThrow();
  });
});
