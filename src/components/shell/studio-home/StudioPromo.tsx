// Studio home banner (Recraft's Logo Maker promo): brand-blue panel with one
// action on the left and a mosaic of Openapp brand mockups on the right.
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const MOSAIC = [
  { src: "/brand/mockups/social.webp", alt: "Openapp social post" },
  { src: "/brand/mockups/ios-app-icon.webp", alt: "Openapp app icon" },
  { src: "/brand/mockups/mobile-app.webp", alt: "Openapp on a phone" },
  { src: "/brand/mockups/business-cards.webp", alt: "Openapp business cards" },
  { src: "/brand/mockups/laptop-stickers.webp", alt: "Openapp stickers" },
] as const;

export function StudioPromo() {
  return (
    <section
      aria-labelledby="studio-promo"
      className="group grid overflow-hidden rounded-2xl bg-primary text-primary-foreground @2xl:grid-cols-2"
    >
      <div className="flex flex-col justify-center gap-2 p-6 @2xl:p-8">
        <h2
          id="studio-promo"
          className="text-2xl leading-tight font-semibold tracking-tight text-balance @2xl:text-3xl"
        >
          Plan your first goal
        </h2>
        <p className="max-w-sm text-sm text-primary-foreground">
          We find what worked for others like you and turn it into tasks,
          creators and tools. You just approve.
        </p>
        <Button
          className="mt-3 w-fit rounded-full bg-background px-3 text-ui text-foreground hover:bg-background/90"
          nativeButton={false}
          render={<Link href="/goals/new" />}
        >
          Plan a goal
        </Button>
      </div>
      <div className="hidden grid-cols-3 grid-rows-2 @2xl:grid">
        {MOSAIC.map((item, index) => (
          <div
            key={item.src}
            className={
              index === 2
                ? "relative row-span-2 h-full overflow-hidden"
                : "relative h-28 overflow-hidden"
            }
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              loading="eager"
              sizes="(min-width: 1024px) 20vw, 33vw"
              className="motion-ui object-cover group-hover:scale-105"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
