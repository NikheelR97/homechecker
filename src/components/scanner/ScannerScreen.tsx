"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import { CircleOff, PackagePlus, ScanSearch } from "lucide-react";

import { BarcodeApiClientError, fetchProductByBarcode } from "@/lib/api";
import { createItemInputFromScanDraft } from "@/lib/scanner";
import type { ScanSaveDraft, ScanSheetState } from "@/types";
import { useInventoryStore } from "@/stores/inventoryStore";
import { useUiStore } from "@/stores/uiStore";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ScanResultSheet } from "@/components/scanner/ScanResultSheet";
import { ScannerView } from "@/components/scanner/ScannerView";

type ScannerPhase = "scanning" | "detected" | "adding";

type ScannerController = {
  activeSheet: ReturnType<typeof useUiStore.getState>["activeSheet"];
  handleDetected: (barcode: string) => void;
  handleManualEntry: () => void;
  handleSave: (draft: ScanSaveDraft) => Promise<void>;
  resetScanner: () => void;
  saving: boolean;
  scannerActive: boolean;
  scannerPhase: ScannerPhase;
  sheetState: ScanSheetState;
};

type ScannerFlowDeps = {
  closeSheet: ReturnType<typeof useUiStore.getState>["closeSheet"];
  openSheet: ReturnType<typeof useUiStore.getState>["openSheet"];
  requestIdRef: RefObject<number>;
  setSaving: Dispatch<SetStateAction<boolean>>;
  setScannerActive: ReturnType<typeof useUiStore.getState>["setScannerActive"];
  setScannerPhase: Dispatch<SetStateAction<ScannerPhase>>;
  setSheetState: Dispatch<SetStateAction<ScanSheetState>>;
};

function buildNotFoundSheetState(barcode: string): ScanSheetState {
  return {
    barcode,
    kind: "not-found",
    message: "We couldn't match this barcode. Add the item details manually below.",
  };
}

function buildPendingSheetState(barcode: string, error: unknown): ScanSheetState {
  if (error instanceof BarcodeApiClientError && error.code === "NOT_FOUND") {
    return buildNotFoundSheetState(barcode);
  }

  return {
    barcode,
    kind: "pending",
    message:
      "We couldn't reach Barcode Lookup right now. Save the item now and enrich it later.",
  };
}

function getPhaseCopy(phase: ScannerPhase) {
  if (phase === "adding") {
    return "Saving item";
  }

  if (phase === "detected") {
    return "Review in progress";
  }

  return "Scanner ready";
}

function resetScannerState({
  closeSheet,
  requestIdRef,
  setSaving,
  setScannerActive,
  setScannerPhase,
  setSheetState,
}: Omit<ScannerFlowDeps, "openSheet">) {
  requestIdRef.current += 1;
  setSaving(false);
  setSheetState({ kind: "closed" });
  setScannerPhase("scanning");
  setScannerActive(true);
  closeSheet();
}

function openManualEntryState({
  openSheet,
  requestIdRef,
  setScannerActive,
  setScannerPhase,
  setSheetState,
}: Omit<ScannerFlowDeps, "closeSheet" | "setSaving">) {
  requestIdRef.current += 1;
  setSheetState({ kind: "manual" });
  setScannerPhase("detected");
  setScannerActive(false);
  openSheet("scan-result");
}

async function lookupBarcode({
  barcode,
  openSheet,
  requestIdRef,
  setScannerActive,
  setScannerPhase,
  setSheetState,
}: Omit<ScannerFlowDeps, "closeSheet" | "setSaving"> & {
  barcode: string;
}) {
  requestIdRef.current += 1;
  const requestId = requestIdRef.current;

  setScannerPhase("detected");
  setSheetState({ barcode, kind: "loading" });
  setScannerActive(false);
  openSheet("scan-result");

  try {
    const product = await fetchProductByBarcode(barcode);

    if (requestId !== requestIdRef.current) {
      return;
    }

    setSheetState(
      product ? { barcode, kind: "resolved", product } : buildNotFoundSheetState(barcode),
    );
  } catch (error) {
    if (requestId === requestIdRef.current) {
      setSheetState(buildPendingSheetState(barcode, error));
    }
  }
}

async function saveScannedItem({
  addItem,
  closeSheet,
  draft,
  requestIdRef,
  setSaving,
  setScannerActive,
  setScannerPhase,
  setSheetState,
}: ScannerFlowDeps & {
  addItem: ReturnType<typeof useInventoryStore.getState>["addItem"];
  draft: ScanSaveDraft;
}) {
  setSaving(true);
  setScannerPhase("adding");

  try {
    await addItem(createItemInputFromScanDraft(draft));
    resetScannerState({
      closeSheet,
      requestIdRef,
      setSaving,
      setScannerActive,
      setScannerPhase,
      setSheetState,
    });
  } catch (error) {
    setSaving(false);
    setScannerPhase("detected");
    throw error instanceof Error ? error : new Error("Unable to save the scanned item.");
  }
}

function useScannerController(): ScannerController {
  const addItem = useInventoryStore((state) => state.addItem);
  const activeSheet = useUiStore((state) => state.activeSheet);
  const closeSheet = useUiStore((state) => state.closeSheet);
  const openSheet = useUiStore((state) => state.openSheet);
  const scannerActive = useUiStore((state) => state.scannerActive);
  const setScannerActive = useUiStore((state) => state.setScannerActive);
  const [scannerPhase, setScannerPhase] = useState<ScannerPhase>("scanning");
  const [saving, setSaving] = useState(false);
  const [sheetState, setSheetState] = useState<ScanSheetState>({ kind: "closed" });
  const requestIdRef = useRef(0);
  const scannerDeps = {
    closeSheet,
    openSheet,
    requestIdRef,
    setSaving,
    setScannerActive,
    setScannerPhase,
    setSheetState,
  };

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      setScannerActive(true);
      closeSheet();
    };
  }, [closeSheet, setScannerActive]);

  return {
    activeSheet,
    handleDetected(barcode) {
      void lookupBarcode({ ...scannerDeps, barcode });
    },
    handleManualEntry() {
      openManualEntryState(scannerDeps);
    },
    handleSave(draft) {
      return saveScannedItem({ ...scannerDeps, addItem, draft });
    },
    resetScanner() {
      resetScannerState(scannerDeps);
    },
    saving,
    scannerActive,
    scannerPhase,
    sheetState,
  };
}

function ScannerSidebar({
  activeSheet,
  onManualEntry,
  scannerPhase,
}: {
  activeSheet: ScannerController["activeSheet"];
  onManualEntry: () => void;
  scannerPhase: ScannerPhase;
}) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <Badge variant={activeSheet === "scan-result" ? "warning" : "success"}>
          {getPhaseCopy(scannerPhase)}
        </Badge>
        <h2 className="mt-4 text-2xl font-semibold tracking-[-0.01em] text-text-primary">
          Calm capture, fast fallback
        </h2>
        <div className="mt-6 space-y-4">
          <div className="flex gap-3">
            <ScanSearch className="mt-1 h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm leading-6 text-text-secondary">
              The live scanner pauses automatically while you review a result so you
              only process one item at a time.
            </p>
          </div>
          <div className="flex gap-3">
            <PackagePlus className="mt-1 h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm leading-6 text-text-secondary">
              Successful matches preload the product details, suggested room, and
              category to keep adds quick.
            </p>
          </div>
          <div className="flex gap-3">
            <CircleOff className="mt-1 h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm leading-6 text-text-secondary">
              Camera unavailable or API down? Save manually now and enrich metadata
              later without losing the item.
            </p>
          </div>
        </div>
      </div>
      <Button className="mt-6 w-full" variant="secondary" onClick={onManualEntry}>
        Add item manually
      </Button>
    </Card>
  );
}

export function ScannerScreen() {
  const controller = useScannerController();

  return (
    <section className="grid gap-4 lg:grid-cols-[1.4fr_0.68fr]">
      <div className="space-y-4">
        <div className="space-y-3">
          <Badge size="sm">Scanner</Badge>
          <h1 className="text-4xl font-bold tracking-[-0.02em] text-text-primary">
            Scan household items
          </h1>
          <p className="max-w-2xl text-[15px] leading-7 text-text-secondary">
            Capture a barcode, review the result, and add the item without breaking
            flow. If the camera or lookup service is unavailable, manual entry is one
            tap away.
          </p>
        </div>
        <ScannerView
          active={controller.scannerActive}
          isDetected={
            controller.scannerPhase === "detected" ||
            controller.scannerPhase === "adding"
          }
          onDetected={controller.handleDetected}
          onManualEntry={controller.handleManualEntry}
        />
      </div>
      <ScannerSidebar
        activeSheet={controller.activeSheet}
        onManualEntry={controller.handleManualEntry}
        scannerPhase={controller.scannerPhase}
      />
      <ScanResultSheet
        open={controller.activeSheet === "scan-result"}
        saving={controller.saving}
        state={controller.sheetState}
        onClose={controller.resetScanner}
        onSave={controller.handleSave}
      />
    </section>
  );
}
