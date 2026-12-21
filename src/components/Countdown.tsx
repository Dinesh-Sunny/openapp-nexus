"use client";

// Live deadline countdown (pattern from the Fireworks Buildathon page):
// a clock, the deadline in words with its time zone, and a ticking
// "17d 04h 12m 08s" in a mono face. Used wherever something has a deadline.
import { ClockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** End of the given day in the viewer's time zone (Goal dueOn is a date). */
export function endOfDay(date: string): Date {
  return new Date(`${date}T23:59:59`);
}

export function useCountdown(target: Date | null) {
  const [now, setNow] = useState<number | null>(null);
  const at = target?.getTime() ?? null;
  useEffect(() => {
    if (at === null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [at]);
  if (!target || now === null) return null;
  const ms = target.getTime() - now;
  const past = ms <= 0;
  const left = Math.max(0, ms);
  const s = Math.floor(left / 1000);
  return {
    past,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    /** Under a day left: worth a stronger colour. */
    urgent: !past && left < 86400000,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Ticking time left, e.g. "17d 04h 12m 08s". Empty until mounted (no hydration mismatch). */
export function Countdown({
  target,
  className,
}: {
  target: Date | null;
  className?: string;
}) {
  const t = useCountdown(target);
  if (!t)
    return <span className={cn("font-mono tabular-nums", className)}>--</span>;
  if (t.past)
    return (
      <span className={cn("font-mono tabular-nums", className)}>Closed</span>
    );
  const label = `${t.days} days ${t.hours} hours ${t.minutes} minutes left`;
  return (
    <span
      role="timer"
      aria-label={label}
      className={cn(
        "font-mono tabular-nums",
        t.urgent ? "text-highlight" : undefined,
        className,
      )}
    >
      <span aria-hidden>
        {t.days > 0 ? `${t.days}d ` : ""}
        {pad(t.hours)}h {pad(t.minutes)}m {pad(t.seconds)}s
      </span>
    </span>
  );
}

function zone(date: Date) {
  return (
    new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName")?.value ?? ""
  );
}

/** Full-width deadline strip: what is due, when, and the live countdown. */
export function DeadlineBanner({
  target,
  title,
  suffix = "left",
}: {
  target: Date;
  title: string;
  suffix?: string;
}) {
  const t = useCountdown(target);
  const when = target.toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border px-5 py-4",
        t?.urgent
          ? "border-highlight bg-highlight/10"
          : "border-border bg-card",
      )}
    >
      <ClockIcon className="size-6 shrink-0" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">
          {when} {zone(target)}
        </span>
      </div>
      <div className="ml-auto flex items-baseline gap-3">
        <Countdown target={target} className="text-2xl @3xl:text-3xl" />
        {t && !t.past ? (
          <span className="text-sm text-muted-foreground">{suffix}</span>
        ) : null}
      </div>
    </div>
  );
}
