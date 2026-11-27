import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/catalogo`, lastModified, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/combos`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/terminos`, lastModified, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/privacidad`, lastModified, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/cookies`, lastModified, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/arrepentimiento`, lastModified, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/ia`, lastModified, changeFrequency: "monthly", priority: 0.3 },
  ];
}
