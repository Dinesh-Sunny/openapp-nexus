// The two modes of one account. Win: go after opportunities, plan and do.
// Get hired: find paid jobs and earn. Mode follows the route, so deep links,
// reloads and the back button always agree with what is on screen.
export type Mode = "win" | "get_hired";

type ModeConfig = {
  label: string;
  home: string;
  stages: readonly string[];
};

export const MODES = {
  win: {
    label: "Win",
    home: "/studio",
    stages: ["Discover", "Pick", "Plan", "Do"],
  },
  get_hired: {
    label: "Get hired",
    home: "/get-hired",
    stages: ["Find", "Accept", "Do", "Get paid"],
  },
} as const satisfies Record<Mode, ModeConfig>;

export const MODE_ORDER: readonly Mode[] = ["win", "get_hired"];

const GET_HIRED_PREFIXES = ["/get-hired", "/jobs"];

export function modeForPath(pathname: string): Mode {
  return GET_HIRED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
    ? "get_hired"
    : "win";
}
