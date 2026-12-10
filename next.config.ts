import path from "node:path";
import type { NextConfig } from "next";
import { headerRules } from "./src/server/security-headers";

// This folder is the project root. Without it, Next.js picks up lockfiles further up (one sits in
// the owner's home folder) and warns on every build.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return headerRules(process.env);
  },
  turbopack: {
    root,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
