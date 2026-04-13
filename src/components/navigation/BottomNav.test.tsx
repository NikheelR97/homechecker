import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { BottomNav } from "@/components/navigation/BottomNav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/inventory",
}));

describe("BottomNav", () => {
  it("marks the current page link", () => {
    render(<BottomNav />);

    expect(
      screen.getByRole("link", { name: /inventory/i }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("renders the primary destinations", () => {
    render(<BottomNav />);

    expect(screen.getByRole("link", { name: /scanner/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /settings/i })).toBeInTheDocument();
  });
});
