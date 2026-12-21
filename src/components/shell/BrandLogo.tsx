// The Openapp wordmark in the right colours for the theme: navy ink on
// light, white on dark. Both are in the page; CSS shows the one that fits.
import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  preload,
}: {
  className?: string;
  preload?: boolean;
}) {
  return (
    <>
      <Image
        src="/brand/openapp-logo.svg"
        alt="Openapp"
        width={706}
        height={204}
        preload={preload}
        className={cn("w-auto dark:hidden", className)}
      />
      <Image
        src="/brand/openapp-logo-dark.svg"
        alt=""
        aria-hidden
        width={706}
        height={204}
        className={cn("hidden w-auto dark:block", className)}
      />
    </>
  );
}
