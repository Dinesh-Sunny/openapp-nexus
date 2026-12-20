// Discovery card for a Provider (creator) on the Studio home.
import { BadgeCheckIcon, MapPinIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "../lib/format-money.ts";

type Provider = Schema<"Provider">;

export function CreatorCard({ provider }: { provider: Provider }) {
  return (
    <Card className="mb-3 break-inside-avoid">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar className="size-10">
            <AvatarFallback>{provider.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-1 text-sm">
              <span className="truncate">{provider.name}</span>
              {provider.verified ? (
                <BadgeCheckIcon
                  className="size-4 shrink-0 text-primary"
                  aria-label="Verified"
                />
              ) : null}
            </CardTitle>
            <CardDescription className="flex items-center gap-1">
              <MapPinIcon className="size-3.5" aria-hidden />
              <span className="truncate">{provider.location}</span>
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="line-clamp-3 text-ui text-muted-foreground">
          {provider.bio}
        </p>
        <div className="flex flex-wrap gap-1">
          {provider.niches.slice(0, 3).map((niche) => (
            <Badge key={niche} variant="secondary">
              {niche}
            </Badge>
          ))}
          {provider.platforms.slice(0, 3).map((platform) => (
            <Badge key={platform} variant="outline">
              {platform}
            </Badge>
          ))}
        </div>
        <p className="font-mono text-xs text-muted-foreground uppercase">
          {formatMoney(provider.rate.amount, provider.rate.currency)} per job
          {provider.isDemo ? " · Demo" : ""}
        </p>
      </CardContent>
    </Card>
  );
}
