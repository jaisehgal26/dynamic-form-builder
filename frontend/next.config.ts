import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Names this deployment, so the service worker knows when there is a new one.
    NEXT_PUBLIC_BUILD_ID:
      process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()),
  },
  // Keeps the page details in <head>. Streamed into <body>, browsers ignore the manifest there.
  htmlLimitedBots: /.*/,
  experimental: {
    typedRoutes: false,
  },
  async rewrites() {
    if (process.env.VERCEL) {
      return [
        {
          source: "/api/:path*",
          destination: "/api",
        },
      ];
    }
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
