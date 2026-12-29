import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // app/global-not-found.tsx: there are two root layouts (public site and admin).
  experimental: {
    globalNotFound: true,
  },
  // Lint errors fail the build (and therefore the Vercel deploy); warnings do
  // not. CI runs the same checks via `npm run lint`.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          // Content-Security-Policy is set per-request in proxy.ts so it
          // can carry a fresh nonce for script-src instead of 'unsafe-inline'.
        ],
      },
    ];
  },
};

export default nextConfig;
