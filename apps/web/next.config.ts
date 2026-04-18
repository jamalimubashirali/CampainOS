import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@campaignos/ui", "@campaignos/shared"],
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
  },
};

export default nextConfig;
