// Discovery card for a sourced playbook (Studio home, playbook links).
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Schema } from "@/lib/api/index.ts";

type Playbook = Schema<"PlaybookTemplate">;

export function PlaybookCard({ playbook }: { playbook: Playbook }) {
  return (
    <Link
      href={`/playbooks?playbook=${encodeURIComponent(playbook.id)}`}
      className="group motion-lift focus-ring mb-3 block break-inside-avoid rounded-xl"
    >
      <Card className="motion-colors group-hover:ring-foreground/25">
        <CardHeader className="gap-2">
          {playbook.industry ? (
            <Badge variant="secondary" className="capitalize">
              {playbook.industry}
            </Badge>
          ) : null}
          <CardTitle className="text-sm leading-snug">
            {playbook.title}
          </CardTitle>
          {playbook.businessName ? (
            <CardDescription>{playbook.businessName}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {playbook.result ? (
            <p className="text-ui font-medium text-foreground">
              {playbook.result}
            </p>
          ) : null}
          <p className="line-clamp-4 text-ui text-muted-foreground">
            {playbook.method}
          </p>
          {playbook.tags?.length ? (
            <div className="flex flex-wrap gap-1">
              {playbook.tags.slice(0, 4).map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </Link>
  );
}
