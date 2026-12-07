import type { NextConfig } from "next";

/**
 * Static export for Cloudflare Pages (free tier).
 *
 * The `turbopack.rules` block is REQUIRED. @tailwindcss/turbopack is a
 * Turbopack loader: without this rule it never runs on your CSS, Tailwind
 * generates no utilities, and the build reports
 * "Warning: Unknown at rule: @theme" because the @theme block reaches
 * Turbopack's parser untouched. Do not remove it.
 *
 * If you move to Vercel instead, delete `output` and `trailingSlash`.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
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
