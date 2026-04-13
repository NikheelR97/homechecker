"use client";

import { LaptopMinimal, MoonStar, SunMedium } from "lucide-react";

import { useTheme, type ThemePreference } from "@/hooks/useTheme";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const themeOptions: Array<{
  description: string;
  icon: typeof SunMedium;
  label: string;
  value: ThemePreference;
}> = [
  {
    description: "Follow the operating system and update live when it changes.",
    icon: LaptopMinimal,
    label: "System",
    value: "system",
  },
  {
    description: "Use the light theme for a bright, quiet workspace.",
    icon: SunMedium,
    label: "Light",
    value: "light",
  },
  {
    description: "Use the dark theme for a low-glare evening view.",
    icon: MoonStar,
    label: "Dark",
    value: "dark",
  },
];

export function ThemeSettingsPanel() {
  const { resolvedTheme, setTheme, theme } = useTheme();

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.01em] text-text-primary">
            Theme preference
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Preferences persist in local storage and system mode stays synced with OS changes.
          </p>
        </div>
        <Badge variant={resolvedTheme === "dark" ? "warning" : "success"}>
          Resolved: {resolvedTheme}
        </Badge>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {themeOptions.map(({ description, icon: Icon, label, value }) => (
          <div
            key={value}
            className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-recessed p-4"
          >
            <Icon className="h-5 w-5 text-accent" />
            <h3 className="mt-3 text-lg font-semibold text-text-primary">{label}</h3>
            <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
            <Button
              className="mt-4 w-full"
              variant={theme === value ? "primary" : "secondary"}
              onClick={() => setTheme(value)}
            >
              {theme === value ? "Selected" : "Use"} {label}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
