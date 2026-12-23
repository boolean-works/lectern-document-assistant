import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/ask", "/library", "/insights"].map((p) => ({ url: `https://lectern-document-assistant.vercel.app${p}`, changeFrequency: "monthly" as const, priority: p ? 0.7 : 1 }))
}
