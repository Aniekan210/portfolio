import type { NextConfig } from "next";

const nextConfig = {
  images: {
    remotePatterns: [{ hostname: "images.ctfassets.net" }],
    qualities: [75, 90],
    // 1440w covers the 672px case study column at 2x without jumping to 1920w.
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
  },
} satisfies NextConfig;

export default nextConfig;
