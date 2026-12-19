// Session gate shared by public endpoints until sign-up (Better Auth) lands in S7.
// Each endpoint is explicitly open by default; setting its env flag closes it (401)
// without faking a session. TODO(S7): require the Better Auth session cookie and roles.
export function hasSessionCookie(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.includes("better-auth.session_token=");
}

export function requiresSession(envVar: string): boolean {
  return process.env[envVar] === "1";
}
