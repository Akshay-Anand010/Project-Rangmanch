import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/audio/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600" },
          { key: "Accept-Ranges", value: "bytes" },
        ],
      },
      {
        source: "/episode-1-full.mp4",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600" },
          { key: "Accept-Ranges", value: "bytes" },
          { key: "Content-Type", value: "video/mp4" },
        ],
      },
    ];
  },
};

export default nextConfig;
