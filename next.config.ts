import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "21.0.3.156",
    "c-6a2efbc0-1445a456-ddaf2a82441a",
    "localhost",
    "127.0.0.1",
  ],
};

export default nextConfig;
