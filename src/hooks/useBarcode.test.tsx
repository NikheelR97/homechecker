import { act, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { vi } from "vitest";

const quaggaMock = vi.hoisted(() => {
  let detectedHandler:
    | ((result: { codeResult?: { code?: string | null } }) => void)
    | undefined;

  return {
    emitDetected(code: string | null) {
      detectedHandler?.({ codeResult: { code } });
    },
    init: vi.fn().mockResolvedValue(undefined),
    offDetected: vi.fn(),
    onDetected: vi.fn(
      (handler: (result: { codeResult?: { code?: string | null } }) => void) => {
        detectedHandler = handler;
      },
    ),
    reset() {
      detectedHandler = undefined;
      this.init.mockClear();
      this.offDetected.mockClear();
      this.onDetected.mockClear();
      this.start.mockClear();
      this.stop.mockClear();
    },
    start: vi.fn(),
    stop: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("@ericblade/quagga2", () => ({
  default: {
    init: quaggaMock.init,
    offDetected: quaggaMock.offDetected,
    onDetected: quaggaMock.onDetected,
    start: quaggaMock.start,
    stop: quaggaMock.stop,
  },
}));

import { useBarcode } from "@/hooks/useBarcode";

function BarcodeHarness({
  active,
  onDetected,
}: {
  active: boolean;
  onDetected: (code: string) => void;
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const scannerState = useBarcode({ active, onDetected, targetRef });

  return (
    <div>
      <div ref={targetRef} data-testid="scanner-target" />
      <span>{scannerState.status}</span>
    </div>
  );
}

function mockCameraAccess() {
  const getUserMedia = vi.fn();

  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia,
    },
  });

  return getUserMedia;
}

function resetBarcodeHookTestState() {
  quaggaMock.reset();
  vi.restoreAllMocks();
  mockCameraAccess();
}

describe("useBarcode detection behavior", () => {
  beforeEach(() => {
    resetBarcodeHookTestState();
  });

  it("suppresses duplicate detections within the rolling duplicate window", async () => {
    const onDetected = vi.fn();
    const getUserMedia = mockCameraAccess();

    vi.spyOn(Date, "now")
      .mockReturnValueOnce(1_000)
      .mockReturnValueOnce(1_300)
      .mockReturnValueOnce(3_600);

    render(<BarcodeHarness active onDetected={onDetected} />);

    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());

    act(() => {
      quaggaMock.emitDetected("12345678");
      quaggaMock.emitDetected("12345678");
      quaggaMock.emitDetected("12345678");
    });

    expect(onDetected).toHaveBeenCalledTimes(2);
    expect(onDetected).toHaveBeenNthCalledWith(1, "12345678");
    expect(onDetected).toHaveBeenNthCalledWith(2, "12345678");
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("reports permission-denied camera failures as a usable manual fallback", async () => {
    quaggaMock.init.mockRejectedValueOnce({ name: "NotAllowedError" });

    render(<BarcodeHarness active onDetected={() => {}} />);

    await waitFor(() =>
      expect(screen.getByText("permission-denied")).toBeInTheDocument(),
    );
  });

  it("reports missing camera support without trying to start Quagga", () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });

    render(<BarcodeHarness active onDetected={() => {}} />);

    expect(screen.getByText("unavailable")).toBeInTheDocument();
    expect(quaggaMock.init).not.toHaveBeenCalled();
  });

  it("ignores unsupported decoded values and maps unreadable devices to unavailable", async () => {
    quaggaMock.init.mockRejectedValueOnce({ name: "NotReadableError" });

    const unavailableHarness = render(<BarcodeHarness active onDetected={() => {}} />);

    await waitFor(() => expect(screen.getByText("unavailable")).toBeInTheDocument());
    unavailableHarness.unmount();

    mockCameraAccess();
    const onDetected = vi.fn();

    render(<BarcodeHarness active onDetected={onDetected} />);

    await waitFor(() => expect(screen.getAllByText("ready")[0]).toBeInTheDocument());

    act(() => {
      quaggaMock.emitDetected("ABC-123");
    });

    expect(onDetected).not.toHaveBeenCalled();
  });
});

describe("useBarcode fallback and cleanup", () => {
  beforeEach(() => {
    resetBarcodeHookTestState();
  });

  it("stops the scanner session during cleanup", async () => {
    const { unmount } = render(<BarcodeHarness active onDetected={() => {}} />);

    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());

    unmount();

    await waitFor(() => expect(quaggaMock.stop).toHaveBeenCalledTimes(1));
  });
});
