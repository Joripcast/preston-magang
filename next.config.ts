import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "bcryptjs"],
  webpack(config) {
    config.resolve.symlinks = false;
    return config;
  },
};

export default nextConfig;
