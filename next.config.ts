import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PostHog through our own domain (components/analytics/posthog.tsx).
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
    ];
  },
  // The old domain still points at this project: send every path to getcanary.co, permanently (308).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "canary.halvex.net" }],
        destination: "https://getcanary.co/:path*",
        permanent: true,
      },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
