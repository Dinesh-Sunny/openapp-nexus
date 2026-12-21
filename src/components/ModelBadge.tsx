// Small secondary label naming the Fireworks model that ran an agent step:
// the maker's logo and friendly name when it is in the agent catalog, the
// raw model id otherwise (Fireworks Nexus).
import { catalogModel } from "@/lib/ai/catalog";
import { displayModel } from "@/lib/ai/models";
import { cn } from "@/lib/utils";

export function ModelBadge({
  model,
  label,
  className,
}: {
  model: string;
  label?: string;
  className?: string;
}) {
  const known = catalogModel(model);
  return (
    <span
      title={model}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-muted-foreground",
        !known && "font-mono",
        className,
      )}
    >
      {label ? `${label} ` : null}
      {known ? (
        // biome-ignore lint/performance/noImgElement: maker logo SVG
        <img
          src={`/brand/models/${known.logo}.svg`}
          alt=""
          width={14}
          height={14}
          className="size-3.5"
        />
      ) : null}
      {known ? known.name : displayModel(model)}
    </span>
  );
}
