import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      afterFiles: [
        {
          source: "/images/uploads/:path*",
          destination: "/api/uploads/:path*",
        },
      ],
    };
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
