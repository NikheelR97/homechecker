import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { Input } from "@/components/ui/Input";

describe("Input", () => {
  it("connects the label to the input", () => {
    const onChange = vi.fn();

    render(
      <Input
        label="Item name"
        placeholder="Kitchen mixer"
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText("Item name");

    fireEvent.change(input, { target: { value: "Lamp" } });

    expect(input).toHaveAttribute("placeholder", "Kitchen mixer");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("shows error text and marks the field invalid", () => {
    render(<Input label="Room" error="Room is required" />);

    expect(screen.getByLabelText("Room")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Room is required")).toBeInTheDocument();
  });

  it("describes the input only with the rendered error message", () => {
    render(
      <Input
        id="item-notes"
        label="Notes"
        error="Notes are required"
        helperText="Add storage details."
      />,
    );

    expect(screen.getByLabelText("Notes")).toHaveAttribute(
      "aria-describedby",
      "item-notes-error",
    );
    expect(screen.queryByText("Add storage details.")).not.toBeInTheDocument();
  });

  it("shows helper text when no error is present", () => {
    render(
      <Input
        label="Notes"
        helperText="Keep this concise for the first sprint."
      />,
    );

    expect(
      screen.getByText("Keep this concise for the first sprint."),
    ).toBeInTheDocument();
  });
});
