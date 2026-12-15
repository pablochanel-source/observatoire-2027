import path from "node:path";
import type { NextConfig } from "next";

// Racine du projet fixée sur ce dossier : sans cela, Next la déduit d'un package-lock.json situé plus haut
// (/Users/altivis/package-lock.json, hors du projet) et Turbopack résout mal next/font/google par intermittence
// (décision de Pablo du 11/12/2026, SUIVI.md §4). Les deux racines doivent être identiques.
const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // Dossier de sortie : `.next` par défaut ; `npm run verify` utilise `.next-verify`
  // pour ne pas écraser le `.next` du serveur de développement (`npm run dev`).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  turbopack: { root: projectRoot },
  outputFileTracingRoot: projectRoot,
  // Graphiques en image de l'export Excel des sondages (décision de Pablo du 15/12/2026) : @resvg/resvg-js charge un
  // module natif propre à chaque système, à laisser hors du bundle ; ses polices sont lues sur le disque, à embarquer.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: { "/api/sondages/export": ["./src/app/fonts/inter-latin-*.ttf"] },
};

export default nextConfig;
