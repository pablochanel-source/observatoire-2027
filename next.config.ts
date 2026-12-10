import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dossier de sortie : `.next` par défaut ; `npm run verify` utilise `.next-verify`
  // pour ne pas écraser le `.next` du serveur de développement (`npm run dev`).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
