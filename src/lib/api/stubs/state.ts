// Which state a stubbed resource answers with. Stubs never invent records:
// "empty" (default) returns empty pages, "error" a problem+json 503 and
// "slow" an empty page after a delay, so screens show their real states.
// Switch in the browser with ?stub=error|slow, or NEXT_PUBLIC_STUB_STATE.
export type StubState = "empty" | "error" | "slow";

const STATES: readonly StubState[] = ["empty", "error", "slow"];

function isStubState(value: string | null | undefined): value is StubState {
  return STATES.includes(value as StubState);
}

export function currentStubState(): StubState {
  if (typeof window !== "undefined") {
    const fromUrl = new URLSearchParams(window.location.search).get("stub");
    if (isStubState(fromUrl)) return fromUrl;
  }
  const fromEnv = process.env.NEXT_PUBLIC_STUB_STATE;
  return isStubState(fromEnv) ? fromEnv : "empty";
}

export const SLOW_STUB_MS = 1500;
