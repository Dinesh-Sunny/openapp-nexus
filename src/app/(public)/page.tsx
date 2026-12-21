import { existsSync } from "node:fs";
import path from "node:path";
import {
  CategoriesSection,
  type HeroArt,
  HomeFooter,
  HomeHero,
  homeCategories,
  IntegrationsSection,
  ProblemSection,
  SolutionSection,
} from "@/features/home";

// The right half shows public/brand/hero-art.<ext>: a video if there is one,
// else an image, else a quiet placeholder until the illustration is made.
function heroArt(): HeroArt {
  const dir = path.join(process.cwd(), "public", "brand");
  const has = (f: string) => existsSync(path.join(dir, f));
  for (const ext of ["mp4", "webm"])
    if (has(`hero-art.${ext}`))
      return {
        kind: "video",
        src: `/brand/hero-art.${ext}`,
        ...(has("hero-art-poster.jpg")
          ? { poster: "/brand/hero-art-poster.jpg" }
          : {}),
      };
  for (const ext of ["webp", "png", "jpg"])
    if (has(`hero-art.${ext}`))
      return { kind: "image", src: `/brand/hero-art.${ext}` };
  return { kind: "none" };
}

export default async function Page() {
  const categories = await homeCategories();
  return (
    <>
      <HomeHero art={heroArt()} />
      <ProblemSection />
      <SolutionSection />
      <CategoriesSection categories={categories} />
      <IntegrationsSection />
      <HomeFooter />
    </>
  );
}
