"use client";

import { useRef } from "react";
import { CameraOff, LoaderCircle, PauseCircle, ShieldAlert } from "lucide-react";

import { useBarcode } from "@/hooks/useBarcode";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ScannerOverlay } from "@/components/scanner/ScannerOverlay";

type ScannerViewProps = {
  active: boolean;
  isDetected: boolean;
  onDetected: (code: string) => void;
  onManualEntry: () => void;
};

function getScannerStatusLabel(active: boolean, status: ReturnType<typeof useBarcode>["status"]) {
  if (!active) {
    return "Paused";
  }

  if (status === "ready") {
    return "Live camera";
  }

  if (status === "requesting-permission") {
    return "Connecting";
  }

  return "Manual fallback";
}

function getScannerNotice(
  active: boolean,
  status: ReturnType<typeof useBarcode>["status"],
  message: string | null,
) {
  if (!active) {
    return {
      body: "The scanner will resume as soon as you dismiss the review sheet.",
      icon: PauseCircle,
      title: "Scanner paused while you review",
    };
  }

  if (status === "requesting-permission") {
    return {
      body: "We're requesting camera access and warming up the barcode scanner.",
      icon: LoaderCircle,
      title: "Starting camera",
    };
  }

  if (status === "permission-denied") {
    return {
      body: message ?? "Camera access was denied. You can still add items manually.",
      icon: ShieldAlert,
      title: "Camera permission is off",
    };
  }

  return {
    body: message ?? "The camera is unavailable. You can still add items manually.",
    icon: CameraOff,
    title: "Camera unavailable",
  };
}

function ScannerNotice({
  active,
  message,
  onManualEntry,
  status,
}: {
  active: boolean;
  message: string | null;
  onManualEntry: () => void;
  status: ReturnType<typeof useBarcode>["status"];
}) {
  const { body, icon: Icon, title } = getScannerNotice(active, status, message);

  return (
    <div className="absolute inset-x-6 bottom-6 rounded-[24px] border border-white/12 bg-slate-950/78 p-5 text-white shadow-2xl backdrop-blur">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-white" />
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-200">{body}</p>
        </div>
      </div>
      <Button className="mt-4 w-full" variant="secondary" onClick={onManualEntry}>
        Manual entry
      </Button>
    </div>
  );
}

function ScannerInstructions() {
  return (
    <div className="absolute inset-x-6 bottom-6 rounded-[24px] border border-white/12 bg-slate-950/62 p-5 text-white backdrop-blur">
      <h2 className="text-lg font-semibold">Align the barcode inside the frame</h2>
      <p className="mt-2 text-sm leading-6 text-slate-200">
        Keep the code flat, steady, and inside the brackets. We&apos;ll open a
        review sheet as soon as it&apos;s decoded.
      </p>
    </div>
  );
}

export function ScannerView({
  active,
  isDetected,
  onDetected,
  onManualEntry,
}: ScannerViewProps) {
  const targetRef = useRef<HTMLDivElement>(null);
  const scannerState = useBarcode({ active, onDetected, targetRef });
  const showNotice = !active || scannerState.status !== "ready";

  return (
    <div className="relative min-h-[68vh] overflow-hidden rounded-[28px] border border-border-subtle bg-slate-950 shadow-[var(--shadow-card)]">
      <div
        ref={targetRef}
        className="absolute inset-0 [&_canvas]:hidden [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.18),transparent_42%),linear-gradient(180deg,rgba(15,23,42,0.15),rgba(15,23,42,0.82))]" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
        <Badge className="bg-white/12 text-white" size="sm">
          {getScannerStatusLabel(active, scannerState.status)}
        </Badge>
        <Button variant="secondary" size="sm" onClick={onManualEntry}>
          Manual entry
        </Button>
      </div>
      <ScannerOverlay isDetected={active && isDetected} />
      {showNotice ? (
        <ScannerNotice
          active={active}
          message={scannerState.message}
          onManualEntry={onManualEntry}
          status={scannerState.status}
        />
      ) : (
        <ScannerInstructions />
      )}
    </div>
  );
}
