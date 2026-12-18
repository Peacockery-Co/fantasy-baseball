import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "fantasybaseballersanonymous.weebly.com",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;
