import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fotos de servicios subidas desde el panel (Supabase Storage).
    remotePatterns: process.env.SUPABASE_URL
      ? [new URL(`${process.env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/**`)]
      : [],
  },
};

export default nextConfig;
