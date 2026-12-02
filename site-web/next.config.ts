import type { NextConfig } from "next";
import { CHEMINS_PRIVES } from "./lib/constants/site";

// Audit A-44 — en-têtes de sécurité HTTP. CSP sans nonce (guide Next.js « Content Security Policy ») : un
// nonce rendrait toutes les pages dynamiques. Polices et images sont auto-hébergées, d'où 'self' partout ;
// data: et blob: servent aux aperçus d'images (preuve de virement, photos produit de l'admin).
// Pas d'upgrade-insecure-requests : la démonstration est servie en HTTP local, où cette directive casserait
// le chargement des ressources. En HTTPS, Strict-Transport-Security impose déjà le chiffrement.
const isDev = process.env.NODE_ENV === "development";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Ignoré par le navigateur tant que le site est servi en HTTP.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Audit A-34 — noindex par en-tête plutôt que par métadonnées : la plupart de ces pages sont des
      // composants client, qui ne peuvent pas exporter de `metadata`.
      ...CHEMINS_PRIVES.flatMap((chemin) =>
        [chemin, `${chemin}/:path*`].map((source) => ({
          source,
          headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
        }))
      ),
    ];
  },
};

export default nextConfig;
