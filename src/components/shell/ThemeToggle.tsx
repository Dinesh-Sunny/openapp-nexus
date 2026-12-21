"use client";

// Light, dark or follow the device. A three-way control when there is room,
// one icon that cycles through them in the collapsed rail.
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setTheme, type ThemeChoice, useTheme } from "./theme";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof SunIcon }[] = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "Auto", Icon: MonitorIcon },
];

export function ThemeToggle({ compact }: { compact?: boolean }) {
  const theme = useTheme();
  if (compact) {
    const i = OPTIONS.findIndex((o) => o.value === theme);
    const now = OPTIONS[i] ?? OPTIONS[0];
    const next = OPTIONS[(i + 1) % OPTIONS.length] ?? OPTIONS[0];
    if (!now || !next) return null;
    return (
      <Button
        variant="ghost"
        size="icon"
        className="size-11 rounded-xl text-muted-foreground"
        aria-label={`Theme: ${now.label}. Switch to ${next.label}`}
        title={`Theme: ${now.label}`}
        onClick={() => setTheme(next.value)}
      >
        <now.Icon aria-hidden />
      </Button>
    );
  }
  return (
    // biome-ignore lint/a11y/useSemanticElements: a segmented control, not a form section
    <div
      role="group"
      aria-label="Theme"
      className="flex rounded-xl bg-sidebar-accent p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            "motion-colors focus-ring flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs",
            theme === value
              ? "bg-background font-medium text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          <span className="sr-only @[14rem]:not-sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
