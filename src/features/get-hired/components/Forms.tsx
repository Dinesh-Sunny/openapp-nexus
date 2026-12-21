"use client";

// Two forms that make the marketplace real: post a job (so people can apply)
// and your hire profile (so people can find and hire you). Both need sign-in.
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";
import { client } from "@/lib/api/client";
import type { Problem } from "@/lib/api/index.ts";
import { marketChanged } from "../lib/use-market.ts";

const CATEGORIES = [
  "Writing",
  "Design",
  "Development",
  "Marketing",
  "Video",
  "Photography",
  "Data",
  "Other",
];

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

export function PostJob() {
  const router = useRouter();
  const [f, setF] = useState({
    title: "",
    brief: "",
    businessName: "",
    location: "",
    category: "Writing",
    price: "",
    format: "online" as "online" | "in_person" | "hybrid",
    due: "",
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) =>
    setF((x) => ({ ...x, [k]: v }));
  const pounds = Number(f.price);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !f.title.trim() ||
      !f.brief.trim() ||
      !f.businessName.trim() ||
      !(pounds > 0)
    ) {
      setError("Add a title, what to do, your business name and a price.");
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: problem } = await client.POST("/jobs", {
      params: { header: { "Idempotency-Key": crypto.randomUUID() } },
      body: {
        title: f.title.trim(),
        brief: f.brief.trim(),
        businessName: f.businessName.trim(),
        ...(f.location.trim() ? { location: f.location.trim() } : {}),
        category: f.category,
        skills,
        price: { amount: Math.round(pounds * 100), currency: "GBP" },
        format: f.format,
        ...(f.due ? { dueAt: new Date(f.due).toISOString() } : {}),
      },
    });
    setBusy(false);
    if (problem || !data) {
      setError(
        (problem as Problem | undefined)?.status === 401
          ? "Sign in first (bottom left) to post a job."
          : ((problem as Problem | undefined)?.detail ??
              "We could not post it."),
      );
      return;
    }
    marketChanged();
    router.push(`/get-hired/jobs/${data.id}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Post a job"
        description="Describe the work and the price. People apply with a note; you pick who to hire. You pay only after you approve the work."
      />
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field id="pj-title" label="Job title">
          <Input
            id="pj-title"
            className="h-11"
            value={f.title}
            maxLength={120}
            onChange={(e) => set("title")(e.target.value)}
            placeholder="e.g. Write 5 LinkedIn posts for my bakery"
          />
        </Field>
        <Field
          id="pj-brief"
          label="What to do"
          hint="What you need, what they deliver, anything they should know."
        >
          <Textarea
            id="pj-brief"
            className="min-h-32"
            value={f.brief}
            maxLength={2000}
            onChange={(e) => set("brief")(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <Field id="pj-biz" label="Business name">
            <Input
              id="pj-biz"
              className="h-11"
              value={f.businessName}
              maxLength={80}
              onChange={(e) => set("businessName")(e.target.value)}
            />
          </Field>
          <Field id="pj-loc" label="Location (optional)">
            <Input
              id="pj-loc"
              className="h-11"
              value={f.location}
              maxLength={80}
              onChange={(e) => set("location")(e.target.value)}
              placeholder="e.g. Leeds"
            />
          </Field>
          <Field id="pj-cat" label="Category">
            <NativeSelect
              id="pj-cat"
              className="w-full"
              value={f.category}
              onChange={(e) => set("category")(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {c}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field id="pj-format" label="Where">
            <NativeSelect
              id="pj-format"
              className="w-full"
              value={f.format}
              onChange={(e) => set("format")(e.target.value)}
            >
              <NativeSelectOption value="online">Remote</NativeSelectOption>
              <NativeSelectOption value="in_person">
                In person
              </NativeSelectOption>
              <NativeSelectOption value="hybrid">Hybrid</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field
            id="pj-price"
            label="Price (£)"
            hint={
              pounds > 0
                ? `You pay £${(pounds * 1.1).toFixed(2)} incl. our 10% fee; they get £${pounds.toFixed(2)}.`
                : undefined
            }
          >
            <Input
              id="pj-price"
              className="h-11"
              inputMode="decimal"
              value={f.price}
              onChange={(e) => set("price")(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field id="pj-due" label="Due (optional)">
            <Input
              id="pj-due"
              type="date"
              className="h-11"
              value={f.due}
              onChange={(e) => set("due")(e.target.value)}
            />
          </Field>
        </div>
        <TagInput
          label="Skills"
          hint="Press Enter after each skill."
          value={skills}
          onChange={setSkills}
          max={10}
        />
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" className="h-12 self-start px-6" disabled={busy}>
          {busy ? "Posting…" : "Post job"}
        </Button>
      </form>
    </div>
  );
}

export function MyHireProfile() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [exists, setExists] = useState(false);
  const [f, setF] = useState({
    name: "",
    headline: "",
    location: "",
    bio: "",
    rate: "",
    rateUnit: "hour" as "hour" | "day" | "project",
    available: true,
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void client.GET("/talent/me").then(({ data }) => {
      if (data) {
        setExists(true);
        setF({
          name: data.name,
          headline: data.headline,
          location: data.location ?? "",
          bio: data.bio ?? "",
          rate: data.rate ? String(data.rate.amount / 100) : "",
          rateUnit: data.rateUnit ?? "hour",
          available: data.available,
        });
        setSkills(data.skills);
      }
      setLoaded(true);
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.headline.trim()) {
      setMsg({ ok: false, text: "Add your name and a one-line headline." });
      return;
    }
    setBusy(true);
    const pounds = Number(f.rate);
    const { data, error } = await client.PUT("/talent/me", {
      body: {
        name: f.name.trim(),
        headline: f.headline.trim(),
        ...(f.location.trim() ? { location: f.location.trim() } : {}),
        ...(f.bio.trim() ? { bio: f.bio.trim() } : {}),
        skills,
        ...(pounds > 0
          ? {
              rate: { amount: Math.round(pounds * 100), currency: "GBP" },
              rateUnit: f.rateUnit,
            }
          : {}),
        available: f.available,
      },
    });
    setBusy(false);
    if (error || !data) {
      setMsg({
        ok: false,
        text:
          (error as Problem | undefined)?.status === 401
            ? "Sign in first (bottom left) to publish your profile."
            : ((error as Problem | undefined)?.detail ??
              "We could not save it."),
      });
      return;
    }
    setExists(true);
    setMsg({ ok: true, text: "Saved. People can now find and hire you." });
    marketChanged();
    router.refresh();
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Your hire profile"
        description="What people see in Hire people. Real details only; you can switch to Busy any time."
      />
      {!loaded ? null : (
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
            <Field id="hp-name" label="Name">
              <Input
                id="hp-name"
                className="h-11"
                value={f.name}
                maxLength={80}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </Field>
            <Field id="hp-loc" label="Location (optional)">
              <Input
                id="hp-loc"
                className="h-11"
                value={f.location}
                maxLength={80}
                onChange={(e) => setF({ ...f, location: e.target.value })}
              />
            </Field>
          </div>
          <Field
            id="hp-head"
            label="Headline"
            hint="One line: what you do and for whom."
          >
            <Input
              id="hp-head"
              className="h-11"
              value={f.headline}
              maxLength={120}
              onChange={(e) => setF({ ...f, headline: e.target.value })}
              placeholder="e.g. Shopify developer, fixes and speed"
            />
          </Field>
          <Field id="hp-bio" label="About (optional)">
            <Textarea
              id="hp-bio"
              className="min-h-28"
              value={f.bio}
              maxLength={1000}
              onChange={(e) => setF({ ...f, bio: e.target.value })}
            />
          </Field>
          <TagInput
            label="Skills"
            hint="Press Enter after each skill."
            value={skills}
            onChange={setSkills}
            max={12}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field id="hp-rate" label="Rate (£, optional)">
              <Input
                id="hp-rate"
                className="h-11"
                inputMode="decimal"
                value={f.rate}
                onChange={(e) => setF({ ...f, rate: e.target.value })}
              />
            </Field>
            <Field id="hp-unit" label="Per">
              <NativeSelect
                id="hp-unit"
                className="w-full"
                value={f.rateUnit}
                onChange={(e) =>
                  setF({
                    ...f,
                    rateUnit: e.target.value as "hour" | "day" | "project",
                  })
                }
              >
                <NativeSelectOption value="hour">Hour</NativeSelectOption>
                <NativeSelectOption value="day">Day</NativeSelectOption>
                <NativeSelectOption value="project">Project</NativeSelectOption>
              </NativeSelect>
            </Field>
          </div>
          <label
            className="flex min-h-11 items-center gap-3 text-sm"
            htmlFor="hp-avail"
          >
            <input
              id="hp-avail"
              type="checkbox"
              className="size-5 accent-primary"
              checked={f.available}
              onChange={(e) => setF({ ...f, available: e.target.checked })}
            />
            Available for new work
          </label>
          {msg ? (
            <Alert variant={msg.ok ? "default" : "destructive"}>
              <AlertDescription>{msg.text}</AlertDescription>
            </Alert>
          ) : null}
          <Button
            type="submit"
            className="h-12 self-start px-6"
            disabled={busy}
          >
            {busy ? "Saving…" : exists ? "Save profile" : "Publish profile"}
          </Button>
        </form>
      )}
    </div>
  );
}
