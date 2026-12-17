import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Verification reports carry up to five shrunk photos (each under about 1 MB).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    // Photos uploaded from the admin panel are served by Cloudinary.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
