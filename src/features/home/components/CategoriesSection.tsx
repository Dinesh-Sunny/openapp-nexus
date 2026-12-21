// Section: the real Explore categories on a turning 3D ring. Numbers come
// from the same data Explore shows (homeCategories); nothing is made up.
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import type { HomeCategory } from "../server/categories.ts";
import { CategoryCarousel } from "./CategoryCarousel.tsx";

export function CategoriesSection({
  categories,
}: {
  categories: HomeCategory[];
}) {
  if (categories.length === 0) return null;
  return (
    <section
      id="categories"
      aria-labelledby="categories-title"
      className="brand overflow-hidden bg-background py-16 text-foreground sm:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2
            id="categories-title"
            className="max-w-xl text-5xl leading-none font-bold tracking-tighter sm:text-6xl"
          >
            Where do you want to win?
          </h2>
          <Link
            href="/trends"
            className="motion-colors focus-ring group inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 font-semibold hover:bg-card"
          >
            Open Explore
            <ArrowRightIcon
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </div>
        <CategoryCarousel categories={categories} />
      </div>
    </section>
  );
}
