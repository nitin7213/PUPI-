import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /users is a friendlier address for the shopper account page.
  async redirects() {
    return [{ source: "/users", destination: "/account", permanent: false }];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
  },
};

export default nextConfig;
