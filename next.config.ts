import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*.ARW",
        headers: [
          {
            key: "Content-Type",
            value: "image/jpeg",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
