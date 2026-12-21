"use client";
// Under each agent draft: copy it, and for earning streams where agents
// prepare and you publish (note 134), copy and open the platform's composer.
// Nothing is posted for you.
import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";

const COMPOSE: Record<string, string> = {
  x: "https://x.com/compose/post",
  twitter: "https://x.com/compose/post",
  linkedin: "https://www.linkedin.com/feed/?shareActive=true",
  beehiiv: "https://app.beehiiv.com/posts",
  github: "https://github.com",
  algora: "https://github.com",
};

function useStreamPlatform(): { name: string; url?: string } | null {
  const params = useParams<{ id?: string }>();
  const goalId = params?.id;
  const goal = useApi(
    () =>
      goalId
        ? client.GET("/goals/{goalId}", { params: { path: { goalId } } })
        : Promise.resolve({ data: undefined }),
    [goalId],
    "",
  );
  const oppId = goal.phase === "done" ? goal.data?.opportunityId : undefined;
  const opp = useApi(
    () =>
      oppId
        ? client.GET("/opportunities/{opportunityId}", {
            params: { path: { opportunityId: oppId } },
          })
        : Promise.resolve({ data: undefined }),
    [oppId],
    "",
  );
  const stream = opp.phase === "done" ? opp.data?.stream : undefined;
  if (!stream || stream.automation.mode === "allowed") return null;
  return {
    name: stream.platform,
    url: COMPOSE[stream.platform.toLowerCase()],
  };
}

export function DraftActions({ text }: { text: string }) {
  const platform = useStreamPlatform();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return true;
    } catch {
      return false;
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" className="h-11" onClick={() => void copy()}>
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </Button>
      {platform?.url ? (
        <Button
          className="h-11"
          onClick={async () => {
            await copy();
            window.open(platform.url, "_blank", "noopener,noreferrer");
          }}
        >
          <ExternalLinkIcon aria-hidden />
          Copy and open {platform.name}
        </Button>
      ) : null}
      {platform ? (
        <span className="text-xs text-muted-foreground">
          You publish it. Agents never post for you on {platform.name}.
        </span>
      ) : null}
    </div>
  );
}
