"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package2, ScanLine, Settings2 } from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Scanner", icon: ScanLine },
  { href: "/inventory", label: "Inventory", icon: Package2 },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === href;
  }

  return pathname.startsWith(href);
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      role="navigation"
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:px-6"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2 rounded-[calc(var(--radius-pill)+8px)] border border-border-subtle bg-[color-mix(in_srgb,var(--bg-surface)_92%,transparent)] p-2 shadow-[var(--shadow-card)] backdrop-blur">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = isActivePath(pathname, href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-pill)] px-3 py-3 text-sm font-medium transition-colors",
                active
                  ? "bg-accent text-white"
                  : "text-text-secondary hover:bg-bg-recessed hover:text-text-primary",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
