"use client";

// Filters column on Explore. Every section is built from the data: a facet
// with no options is not shown, so the column grows as the data does.
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type {
  FacetOption,
  FilterKey,
  ExploreFilters as Filters,
  facetOptions,
} from "../lib/facets.ts";

type Facets = ReturnType<typeof facetOptions>;

function Option({
  option,
  active,
  onClick,
}: {
  option: FacetOption;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "motion-colors flex h-8 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-ui focus-ring",
          active
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-muted",
        )}
      >
        <span className="truncate">{option.label}</span>
        <span
          className={cn("tabular-nums", active ? "" : "text-muted-foreground")}
        >
          {option.count}
        </span>
      </button>
    </li>
  );
}

function Section({
  title,
  facet,
  options,
  filters,
  onChange,
  limit = 8,
}: {
  title: string;
  facet: FilterKey;
  options: FacetOption[];
  filters: Filters;
  onChange: (key: FilterKey, value: string | undefined) => void;
  limit?: number;
}) {
  const [all, setAll] = useState(false);
  if (options.length === 0) return null;
  const shown = all ? options : options.slice(0, limit);
  const current = filters[facet];
  return (
    <section aria-labelledby={`facet-${facet}`} className="flex flex-col gap-1">
      <h3
        id={`facet-${facet}`}
        className="px-2.5 text-xs font-medium text-muted-foreground"
      >
        {title}
      </h3>
      <ul className="flex flex-col gap-0.5">
        {shown.map((option) => (
          <Option
            key={option.value}
            option={option}
            active={current === option.value}
            onClick={() =>
              onChange(
                facet,
                current === option.value ? undefined : option.value,
              )
            }
          />
        ))}
      </ul>
      {options.length > limit ? (
        <button
          type="button"
          onClick={() => setAll((value) => !value)}
          className="motion-colors self-start rounded-md px-2.5 text-xs text-muted-foreground hover:text-foreground focus-ring"
        >
          {all ? "Show fewer" : `Show all ${options.length}`}
        </button>
      ) : null}
    </section>
  );
}

function Categories({
  tree,
  filters,
  onChange,
}: {
  tree: Facets["categories"];
  filters: Filters;
  onChange: (key: FilterKey, value: string | undefined) => void;
}) {
  if (tree.length === 0) return null;
  return (
    <section aria-labelledby="facet-category" className="flex flex-col gap-1">
      <h3
        id="facet-category"
        className="px-2.5 text-xs font-medium text-muted-foreground"
      >
        Category
      </h3>
      <ul className="flex flex-col gap-0.5">
        {tree.map((node) => {
          const open = filters.category === node.category;
          return (
            <li key={node.category} className="flex flex-col gap-0.5">
              <button
                type="button"
                aria-pressed={open}
                aria-expanded={node.subcategories.length > 0 ? open : undefined}
                onClick={() =>
                  onChange("category", open ? undefined : node.category)
                }
                className={cn(
                  "motion-colors flex h-8 w-full items-center gap-1.5 rounded-lg px-2.5 text-left text-ui focus-ring",
                  open ? "bg-muted font-medium" : "hover:bg-muted",
                )}
              >
                <ChevronRightIcon
                  className={cn(
                    "motion-ui size-3.5 shrink-0",
                    open ? "rotate-90" : "",
                  )}
                  aria-hidden
                />
                <span className="flex-1 truncate">{node.category}</span>
                <span className="text-muted-foreground tabular-nums">
                  {node.count}
                </span>
              </button>
              {open && node.subcategories.length > 0 ? (
                <ul className="motion-fade ml-4 flex flex-col gap-0.5">
                  {node.subcategories.map((option) => (
                    <Option
                      key={option.value}
                      option={option}
                      active={filters.subcategory === option.value}
                      onClick={() =>
                        onChange(
                          "subcategory",
                          filters.subcategory === option.value
                            ? undefined
                            : option.value,
                        )
                      }
                    />
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ExploreFiltersPanel({
  facets,
  filters,
  onChange,
}: {
  facets: Facets;
  filters: Filters;
  onChange: (key: FilterKey, value: string | undefined) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <Categories
        tree={facets.categories}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Effort"
        facet="effort"
        options={facets.effort}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Time to result"
        facet="time"
        options={facets.time}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Skill level"
        facet="difficulty"
        options={facets.difficulty}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Cost to start"
        facet="cost"
        options={facets.cost}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Where"
        facet="format"
        options={facets.format}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Who won"
        facet="audience"
        options={facets.audience}
        filters={filters}
        onChange={onChange}
      />
      <Section
        title="Tags"
        facet="tag"
        options={facets.tag}
        filters={filters}
        onChange={onChange}
        limit={10}
      />
    </div>
  );
}

export function hasAnyFacet(facets: Facets): boolean {
  return (
    facets.categories.length > 0 ||
    [
      facets.effort,
      facets.time,
      facets.difficulty,
      facets.cost,
      facets.format,
      facets.audience,
      facets.tag,
    ].some((options) => options.length > 0)
  );
}
