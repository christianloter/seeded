import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "sharp"],
  // Allow both localhost and 127.0.0.1 during local development.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: {
    remotePatterns: [],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
