import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
};

export default nextConfig;
