"use client";
// Sidebar footer account control. Signed out: a popover that signs you in
// or up with a 6-digit email code (no page, no password). Signed in: plan,
// credits left, upgrade and sign out.
import { Popover } from "@base-ui/react/popover";
import {
  ArrowLeftIcon,
  ChevronsUpDownIcon,
  CoinsIcon,
  LogOutIcon,
  MailIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { reloadFitProfile } from "@/features/fit/client";
import { marketChanged } from "@/features/get-hired/lib/use-market";
import { SIGNED_IN_KEY } from "@/lib/api/stubs/resources/market";
import {
  sendCode,
  signInWithCode,
  signOut,
  useSession,
} from "@/lib/auth/client";
import {
  refreshCredits,
  setMonthlyCap,
  useCredits,
} from "@/lib/auth/use-credits";

/** `compact`: just the avatar, for the collapsed sidebar rail. */
export function AccountMenu({ compact = false }: { compact?: boolean } = {}) {
  const { data: session, isPending } = useSession();
  const credits = useCredits(Boolean(session));
  // Get hired uses real data once signed in, sample data before.
  useEffect(() => {
    if (isPending) return;
    try {
      const was = window.localStorage.getItem(SIGNED_IN_KEY) === "1";
      if (session) window.localStorage.setItem(SIGNED_IN_KEY, "1");
      else window.localStorage.removeItem(SIGNED_IN_KEY);
      if (was !== Boolean(session)) {
        marketChanged();
        reloadFitProfile();
      }
    } catch {
      // Storage blocked: Get hired keeps showing sample data.
    }
  }, [session, isPending]);
  const [open, setOpen] = useState(false);
  // A guest (tried Openapp before signing in) sees the sign-in form; their
  // work moves to the account when they sign in.
  const guest = Boolean(
    (session?.user as { isAnonymous?: boolean | null } | undefined)
      ?.isAnonymous,
  );
  const email = session && !guest ? session.user.email : "";
  const label = guest ? "Guest" : session ? email : "Sign in";

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={
          compact
            ? "focus-ring flex size-11 items-center justify-center rounded-xl motion-colors hover:bg-sidebar-accent"
            : "flex h-11 w-full items-center gap-2 rounded-2xl pr-2.5 pl-2 text-left motion-colors hover:bg-sidebar-accent"
        }
        aria-label={session ? `Account: ${label}` : "Sign in or sign up"}
        title={
          compact
            ? session
              ? label
              : "Sign in · 1,000 free credits"
            : undefined
        }
      >
        <Avatar className="size-6">
          <AvatarFallback className="text-xs">
            {session ? label.slice(0, 1).toUpperCase() : "?"}
          </AvatarFallback>
        </Avatar>
        <span className={compact ? "sr-only" : "min-w-0 flex-1"}>
          <span className="block truncate text-sm">
            {isPending ? "…" : label}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {session
              ? credits
                ? `${credits.nearLimit ? "Running low · " : `${credits.planName} · `}${credits.balance.toLocaleString("en-GB")} credits`
                : "Loading credits"
              : "Get 1,000 free credits"}
          </span>
        </span>
        {compact ? null : (
          <ChevronsUpDownIcon
            className="size-4 text-muted-foreground"
            aria-hidden
          />
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="isolate z-50 outline-none"
          side={compact ? "right" : "top"}
          align={compact ? "end" : "start"}
          sideOffset={8}
        >
          <Popover.Popup className="w-80 origin-(--transform-origin) rounded-2xl bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            {session && !guest ? (
              <SignedIn
                email={email}
                credits={credits}
                onClose={() => setOpen(false)}
              />
            ) : (
              <SignInForm onDone={() => setOpen(false)} />
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function SignInForm({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Enter a full email address.");
      return;
    }
    setBusy(true);
    setError(null);
    const err = await sendCode(clean);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setEmail(clean);
    setCode("");
    setStep("code");
    setResendIn(30);
  }

  async function verify(value: string) {
    setBusy(true);
    setError(null);
    const err = await signInWithCode(email, value);
    setBusy(false);
    if (err) {
      setError(err);
      setCode("");
      return;
    }
    refreshCredits();
    onDone();
  }

  function onCode(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6 && !busy) void verify(digits);
  }

  if (step === "code") {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 6) void verify(code);
        }}
      >
        <button
          type="button"
          onClick={() => setStep("email")}
          className="flex h-11 items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden /> Change email
        </button>
        <div className="flex flex-col gap-1">
          <p className="font-medium">Check your email</p>
          <p className="text-sm text-muted-foreground">
            We sent a 6-digit code to{" "}
            <span className="text-foreground">{email}</span>.
          </p>
        </div>
        <Input
          autoFocus
          value={code}
          onChange={(e) => onCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="6-digit code"
          aria-invalid={error ? true : undefined}
          placeholder="000000"
          className="h-12 text-center font-mono text-xl tracking-widest"
        />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          className="h-11"
          disabled={busy || code.length < 6}
        >
          {busy ? "Checking…" : "Continue"}
        </Button>
        <button
          type="button"
          disabled={resendIn > 0 || busy}
          onClick={() => void send()}
          className="h-11 text-sm text-muted-foreground hover:text-foreground disabled:opacity-60"
        >
          {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
        </button>
      </form>
    );
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={send}>
      <div className="flex flex-col gap-1">
        <p className="font-medium">Sign in or sign up</p>
        <p className="text-sm text-muted-foreground">
          No password. We email you a code. New here? You start with 1,000 free
          credits.
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="signin-email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="signin-email"
          autoFocus
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-invalid={error ? true : undefined}
          className="h-11"
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-11" disabled={busy}>
        <MailIcon className="size-4" aria-hidden />
        {busy ? "Sending…" : "Email me a code"}
      </Button>
    </form>
  );
}

function SignedIn({
  email,
  credits,
  onClose,
}: {
  email: string;
  credits: ReturnType<typeof useCredits>;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{email}</p>
        <p className="text-sm text-muted-foreground">
          {credits ? `${credits.planName} plan` : "…"}
        </p>
      </div>
      <div className="flex items-center gap-3 rounded-xl border p-3">
        <CoinsIcon className="size-5 text-muted-foreground" aria-hidden />
        <div className="flex-1">
          <p className="text-lg font-semibold">
            {credits ? credits.balance.toLocaleString("en-GB") : "…"}
          </p>
          <p className="text-xs text-muted-foreground">credits left</p>
        </div>
        <Button
          variant="outline"
          className="h-11"
          nativeButton={false}
          render={<Link href="/pricing#top-up" onClick={onClose} />}
        >
          Top up
        </Button>
      </div>
      {credits?.nearLimit ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl bg-muted p-3 text-sm"
        >
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {credits.monthlyCap
            ? `Your agents used ${credits.usedThisMonth} of your ${credits.monthlyCap}-credit cap this month. They pause at the cap.`
            : "You've used 80% of your credits. Top up or upgrade so your agents don't pause."}
        </p>
      ) : null}
      {credits ? <CapRow credits={credits} /> : null}
      {credits?.plan !== "pro" ? (
        <Button
          className="h-11"
          nativeButton={false}
          render={<Link href="/pricing" onClick={onClose} />}
        >
          <SparklesIcon className="size-4" aria-hidden />
          {credits?.plan === "grow" ? "Move to Pro" : "Upgrade"}
        </Button>
      ) : null}
      <Button
        variant="ghost"
        className="h-11 justify-start"
        onClick={async () => {
          await signOut();
          refreshCredits();
          onClose();
        }}
      >
        <LogOutIcon className="size-4" aria-hidden />
        Sign out
      </Button>
    </div>
  );
}

function CapRow({
  credits,
}: {
  credits: NonNullable<ReturnType<typeof useCredits>>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(credits.monthlyCap ?? ""));
  const [error, setError] = useState<string | null>(null);
  async function save(cap: number | null) {
    const err = await setMonthlyCap(cap);
    setError(err);
    if (!err) setEditing(false);
  }
  if (!editing)
    return (
      <div className="flex min-h-11 items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          Monthly cap:{" "}
          <span className="text-foreground">
            {credits.monthlyCap
              ? `${credits.monthlyCap.toLocaleString("en-GB")} credits`
              : "none"}
          </span>
          {" · "}
          {credits.usedThisMonth.toLocaleString("en-GB")} used
        </span>
        <button
          type="button"
          className="h-11 px-2 text-sm underline"
          onClick={() => setEditing(true)}
        >
          {credits.monthlyCap ? "Change" : "Set"}
        </button>
      </div>
    );
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(value);
        void save(value.trim() === "" ? null : n);
      }}
    >
      <label htmlFor="cap" className="text-sm font-medium">
        Most credits agents may use a month
      </label>
      <div className="flex gap-2">
        <Input
          id="cap"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
          placeholder="No cap"
          className="h-11"
        />
        <Button type="submit" className="h-11">
          Save
        </Button>
      </div>
      {credits.monthlyCap ? (
        <button
          type="button"
          className="h-11 self-start text-sm text-muted-foreground underline"
          onClick={() => void save(null)}
        >
          Remove cap
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}
