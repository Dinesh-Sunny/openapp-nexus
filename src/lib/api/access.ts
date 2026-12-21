// Session gate shared by public endpoints until sign-up (Better Auth) lands in S7.
// Local/dev: open unless the endpoint's env flag is "1" (401 without a session cookie).
// Production: fail closed unless the flag is explicitly "0"; cookie presence is only a
// presence check, never proof of identity — TODO(S7): verify the Better Auth session
// server-side and check roles before any real data is scoped to a user.
// Better Auth adds the __Secure- prefix on https (production), not on http.
const SESSION_COOKIES = new Set([
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
]);

export function hasSessionCookie(request: Request): boolean {
  // An AI tool's API key; checked for real where the person is needed.
  if (/^Bearer\s+oa_/i.test(request.headers.get("authorization") ?? ""))
    return true;
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (SESSION_COOKIES.has(part.slice(0, eq).trim())) {
      return part.slice(eq + 1).trim().length > 0;
    }
  }
  return false;
}

export function requiresSession(envVar: string): boolean {
  const flag = process.env[envVar];
  if (flag === "1") return true;
  if (flag === "0") return false;
  return process.env.NODE_ENV === "production";
}
