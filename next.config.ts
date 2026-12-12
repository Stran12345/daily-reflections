import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The day's photo goes through a server action. It's resized to a few hundred KB in the
    // browser first; this leaves room above the 1MB default.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
