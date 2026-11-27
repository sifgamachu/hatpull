import { LANDINGS } from "./landings.js";

// Keep every sitemap format on the same explicit list of public pages.
export function publicSitemap(host = "hatpull.com") {
  const picker = host === "onlinenamepickertool.com";
  const base = picker ? "https://onlinenamepickertool.com" : "https://hatpull.com";
  const paths = picker
    ? ["", "/random-name-picker-guide", "/network-access"]
    : ["", "/gift-finder", "/app", "/how-it-works", "/secret-santa-rules", "/faq", "/about", "/contact", "/privacy", "/terms", "/network-access", ...LANDINGS.map(l => `/${l.slug}`)];
  return paths.map(path => ({
    url: base + path,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : LANDINGS.some(l => `/${l.slug}` === path) ? 0.8 : 0.6,
  }));
}
