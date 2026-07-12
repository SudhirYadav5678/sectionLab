import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sectionlab/shared", "@sectionlab/ui"],
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "9000" },
      { protocol: "https", hostname: "**" }
    ]
  }
};

export default nextConfig;
