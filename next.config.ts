import type { NextConfig } from "next";
import { localizedRewrites } from "./src/i18n/routes.ts";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pg", "nodemailer", "sharp"],
  images: {
    // AVIF gagne peu ici et rend le premier affichage nettement plus lent.
    formats: ["image/webp"],
    // Tous les médias passent par /media : aucun domaine distant à autoriser.
    localPatterns: [{ pathname: "/media/**", search: "" }],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: { authInterrupts: true, serverActions: { bodySizeLimit: "1mb" } },
  async rewrites() {
    return localizedRewrites();
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default config;
