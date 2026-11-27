import { headers } from "next/headers";
import { publicSitemap } from "@/lib/sitemap.mjs";
export default async function sitemap() {
  const host = ((await headers()).get("host") || "hatpull.com").replace(/^www\./, "");
  return publicSitemap(host);
}
