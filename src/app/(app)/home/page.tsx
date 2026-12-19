import { HomeThread } from "@/components/shell/HomeThread";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return <HomeThread initialQuery={q ?? null} />;
}
