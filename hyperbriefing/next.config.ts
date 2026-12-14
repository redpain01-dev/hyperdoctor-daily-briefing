import path from "node:path";
import type { NextConfig } from "next";

const root = path.resolve(__dirname, "..");

const config: NextConfig = {
  cacheComponents: true,
  outputFileTracingRoot: root,
  turbopack: { root },
  images: { unoptimized: true },
};

export default config;
