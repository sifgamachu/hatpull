import { publicSitemap } from "@/lib/sitemap.mjs";

// A static, UTF-8 alternative to the host-dependent XML metadata route.
export const dynamic = "force-static";

export function GET() {
  return new Response(publicSitemap().map(entry => entry.url).join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
