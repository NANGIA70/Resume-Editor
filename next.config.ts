import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exclude packages from Turbopack/webpack bundling that use dynamic require()
  // or native addons. These will be loaded from node_modules at runtime instead.
  // - pdf-parse: uses dynamic require(`./pdf.js/${version}/build/pdf.js`)
  // - better-sqlite3: native Node addon (.node binary)
  serverExternalPackages: ["pdf-parse", "better-sqlite3", "jszip"],
};

export default nextConfig;
