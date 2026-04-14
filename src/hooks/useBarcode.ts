"use client";

import Quagga, { type QuaggaJSConfigObject, type QuaggaJSResultObject } from "@ericblade/quagga2";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";

import {
  MAX_BARCODE_SCAN_QUEUE,
  SCAN_DEBOUNCE_MS,
  SCAN_DUPLICATE_WINDOW_MS,
} from "@/lib/constants";
import { BarcodeSchema } from "@/schemas/item.schema";

const scannerReaders = [
  "ean_reader",
  "ean_8_reader",
  "upc_reader",
  "upc_e_reader",
] as const;

type BarcodeScannerStatus =
  | "idle"
  | "requesting-permission"
  | "ready"
  | "permission-denied"
  | "unavailable"
  | "error";

type BarcodeScannerState = {
  message: string | null;
  status: BarcodeScannerStatus;
};

type UseBarcodeOptions = {
  active: boolean;
  onDetected: (code: string) => void;
  targetRef: RefObject<HTMLDivElement | null>;
};

type RecentDetection = {
  code: string;
  detectedAt: number;
};

type DetectionRefs = {
  lastDetectedAtRef: RefObject<number>;
  recentDetectionsRef: RefObject<RecentDetection[]>;
};

function buildScannerState(
  status: BarcodeScannerStatus,
  message: string | null = null,
): BarcodeScannerState {
  return { message, status };
}

function getVideoConstraints(): MediaTrackConstraints {
  return {
    facingMode: { ideal: "environment" },
  };
}

function getErrorName(error: unknown) {
  if (typeof error !== "object" || error === null || !("name" in error)) {
    return "";
  }

  return typeof error.name === "string" ? error.name : "";
}

function mapCameraError(error: unknown) {
  const errorName = getErrorName(error);

  if (errorName === "NotAllowedError" || errorName === "SecurityError") {
    return buildScannerState(
      "permission-denied",
      "Camera access was denied. You can still add items manually.",
    );
  }

  if (errorName === "NotFoundError" || errorName === "NotReadableError") {
    return buildScannerState(
      "unavailable",
      "No usable camera was found on this device right now.",
    );
  }

  return buildScannerState(
    "error",
    "The scanner could not start. You can continue with manual entry.",
  );
}

function clearScannerTarget(target: HTMLDivElement) {
  target.replaceChildren();
}

function buildQuaggaConfig(target: HTMLDivElement): QuaggaJSConfigObject {
  return {
    canvas: {
      createOverlay: false,
    },
    decoder: {
      readers: [...scannerReaders],
    },
    frequency: 10,
    inputStream: {
      constraints: getVideoConstraints(),
      target,
      type: "LiveStream",
    },
    locate: true,
    locator: {
      halfSample: true,
      patchSize: "medium",
    },
    numOfWorkers: 0,
  };
}

function extractDetectedCode(result: QuaggaJSResultObject) {
  const parsedCode = BarcodeSchema.safeParse(result.codeResult?.code ?? "");

  if (!parsedCode.success) {
    return null;
  }

  return parsedCode.data;
}

function pruneRecentDetections(entries: RecentDetection[], now: number) {
  return entries
    .filter((entry) => now - entry.detectedAt < SCAN_DUPLICATE_WINDOW_MS)
    .slice(-MAX_BARCODE_SCAN_QUEUE);
}

function hasRecentDetection(entries: RecentDetection[], code: string) {
  return entries.some((entry) => entry.code === code);
}

async function stopScannerSession(target: HTMLDivElement) {
  try {
    await Quagga.stop();
  } catch {
    return;
  } finally {
    clearScannerTarget(target);
  }
}

function getPassiveScannerState(active: boolean) {
  if (!active) {
    return buildScannerState("idle");
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return buildScannerState(
      "unavailable",
      "The camera is unavailable. You can still add items manually.",
    );
  }

  return null;
}

function createDetectedHandler(
  refs: DetectionRefs,
  onDetected: (code: string) => void,
) {
  return (result: QuaggaJSResultObject) => {
    const code = extractDetectedCode(result);

    if (!code) {
      return;
    }

    const now = Date.now();

    if (now - (refs.lastDetectedAtRef.current ?? 0) < SCAN_DEBOUNCE_MS) {
      return;
    }

    const recentDetections = pruneRecentDetections(
      refs.recentDetectionsRef.current ?? [],
      now,
    );

    if (hasRecentDetection(recentDetections, code)) {
      refs.recentDetectionsRef.current = recentDetections;
      return;
    }

    refs.lastDetectedAtRef.current = now;
    refs.recentDetectionsRef.current = [...recentDetections, { code, detectedAt: now }];
    onDetected(code);
  };
}

async function handleScannerStartError({
  cancelled,
  error,
  setScannerState,
  started,
  target,
}: {
  cancelled: boolean;
  error: unknown;
  setScannerState: (state: BarcodeScannerState) => void;
  started: boolean;
  target: HTMLDivElement;
}) {
  if (started) {
    await stopScannerSession(target);
  }

  if (!cancelled) {
    setScannerState(mapCameraError(error));
  }
}

async function startScannerSession({
  handleDetected,
  isCancelled,
  onStart,
  setScannerState,
  target,
}: {
  handleDetected: (result: QuaggaJSResultObject) => void;
  isCancelled: () => boolean;
  onStart: () => void;
  setScannerState: (state: BarcodeScannerState) => void;
  target: HTMLDivElement;
}) {
  setScannerState(buildScannerState("requesting-permission"));
  clearScannerTarget(target);
  await Quagga.init(buildQuaggaConfig(target));
  onStart();

  if (isCancelled()) {
    await stopScannerSession(target);
    return;
  }

  Quagga.onDetected(handleDetected);
  Quagga.start();
  setScannerState(buildScannerState("ready"));
}

function cleanupScannerSession({
  handleDetected,
  refs,
  started,
  target,
}: {
  handleDetected: (result: QuaggaJSResultObject) => void;
  refs: DetectionRefs;
  started: boolean;
  target: HTMLDivElement;
}) {
  refs.lastDetectedAtRef.current = 0;
  refs.recentDetectionsRef.current = [];
  Quagga.offDetected(handleDetected);

  if (started) {
    // fire-and-forget: React effect cleanup cannot await scanner shutdown.
    void stopScannerSession(target);
    return;
  }

  clearScannerTarget(target);
}

export function useBarcode({
  active,
  onDetected,
  targetRef,
}: UseBarcodeOptions): BarcodeScannerState {
  const [scannerState, setScannerState] = useState<BarcodeScannerState>(
    buildScannerState("idle"),
  );
  const lastDetectedAtRef = useRef(0);
  const recentDetectionsRef = useRef<RecentDetection[]>([]);
  const onDetectedEvent = useEffectEvent(onDetected);
  const passiveScannerState = getPassiveScannerState(active);

  useEffect(() => {
    if (passiveScannerState) {
      return;
    }

    const targetElement = targetRef.current;

    if (!(targetElement instanceof HTMLDivElement)) {
      return;
    }

    const target = targetElement;

    const refs: DetectionRefs = {
      lastDetectedAtRef,
      recentDetectionsRef,
    };
    let cancelled = false;
    let started = false;
    const handleDetected = createDetectedHandler(refs, onDetectedEvent);

    async function connectScanner() {
      try {
        await startScannerSession({
          handleDetected,
          isCancelled: () => cancelled,
          onStart: () => {
            started = true;
          },
          setScannerState,
          target,
        });
      } catch (error) {
        await handleScannerStartError({
          cancelled,
          error,
          setScannerState,
          started,
          target,
        });
      }
    }

    void connectScanner();

    return () => {
      cancelled = true;
      cleanupScannerSession({ handleDetected, refs, started, target });
    };
  }, [passiveScannerState, targetRef]);

  return passiveScannerState ?? scannerState;
}
