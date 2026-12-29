import { basePath } from "./src/paths";
import type { NextConfig } from "next";
const config: NextConfig = {
  basePath,
  skipTrailingSlashRedirect: true,
  output: "standalone",
  experimental: { cpus: 1 },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
