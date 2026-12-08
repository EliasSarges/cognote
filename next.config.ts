import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Development only: every server-side fetch (e.g. the /api proxy calling the backend) is
  // logged in the terminal with its full URL, status and duration.
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
};

export default nextConfig;
