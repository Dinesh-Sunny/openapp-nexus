"use client";

// Use Openapp in your AI tools: pick the tool, create a key (shown once),
// paste the ready-made setup, then test it. One column, four numbered steps.
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  KeyRoundIcon,
  LoaderIcon,
  PlugZapIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { SignInForm } from "@/components/shell/AccountMenu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { useSession } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import {
  CLIENTS,
  type ClientId,
  KEY_PLACEHOLDER,
  KIND_LABEL,
  MCP_TOOLS,
  type ToolKind,
  TRY_PROMPTS,
} from "../lib/catalog.ts";

type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  spaceName?: string;
  lastUsedAt?: string;
  createdAt: string;
};

type Test =
  | { phase: "idle" }
  | { phase: "running" }
  | { phase: "ok"; email: string; tools: number }
  | { phase: "error"; message: string };

function ago(iso?: string): string {
  if (!iso) return "Not used yet";
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "Used just now";
  if (s < 3600) return `Used ${Math.round(s / 60)} min ago`;
  if (s < 86_400) return `Used ${Math.round(s / 3600)} h ago`;
  return `Used ${Math.round(s / 86_400)} days ago`;
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 2000);
    } catch {
      setCopied(null);
    }
  };
  return { copied, copy };
}

function CopyButton({
  id,
  text,
  label = "Copy",
  state,
}: {
  id: string;
  text: string;
  label?: string;
  state: ReturnType<typeof useCopy>;
}) {
  const done = state.copied === id;
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => state.copy(id, text)}
      aria-live="polite"
    >
      {done ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
      {done ? "Copied" : label}
    </Button>
  );
}

function Step({
  n,
  title,
  hint,
  done = false,
  locked = false,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  done?: boolean;
  /** Not ready yet (e.g. signed out): shown, but quieter. */
  locked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`step-${n}`}
      className={cn(
        "motion-ui flex flex-col gap-4 rounded-2xl border p-5",
        done && "border-primary/40",
        locked && "opacity-60",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "motion-ui flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            done
              ? "bg-primary text-primary-foreground"
              : "border border-border text-muted-foreground",
          )}
        >
          {done ? <CheckIcon className="size-4" aria-label="Done" /> : n}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={`step-${n}`} className="font-semibold">
            {title}
          </h2>
          {hint ? (
            <p className="text-sm text-muted-foreground">{hint}</p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

async function testConnection(url: string, key: string): Promise<Test> {
  const post = (body: unknown) =>
    fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify(body),
    });
  try {
    const init = await post({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "openapp-setup-check", version: "1.0.0" },
      },
    });
    if (init.status === 401)
      return { phase: "error", message: "The key was not accepted." };
    if (!init.ok)
      return { phase: "error", message: `Openapp answered ${init.status}.` };
    const list = await (
      await post({ jsonrpc: "2.0", id: 2, method: "tools/list" })
    ).json();
    const who = await (
      await post({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "openapp_whoami", arguments: {} },
      })
    ).json();
    const text = who?.result?.content?.[0]?.text;
    const me = text ? JSON.parse(text) : {};
    return {
      phase: "ok",
      email: me.email ?? "your account",
      tools: list?.result?.tools?.length ?? 0,
    };
  } catch {
    return { phase: "error", message: "Could not reach Openapp." };
  }
}

export function ConnectPage() {
  const session = useSession();
  const signedIn = Boolean(session.data?.user);
  const [clientId, setClientId] = useState<ClientId>("claude_code");
  const client = (CLIENTS.find((c) => c.id === clientId) ??
    CLIENTS[0]) as (typeof CLIENTS)[number];
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<{ id: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<Test>({ phase: "idle" });
  const [copied, setCopied] = useState(false);
  const copyState = useCopy();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/api/mcp`;
  const key = fresh?.key ?? KEY_PLACEHOLDER;

  const load = useCallback(async () => {
    const res = await fetch("/api/api-keys");
    if (res.ok) setKeys(((await res.json()) as { items: ApiKey[] }).items);
  }, []);
  useEffect(() => {
    if (signedIn) void load();
  }, [signedIn, load]);
  // "Last used" proves a tool connected: refresh while a key hasn't been used.
  useEffect(() => {
    if (!signedIn || !keys?.some((k) => !k.lastUsedAt)) return;
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [signedIn, keys, load]);

  const create = async () => {
    setBusy(true);
    setError(null);
    setTest({ phase: "idle" });
    const res = await fetch("/api/api-keys", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": crypto.randomUUID(),
      },
      body: JSON.stringify({ name: name.trim() || client.keyName }),
    });
    setBusy(false);
    if (!res.ok) {
      const p = (await res.json().catch(() => ({}))) as { detail?: string };
      setError(p.detail ?? "Could not create the key. Try again.");
      return;
    }
    const made = (await res.json()) as ApiKey & { key: string };
    setFresh({ id: made.id, key: made.key });
    setName("");
    void load();
  };

  const revoke = async (id: string) => {
    await fetch(`/api/api-keys/${id}`, { method: "DELETE" });
    if (fresh?.id === id) setFresh(null);
    void load();
  };

  const groups = useMemo(() => {
    const order: ToolKind[] = ["read", "free_write", "credits", "people"];
    return order.map((kind) => ({
      kind,
      tools: MCP_TOOLS.filter((t) => t.kind === kind),
    }));
  }, []);

  const snippet = client.snippet(url, key);
  const doneCount =
    1 +
    Number(Boolean(fresh)) +
    Number(copied && Boolean(fresh)) +
    Number(test.phase === "ok");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <PageHeader
        title="Use Openapp in your AI tools"
        description="Connect Claude, Codex, Cursor and others. They can find what you qualify for, start Goals and run your agents, right from your chat."
      />

      <div className="flex flex-col gap-2" aria-live="polite">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            {doneCount === 4
              ? "All set - your tool can use Openapp"
              : "Set up in about 2 minutes"}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {doneCount} of 4 done
          </span>
        </div>
        <Progress value={doneCount * 25} aria-label="Setup progress" />
      </div>

      {!signedIn ? (
        <section className="flex flex-col gap-3 rounded-2xl border p-5">
          <h2 className="font-semibold">Sign in to connect a tool</h2>
          <p className="text-sm text-muted-foreground">
            Each AI tool gets its own key linked to your account. Sign in with
            your email to make one.
          </p>
          <SignInForm onDone={() => void session.refetch?.()} />
        </section>
      ) : null}

      <Step n={1} title="Pick your tool" done>
        <SegmentedControl<ClientId>
          aria-label="AI tool"
          value={clientId}
          onChange={(v) => {
            setClientId(v);
            setCopied(false);
          }}
          options={CLIENTS.map((c) => ({ value: c.id, label: c.name }))}
          size="sm"
          className="flex-wrap"
        />
      </Step>

      <Step
        n={2}
        title="Create a key"
        done={Boolean(fresh)}
        locked={!signedIn}
        hint="The key lets the tool act as you in this Space. We show it once and only keep a fingerprint."
      >
        {fresh ? (
          <Alert>
            <KeyRoundIcon aria-hidden />
            <AlertTitle>Your new key - copy it now</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <code className="break-all rounded-lg bg-muted px-3 py-2 font-mono text-sm text-foreground">
                {fresh.key}
              </code>
              <span>
                It is already filled into the setup below. You won't see it
                again; if you lose it, make a new one.
              </span>
              <div>
                <CopyButton
                  id="key"
                  text={fresh.key}
                  label="Copy key"
                  state={copyState}
                />
              </div>
            </AlertDescription>
          </Alert>
        ) : (
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <label htmlFor="key-name" className="sr-only">
              Key name
            </label>
            <Input
              id="key-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${client.keyName} on my laptop`}
              maxLength={60}
              disabled={!signedIn}
              className="h-11"
            />
            <Button type="submit" className="h-11" disabled={!signedIn || busy}>
              {busy ? (
                <LoaderIcon className="animate-spin" aria-hidden />
              ) : (
                <KeyRoundIcon aria-hidden />
              )}
              Create key
            </Button>
          </form>
        )}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {keys?.length ? (
          <ul
            aria-label="Your keys"
            className="flex flex-col divide-y rounded-xl border"
          >
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex items-center justify-between gap-3 px-4 py-2"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{k.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {k.prefix}... · {k.spaceName ? `${k.spaceName} · ` : ""}
                    <span className={cn(k.lastUsedAt && "text-foreground")}>
                      {ago(k.lastUsedAt)}
                    </span>
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void revoke(k.id)}
                  aria-label={`Revoke ${k.name}`}
                  className="min-h-11"
                >
                  <Trash2Icon aria-hidden />
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </Step>

      <Step
        n={3}
        title={`Add Openapp to ${client.name}`}
        hint={client.where}
        done={copied && Boolean(fresh)}
        locked={!fresh}
      >
        <CodeBlock
          code={snippet}
          language={client.language === "text" ? undefined : client.language}
          filename={client.filename}
          wrap
          onCopy={() => setCopied(true)}
        />
        {client.extra ? (
          <CodeBlock
            code={client.extra.code(key)}
            language={client.extra.language}
            filename={client.extra.filename}
            wrap
            onCopy={() => setCopied(true)}
          />
        ) : null}
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-muted-foreground">
          {client.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {client.installLink && fresh ? (
            <Button
              size="sm"
              nativeButton={false}
              render={<a href={client.installLink(url, fresh.key)} />}
            >
              <PlugZapIcon aria-hidden />
              Install in {client.name}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            nativeButton={false}
            render={<a href={client.docs} target="_blank" rel="noreferrer" />}
          >
            <ExternalLinkIcon aria-hidden />
            {client.name} docs
          </Button>
        </div>
        {!fresh ? (
          <p className="text-xs text-muted-foreground">
            Create a key in step 2 and it is filled in here for you.
          </p>
        ) : null}
      </Step>

      <Step
        n={4}
        title="Check it works"
        done={test.phase === "ok"}
        locked={!fresh}
        hint="We call your Openapp connection the same way your tool will."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={!fresh || test.phase === "running"}
            onClick={async () => {
              if (!fresh) return;
              setTest({ phase: "running" });
              setTest(await testConnection(url, fresh.key));
              void load();
            }}
          >
            <PlugZapIcon aria-hidden />
            Test connection
          </Button>
          <span role="status" className="flex items-center text-sm">
            {test.phase === "running" ? (
              <ThinkingLoader
                phases={[
                  "Connecting",
                  "Listing tools",
                  "Checking your account",
                ]}
                interval={700}
                size="sm"
                variant="plain"
              />
            ) : test.phase === "ok" ? (
              <span className="flex items-center gap-1.5 font-medium">
                <CheckIcon className="size-4" aria-hidden />
                Connected as {test.email} · {test.tools} tools ready
              </span>
            ) : test.phase === "error" ? (
              <span className="text-destructive">{test.message}</span>
            ) : !fresh ? (
              <span className="text-muted-foreground">Create a key first.</span>
            ) : null}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Then ask your tool:</p>
          <ul className="flex flex-col gap-2">
            {TRY_PROMPTS.map((p, i) => (
              <li
                key={p}
                className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm"
              >
                <span>"{p}"</span>
                <CopyButton id={`p${i}`} text={p} state={copyState} />
              </li>
            ))}
          </ul>
        </div>
      </Step>

      <section aria-labelledby="what" className="flex flex-col gap-4">
        <h2 id="what" className="font-semibold">
          What your AI tool can do
        </h2>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          Agents prepare drafts. Nothing posts, pays or accepts terms from a
          chat: approvals stay here in Openapp. Anything that uses credits or
          reaches people asks you first.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <div
              key={g.kind}
              className="flex flex-col gap-2 rounded-2xl border p-4"
            >
              <h3 className="text-sm font-medium">{KIND_LABEL[g.kind]}</h3>
              <ul className="flex flex-col gap-1.5">
                {g.tools.map((t) => (
                  <li key={t.name} className="flex flex-col">
                    <span className="text-sm">{t.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.does}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
