// The one place the app's public address comes from. Set NEXT_PUBLIC_APP_URL
// (e.g. https://openapp.ai) in production; on Vercel the production domain is
// picked up automatically; locally it falls back to http://localhost:3000.
export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.OPENAPP_PUBLIC_URL ||
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
