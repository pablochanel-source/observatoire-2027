import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Photos des candidats : Wikimedia Commons uniquement (cahier §4, Candidate.photoUrl).
    remotePatterns: [{ protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" }],
  },
};

export default nextConfig;
