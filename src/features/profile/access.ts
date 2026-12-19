// Access gate for POST /spaces/read-link.
//
// The contract declares `session` security with 401/403, but sign-up (Better
// Auth) lands in S7. Until then S1 is explicitly open by default and creates
// an owner-less Space; setting READ_LINK_REQUIRE_SESSION=1 closes the endpoint
// (401) without faking a session. TODO(S7): require the Better Auth session
// cookie here and attach the Member/Owner row to the new Space.
export const REQUIRE_SESSION_ENV = "READ_LINK_REQUIRE_SESSION";

export function readLinkRequiresSession(): boolean {
  return process.env[REQUIRE_SESSION_ENV] === "1";
}

export function hasSessionCookie(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.includes("better-auth.session_token=");
}
