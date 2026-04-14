import { act, render, screen, waitFor } from "@testing-library/react";

import { useOffline } from "@/hooks/useOffline";

function OnlineStatusHarness() {
  const { isOnline } = useOffline();

  return <span>{isOnline ? "online" : "offline"}</span>;
}

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value,
  });
}

beforeEach(() => {
  setNavigatorOnline(true);
});

it("syncs the browser online state after mount", async () => {
  setNavigatorOnline(false);

  render(<OnlineStatusHarness />);

  await waitFor(() => {
    expect(screen.getByText("offline")).toBeInTheDocument();
  });
});

it("updates when the browser goes offline and online again", () => {
  render(<OnlineStatusHarness />);

  setNavigatorOnline(false);
  act(() => {
    window.dispatchEvent(new Event("offline"));
  });

  expect(screen.getByText("offline")).toBeInTheDocument();

  setNavigatorOnline(true);
  act(() => {
    window.dispatchEvent(new Event("online"));
  });

  expect(screen.getByText("online")).toBeInTheDocument();
});
