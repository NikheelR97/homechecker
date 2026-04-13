import { render, screen } from "@testing-library/react";

import { Card } from "@/components/ui/Card";

describe("Card", () => {
  it("renders children inside the surface wrapper", () => {
    render(<Card>Inventory ready</Card>);

    expect(screen.getByText("Inventory ready")).toBeInTheDocument();
  });

  it("supports semantic element overrides", () => {
    const { container } = render(<Card as="section">Scanner shell</Card>);
    const section = container.querySelector("section");

    expect(section).not.toBeNull();
    expect(section).toHaveTextContent("Scanner shell");
  });

  it("supports padding variants", () => {
    const { container } = render(<Card padding="lg">Inventory ready</Card>);
    const card = container.firstElementChild;

    expect(card).toHaveClass("p-6");
  });
});
