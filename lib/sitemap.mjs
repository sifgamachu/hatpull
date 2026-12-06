import { LANDINGS } from "./landings.js";

// Keep every sitemap format on the same explicit list of public pages.
export function publicSitemap() {
  const base = "https://hatpull.com";
  const paths = ["", "/name-picker", "/random-name-picker-guide", "/gift-finder", "/app", "/how-it-works", "/secret-santa-rules", "/faq", "/about", "/contact", "/privacy", "/terms", "/network-access", ...LANDINGS.map(l => `/${l.slug}`)];
  return paths.map(path => ({
    url: base + path,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : LANDINGS.some(l => `/${l.slug}` === path) ? 0.8 : 0.6,
  }));
}
