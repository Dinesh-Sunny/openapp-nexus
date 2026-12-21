import type { NextConfig } from "next";

// Security headers for every page. CSP is left out on purpose: the app loads
// Stripe, Fireworks and inline theme scripts; add one once those are listed.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), geolocation=(), microphone=(self), payment=(self)",
  },
  // Browsers only honour this over https, so it is harmless on localhost.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  // A production build can run next to `next dev` without clobbering it:
  // NEXT_DIST_DIR=.next-build pnpm build
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  // React Compiler: off for now. Turning it on crashed every app page with
  // "Rendered fewer hooks than expected" (some components break the rules of
  // hooks); fix those first, then set reactCompiler: true (21 Dec 2026).
  // <Link href> and router.push are type-checked against the real routes.
  typedRoutes: true,
  poweredByHeader: false,
  compress: true,
  // langsmith (pulled in by @langchain/openai) optionally imports `ws`; keep
  // the LangChain stack external so Turbopack does not try to bundle it.
  serverExternalPackages: [
    "langsmith",
    "@langchain/core",
    "@langchain/openai",
    "@langchain/langgraph",
    "langchain",
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // Tree-shake big icon and UI barrels so pages ship only what they use.
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@icons-pack/react-simple-icons",
      "@assistant-ui/react",
      "@base-ui/react",
    ],
  },
  // Dev terminal shows every server fetch with its full URL and cache result.
  logging: { fetches: { fullUrl: true } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Brand files never change under the same name: cache them for a year.
      {
        source: "/brand/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  // Studio moved from /home (20 Dec 2026); old links keep working.
  async redirects() {
    return [{ source: "/home", destination: "/studio", permanent: true }];
  },
};

export default nextConfig;
