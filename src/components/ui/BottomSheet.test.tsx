import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { vi } from "vitest";

import { BottomSheet } from "@/components/ui/BottomSheet";

function BottomSheetHarness({
  onClose,
}: {
  onClose: () => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setOpen(false);
        onClose();
      }}
      title="Review item"
      description="Confirm details before saving."
    >
      <p>Sheet body</p>
    </BottomSheet>
  );
}

describe("BottomSheet", () => {
  it("renders an accessible dialog when open", () => {
    render(
      <BottomSheet open onClose={() => {}} title="Review item">
        <p>Body content</p>
      </BottomSheet>,
    );

    const dialog = screen.getByRole("dialog", { name: "Review item" });

    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveFocus();
    expect(screen.getByText("Body content")).toBeInTheDocument();
  });

  it("dismisses when the backdrop is clicked", () => {
    const onClose = vi.fn();

    render(<BottomSheetHarness onClose={onClose} />);

    fireEvent.click(screen.getByTestId("bottom-sheet-backdrop"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dismisses on Escape and renders the footer when provided", () => {
    const onClose = vi.fn();

    render(
      <BottomSheet
        open
        onClose={onClose}
        title="Review item"
        description="Confirm details before saving."
        footer={<button type="button">Save item</button>}
      >
        <p>Body content</p>
      </BottomSheet>,
    );

    expect(screen.getByRole("button", { name: "Save item" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
