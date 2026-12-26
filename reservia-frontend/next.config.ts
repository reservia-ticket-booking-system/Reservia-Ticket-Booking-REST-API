import type { NextConfig } from "next";

const apiUrl = process.env.API_URL ?? "http://localhost:3000";

const isDev = process.env.NODE_ENV === "development";

const googleLogin = "https://accounts.google.com/gsi/";

const contentRules = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${googleLogin}client${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline' ${googleLogin}style`,
  "img-src 'self' blob: data:",
  `connect-src 'self' ${googleLogin}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self' https://*.sslcommerz.com",
  `frame-src ${googleLogin}`,
  "frame-ancestors 'none'",
];

const safetyHeaders = [
  { key: "Content-Security-Policy", value: contentRules.join("; ") },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Referrer-Policy",
    value: isDev
      ? "no-referrer-when-downgrade"
      : "strict-origin-when-cross-origin",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  output: process.env.STANDALONE === "true" ? "standalone" : undefined,
  poweredByHeader: false,
  devIndicators: false,
  headers: async () => [{ source: "/:path*", headers: safetyHeaders }],
  rewrites: async () => [
    { source: "/uploads/:path*", destination: `${apiUrl}/uploads/:path*` },
  ],
  agentRules: false,
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
