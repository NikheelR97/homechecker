"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RefreshCw, WifiOff } from "lucide-react";

import { usePendingEnrichmentSync } from "@/hooks/usePendingEnrichmentSync";

function BannerBody({
  children,
  icon,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <div className="px-4 pt-4 sm:px-6">
      <div className="flex h-8 items-center gap-2 overflow-hidden rounded-[var(--radius-pill)] border border-border-subtle bg-bg-surface px-3 text-[13px] text-text-secondary shadow-[var(--shadow-card)]">
        {icon}
        <span>{children}</span>
      </div>
    </div>
  );
}

function buildSyncLabel(pendingCount: number) {
  return pendingCount === 1
    ? "Back online - updating 1 pending item."
    : `Back online - updating ${pendingCount} pending items.`;
}

export function AppStatusBanner() {
  const { isOnline, isSyncing, pendingCount } = usePendingEnrichmentSync();
  const showSyncBanner = isOnline && isSyncing && pendingCount > 0;

  return (
    <AnimatePresence initial={false}>
      {!isOnline ? (
        <motion.div
          key="offline"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <BannerBody
            icon={<WifiOff aria-hidden="true" className="h-3.5 w-3.5 text-warning" />}
          >
            Offline - changes will sync automatically.
          </BannerBody>
        </motion.div>
      ) : null}
      {showSyncBanner ? (
        <motion.div
          key="syncing"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <BannerBody
            icon={
              <RefreshCw
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin text-accent"
              />
            }
          >
            {buildSyncLabel(pendingCount)}
          </BannerBody>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
