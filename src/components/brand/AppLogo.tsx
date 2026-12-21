// Brand logos for the apps people connect, from Simple Icons (CC0 icons via
// @icons-pack/react-simple-icons, MIT). One component for every page, so the
// same app always looks the same. Brands Simple Icons no longer ships
// (ChatGPT, Slack, LinkedIn) get a dark letter tile.
import {
  type IconType,
  SiAnthropic,
  SiBuffer,
  SiClaude,
  SiCursor,
  SiDiscord,
  SiFigma,
  SiGithub,
  SiGithubcopilot,
  SiGmail,
  SiGoogle,
  SiGooglecalendar,
  SiGoogledrive,
  SiGooglegemini,
  SiInstagram,
  SiJetbrains,
  SiKaggle,
  SiNotion,
  SiShopify,
  SiSquare,
  SiStripe,
  SiWindsurf,
  SiX,
  SiYoutube,
} from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";

const ICONS: Record<string, IconType> = {
  anthropic: SiAnthropic,
  buffer: SiBuffer,
  claude: SiClaude,
  claudedesktop: SiClaude,
  cursor: SiCursor,
  discord: SiDiscord,
  figma: SiFigma,
  github: SiGithub,
  githubcopilot: SiGithubcopilot,
  gmail: SiGmail,
  google: SiGoogle,
  googlecalendar: SiGooglecalendar,
  calendar: SiGooglecalendar,
  googledrive: SiGoogledrive,
  drive: SiGoogledrive,
  gemini: SiGooglegemini,
  googlegemini: SiGooglegemini,
  instagram: SiInstagram,
  jetbrains: SiJetbrains,
  kaggle: SiKaggle,
  notion: SiNotion,
  shopify: SiShopify,
  square: SiSquare,
  stripe: SiStripe,
  windsurf: SiWindsurf,
  x: SiX,
  twitter: SiX,
  youtube: SiYoutube,
};

/** AI coding tools Simple Icons doesn't ship, from Lobe Icons (MIT), in public/brand/tools. */
const IMAGES: Record<string, string> = {
  codex: "/brand/tools/codex-color.svg",
  claudecode: "/brand/tools/claudecode-color.svg",
  geminicli: "/brand/tools/geminicli-color.svg",
};

/** Letter tiles for brands Simple Icons no longer ships. */
const TILES: Record<string, { letter: string }> = {
  chatgpt: { letter: "G" },
  openai: { letter: "O" },
  vscode: { letter: "VS" },
  slack: { letter: "S" },
  linkedin: { letter: "in" },
};

/** "Google Drive" → "googledrive". */
export function logoKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function hasLogo(name: string): boolean {
  const key = logoKey(name);
  return key in IMAGES || key in ICONS || key in TILES;
}

const SIZE = {
  sm: { box: "size-8 rounded-lg", icon: 16, text: "text-xs" },
  md: { box: "size-10 rounded-xl", icon: 20, text: "text-sm" },
  lg: { box: "size-12 rounded-2xl", icon: 24, text: "text-base" },
} as const;

export function AppLogo({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const key = logoKey(name);
  const s = SIZE[size];
  const image = IMAGES[key];
  const Icon = image ? undefined : ICONS[key];
  const tile = image ? undefined : TILES[key];
  return (
    <span
      aria-hidden
      className={cn(
        // .brand keeps the light palette, so logos sit on white in both themes.
        "brand flex shrink-0 items-center justify-center bg-card font-semibold ring-1 ring-border",
        s.box,
        s.text,
        tile && "bg-foreground text-background ring-0",
        !Icon && !tile && !image && "bg-muted text-muted-foreground",
        className,
      )}
    >
      {image ? (
        // biome-ignore lint/performance/noImgElement: tiny static brand SVG
        <img src={image} alt="" width={s.icon} height={s.icon} />
      ) : Icon ? (
        <Icon color="default" size={s.icon} />
      ) : (
        (tile?.letter ?? name.charAt(0).toUpperCase())
      )}
    </span>
  );
}
