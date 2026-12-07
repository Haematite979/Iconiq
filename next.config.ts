import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The preview gateway forwards with a different Host header. Allow any
  // dev origin so cross-origin /_next asset requests are never blocked.
  allowedDevOrigins: ["**"],
};

export default nextConfig;
