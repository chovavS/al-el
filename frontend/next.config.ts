import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server-side only: the app talks to Postgres from Server Components and
  // Server Actions, never from the browser.
  serverExternalPackages: ["pg"],
  // A small set of headers that cost nothing and close the usual gaps.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
