import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { AppStatusBanner } from "@/components/app/AppStatusBanner";

type PendingEnrichmentSyncState = {
  hasHydrated: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
};

const usePendingEnrichmentSyncMock = vi.fn<() => PendingEnrichmentSyncState>();

vi.mock("@/hooks/usePendingEnrichmentSync", () => ({
  usePendingEnrichmentSync: () => usePendingEnrichmentSyncMock(),
}));

beforeEach(() => {
  usePendingEnrichmentSyncMock.mockReset();
});

it("shows the offline banner while the browser is disconnected", () => {
  usePendingEnrichmentSyncMock.mockReturnValue({
    hasHydrated: true,
    isOnline: false,
    isSyncing: false,
    pendingCount: 0,
  });

  render(<AppStatusBanner />);

  expect(screen.getByText("Offline - changes will sync automatically.")).toBeVisible();
});

it("shows the reconnect sync banner while pending enrichment is running", () => {
  usePendingEnrichmentSyncMock.mockReturnValue({
    hasHydrated: true,
    isOnline: true,
    isSyncing: true,
    pendingCount: 2,
  });

  render(<AppStatusBanner />);

  expect(screen.getByText("Back online - updating 2 pending items.")).toBeVisible();
});

it("renders nothing when the shell is online and idle", () => {
  usePendingEnrichmentSyncMock.mockReturnValue({
    hasHydrated: true,
    isOnline: true,
    isSyncing: false,
    pendingCount: 0,
  });

  const { container } = render(<AppStatusBanner />);

  expect(container).toBeEmptyDOMElement();
});
