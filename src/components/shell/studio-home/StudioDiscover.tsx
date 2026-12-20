"use client";

// Studio home discovery (Recraft's Inspiration / Mockups tabs): Playbooks that
// worked for real businesses, filtered by industry, and verified Creators.
// Masonry via CSS columns so cards keep their natural height.
import {
  AlertCircleIcon,
  BookOpenIcon,
  RotateCcwIcon,
  UsersIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaybookCard } from "@/features/playbooks/client";
import { CreatorCard } from "@/features/providers/client";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";

type Tab = "playbooks" | "creators";
type Playbook = Schema<"PlaybookTemplate">;
type Provider = Schema<"Provider">;
type Industry = NonNullable<Playbook["industry"]>;
type Load<T> =
  { phase: "loading" } | { phase: "error" } | { phase: "done"; items: T[] };

const INDUSTRIES = [
  { value: "", label: "All" },
  { value: "cafe", label: "Cafe" },
  { value: "restaurant", label: "Restaurant" },
  { value: "retail", label: "Retail" },
  { value: "salon", label: "Salon" },
  { value: "fitness", label: "Fitness" },
  { value: "app", label: "App" },
  { value: "creator", label: "Creator" },
  { value: "other", label: "Other" },
] as const satisfies readonly { value: Industry | ""; label: string }[];

const PAGE_SIZE = 24;
const SKELETONS = [
  "h-40",
  "h-28",
  "h-36",
  "h-32",
  "h-28",
  "h-40",
  "h-32",
  "h-36",
].map((h, i) => ({ id: `s${i}`, h }));
const MASONRY = "columns-1 gap-3 @2xl:columns-2 @5xl:columns-3 @7xl:columns-4";

function GridSkeleton() {
  return (
    <div role="status" aria-busy="true" className={cn(MASONRY, "motion-fade")}>
      <span className="sr-only">Loading</span>
      {SKELETONS.map((item) => (
        <Skeleton
          key={item.id}
          className={cn("mb-3 w-full break-inside-avoid rounded-xl", item.h)}
        />
      ))}
    </div>
  );
}

function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Alert>
      <AlertCircleIcon aria-hidden />
      <AlertTitle>Could not load {what}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        Check your connection and try again.
        <Button
          variant="secondary"
          size="sm"
          className="gap-1 rounded-full"
          onClick={onRetry}
        >
          <RotateCcwIcon aria-hidden />
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function Empty({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm font-medium">{title}</p>
    </div>
  );
}

export function StudioDiscover() {
  const [tab, setTab] = useState<Tab>("playbooks");
  const [industry, setIndustry] = useState<Industry | "">("");
  const [playbooks, setPlaybooks] = useState<Load<Playbook>>({
    phase: "loading",
  });
  const [creators, setCreators] = useState<Load<Provider>>({
    phase: "loading",
  });
  const [retry, setRetry] = useState(0);
  // Request identity includes filter and retry, so stale responses are dropped.
  const playbooksRequest = useRef("");
  const creatorsRequest = useRef("");

  useEffect(() => {
    if (tab !== "playbooks") return;
    const request = `playbooks:${retry}:${industry}`;
    playbooksRequest.current = request;
    setPlaybooks({ phase: "loading" });
    void (async () => {
      const { data, error } = await client.GET("/playbook-templates", {
        params: {
          query: { industry: industry || undefined, pageSize: PAGE_SIZE },
        },
      });
      if (playbooksRequest.current !== request) return;
      setPlaybooks(
        error || !data
          ? { phase: "error" }
          : { phase: "done", items: data.items ?? [] },
      );
    })();
  }, [tab, industry, retry]);

  useEffect(() => {
    if (tab !== "creators") return;
    const request = `creators:${retry}`;
    creatorsRequest.current = request;
    setCreators({ phase: "loading" });
    void (async () => {
      const { data, error } = await client.GET("/providers");
      if (creatorsRequest.current !== request) return;
      setCreators(
        error || !data
          ? { phase: "error" }
          : { phase: "done", items: data.items ?? [] },
      );
    })();
  }, [tab, retry]);

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as Tab)}
      className="gap-3"
    >
      <section aria-label="Discover" className="flex flex-col gap-3">
        <TabsList
          variant="line"
          activateOnFocus
          className="w-full justify-start gap-1 border-b border-border"
        >
          <TabsTrigger value="playbooks" className="gap-1.5 px-2.5 text-sm">
            <BookOpenIcon aria-hidden />
            Playbooks
          </TabsTrigger>
          <TabsTrigger value="creators" className="gap-1.5 px-2.5 text-sm">
            <UsersIcon aria-hidden />
            Creators
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="playbooks"
          className="motion-fade flex flex-col gap-4"
        >
          <fieldset className="flex flex-wrap gap-1.5">
            <legend className="sr-only">Filter by industry</legend>
            {INDUSTRIES.map((item) => {
              const active = industry === item.value;
              return (
                <Button
                  key={item.label}
                  size="sm"
                  variant="secondary"
                  aria-pressed={active}
                  onClick={() => setIndustry(item.value)}
                  className={cn(
                    "h-7 rounded-full px-3 text-ui",
                    active &&
                      "bg-foreground text-background hover:bg-foreground/90",
                  )}
                >
                  {item.label}
                </Button>
              );
            })}
          </fieldset>
          {playbooks.phase === "loading" ? <GridSkeleton /> : null}
          {playbooks.phase === "error" ? (
            <LoadError
              what="playbooks"
              onRetry={() => setRetry((n) => n + 1)}
            />
          ) : null}
          {playbooks.phase === "done" && playbooks.items.length === 0 ? (
            <Empty
              icon={<BookOpenIcon aria-hidden />}
              title="No playbooks for this industry yet"
            />
          ) : null}
          {playbooks.phase === "done" && playbooks.items.length > 0 ? (
            <div key={industry} className={cn(MASONRY, "motion-stagger")}>
              {playbooks.items.map((p) => (
                <PlaybookCard key={p.id} playbook={p} />
              ))}
            </div>
          ) : null}
        </TabsContent>

        <TabsContent
          value="creators"
          className="motion-fade flex flex-col gap-4"
        >
          {creators.phase === "loading" ? <GridSkeleton /> : null}
          {creators.phase === "error" ? (
            <LoadError what="creators" onRetry={() => setRetry((n) => n + 1)} />
          ) : null}
          {creators.phase === "done" && creators.items.length === 0 ? (
            <Empty icon={<UsersIcon aria-hidden />} title="No creators yet" />
          ) : null}
          {creators.phase === "done" && creators.items.length > 0 ? (
            <div className={cn(MASONRY, "motion-stagger")}>
              {creators.items.map((p) => (
                <CreatorCard key={p.id} provider={p} />
              ))}
            </div>
          ) : null}
        </TabsContent>
      </section>
    </Tabs>
  );
}
