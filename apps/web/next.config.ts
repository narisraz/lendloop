import { join } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The screens reuse the business rules of apps/api.
  turbopack: { root: join(import.meta.dirname, "../..") },
};

export default nextConfig;
