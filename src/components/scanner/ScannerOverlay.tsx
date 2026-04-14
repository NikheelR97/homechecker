"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

const cornerPlacements = [
  "left-[12%] top-[16%] border-l border-t",
  "right-[12%] top-[16%] border-r border-t",
  "bottom-[16%] left-[12%] border-b border-l",
  "bottom-[16%] right-[12%] border-b border-r",
] as const;

function ScannerCorner({
  className,
  isDetected,
}: {
  className: string;
  isDetected: boolean;
}) {
  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        "absolute h-12 w-12 rounded-[18px]",
        isDetected ? "border-accent" : "border-white/80",
        className,
      )}
      animate={{
        opacity: isDetected ? [0.8, 1, 0.8] : 1,
        scale: isDetected ? [1, 1.06, 1] : 1,
      }}
      transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

export function ScannerOverlay({ isDetected }: { isDetected: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {cornerPlacements.map((placement) => (
        <ScannerCorner
          key={placement}
          className={placement}
          isDetected={isDetected}
        />
      ))}
      <motion.div
        aria-hidden="true"
        className={cn(
          "absolute left-1/2 top-[22%] h-px w-[60%] -translate-x-1/2 bg-gradient-to-r",
          isDetected
            ? "from-transparent via-accent to-transparent"
            : "from-transparent via-white/90 to-transparent",
        )}
        animate={
          isDetected
            ? { opacity: [0.35, 1, 0.35], scaleX: [1, 1.04, 1] }
            : { y: ["0%", "360%", "0%"] }
        }
        transition={
          isDetected
            ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" }
            : { duration: 2, repeat: Infinity, ease: "linear" }
        }
      />
    </div>
  );
}
