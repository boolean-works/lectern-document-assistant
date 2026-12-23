import type { NextConfig } from "next"

/** Lectern's Python API. The browser only ever talks to this site's /api/*, which is proxied there. */
const API = process.env.LECTERN_API_URL ?? "https://lectern-document-assistant-api.vercel.app"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/:path*` }]
  },
}

export default nextConfig
