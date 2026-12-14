import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Optimisation is on for local assets. Only `hero-scene.tsx` renders a
  // `next/image` today, and it points at a file in `public/`: there is no remote
  // editorial media going through the optimiser yet, so the HC-05 concern
  // (a server-side fetch of arbitrary editorial URLs) does not apply. When the
  // media origin lands, add it to `remotePatterns` first; that list is an
  // allowlist, so an undeclared host fails loudly instead of being fetched.
  images: { qualities: [75, 90], formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
