import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // hide the dev-tools badge so it never overlaps the bottom-left dock buttons
  devIndicators: false,
};

export default nextConfig;
