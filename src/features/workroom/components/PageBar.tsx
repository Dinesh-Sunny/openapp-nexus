"use client";

/** Page title of a Workroom page. Activity and Review live in the top header. */
export function PageBar({ title }: { goalId: string; title: string }) {
  return <h1 className="text-2xl font-medium tracking-tight">{title}</h1>;
}
