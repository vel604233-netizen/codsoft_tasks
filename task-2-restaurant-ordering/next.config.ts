import type { NextConfig } from "next";

const codespaceHost = process.env.CODESPACE_NAME
  ? `${process.env.CODESPACE_NAME}-3000.app.github.dev`
  : undefined;

const nextConfig: NextConfig = {
  allowedDevOrigins: codespaceHost ? [codespaceHost] : [],
  experimental: {
    serverActions: {
      allowedOrigins:
        process.env.NODE_ENV === "development" && codespaceHost
          ? ["localhost:3000"]
          : [],
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
