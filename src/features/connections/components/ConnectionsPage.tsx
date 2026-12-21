"use client";

import { PlugIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { AppLogo } from "@/components/brand/AppLogo";
// Connections: the AI account your agents run on and the tools they may use.
// Agents only use what is connected here; nothing posts or spends without
// your OK.
import { PageHeader } from "@/components/page/PageHeader";
import { useAddSpaceHref } from "@/components/shell/add-space";
import { useWorkspace } from "@/components/shell/workspace-context";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import {
  KIND_GROUPS,
  SERVICES,
  type Service,
  servicesOfKind,
} from "../lib/services.ts";

const STATUS_LABEL = {
  connected: "Connected",
  needs_attention: "Needs attention",
  not_connected: "Not connected",
} as const satisfies Record<Schema<"Connection">["status"], string>;

function ServiceRow({
  service,
  connection,
  busy,
  onConnect,
}: {
  service: Service;
  connection?: Schema<"Connection">;
  busy: boolean;
  onConnect: (service: Service) => void;
}) {
  const config = SERVICES[service];
  const status = connection?.status ?? "not_connected";
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <AppLogo name={config.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium">{config.name}</span>
        <span className="truncate text-ui text-muted-foreground">
          {connection?.accountName ?? config.use}
        </span>
      </div>
      {status === "not_connected" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => onConnect(service)}
        >
          Connect
        </Button>
      ) : (
        <Badge variant={status === "connected" ? "secondary" : "destructive"}>
          {STATUS_LABEL[status]}
        </Badge>
      )}
    </li>
  );
}

export function ConnectionsPage() {
  const addSpace = useAddSpaceHref();
  const { spaceId } = useWorkspace();
  const [busy, setBusy] = useState<Service | null>(null);
  const [error, setError] = useState<string | null>(null);
  const connections = useApi(
    () =>
      spaceId
        ? client.GET("/connections", { params: { query: { spaceId } } })
        : Promise.resolve({ data: { items: [] as Schema<"Connection">[] } }),
    [spaceId],
    "We could not load your connections.",
  );

  const connect = async (service: Service) => {
    if (!spaceId) return;
    setBusy(service);
    setError(null);
    try {
      const { error: problem } = await client.POST("/connections", {
        params: { header: { "Idempotency-Key": crypto.randomUUID() } },
        body: { spaceId, kind: SERVICES[service].kind, service },
      });
      if (problem) {
        setError(
          (problem as Problem | undefined)?.detail ??
            "We could not connect that.",
        );
      } else {
        connections.retry();
      }
    } catch {
      setError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const byService = new Map(
    (connections.phase === "done" ? (connections.data.items ?? []) : []).map(
      (item) => [item.service, item],
    ),
  );

  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12 @3xl:px-8">
      <PageHeader
        title="Connections"
        description="Agents only use what you connect here. Nothing posts, sends or spends without your OK."
      />
      {!spaceId ? (
        <EmptyState
          icon={<PlugIcon className="size-6" />}
          title="Add a Space first"
          description="Connections belong to a Space, so each business keeps its own accounts."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href={addSpace as Route} />}
            >
              Add a Space
            </Button>
          }
        />
      ) : null}
      {error ? (
        <Alert variant="destructive" className="motion-fade">
          <AlertTitle>Not connected</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {spaceId && connections.phase === "loading" ? (
        <ListSkeleton
          rows={4}
          label="Loading connections"
          className="@2xl:grid-cols-2"
          rowClassName="h-20 rounded-2xl"
        />
      ) : null}
      {spaceId && connections.phase === "error" ? (
        <ErrorState message={connections.message} onRetry={connections.retry} />
      ) : null}
      {spaceId && connections.phase === "done"
        ? KIND_GROUPS.map((group) => (
            <section
              key={group.kind}
              aria-labelledby={`group-${group.kind}`}
              className="flex flex-col gap-3"
            >
              <h2 id={`group-${group.kind}`} className="text-base font-medium">
                {group.title}
              </h2>
              <ul className="motion-stagger grid grid-cols-1 gap-2 @2xl:grid-cols-2">
                {servicesOfKind(group.kind).map((service) => (
                  <ServiceRow
                    key={service}
                    service={service}
                    connection={byService.get(service)}
                    busy={busy === service}
                    onConnect={connect}
                  />
                ))}
              </ul>
            </section>
          ))
        : null}
    </div>
  );
}
