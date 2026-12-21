import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old invite and sign-in links land on the team picker.
  async redirects() {
    return [{ source: "/sign-in/:path*", destination: "/me", permanent: false }];
  },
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
