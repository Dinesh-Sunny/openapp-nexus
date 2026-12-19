import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // langsmith (pulled in by @langchain/openai) optionally imports `ws`; keep
  // the LangChain stack external so Turbopack does not try to bundle it.
  serverExternalPackages: [
    "langsmith",
    "@langchain/core",
    "@langchain/openai",
    "@langchain/langgraph",
    "langchain",
  ],
};

export default nextConfig;
