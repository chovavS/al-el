import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server-side only: the app talks to Postgres from Server Components and
  // Server Actions, never from the browser.
  serverExternalPackages: ["pg"],
};

export default nextConfig;
