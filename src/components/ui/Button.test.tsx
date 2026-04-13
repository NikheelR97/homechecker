import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { Button } from "@/components/ui/Button";

describe("Button", () => {
  it("renders its label and handles clicks", () => {
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Add item</Button>);

    fireEvent.click(screen.getByRole("button", { name: "Add item" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables interaction while loading", () => {
    const onClick = vi.fn();

    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Saving" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("supports icon-only buttons with an aria-label", () => {
    render(
      <Button aria-label="Close preview">
        {null}
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Close preview" })).toBeInTheDocument();
  });
});
