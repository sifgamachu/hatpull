# Static sitemap fallback

Google Search Console reports that `/sitemap.xml` could not be fetched, although Google's live inspection and Vercel request logs confirm a successful HTTP 200 response. DNS, XML validation, public-page checks and crawl-health reports did not identify an origin failure. The cause of the processing error remains unconfirmed.

`/sitemap.txt` provides the same 22 canonical public pages as a static, UTF-8, one-URL-per-line file, generated during `next build`. It shares `lib/sitemap.mjs` with the existing XML route, so additions to the public page list cannot drift between formats. Hatpull's robots file advertises both URLs; the picker sitemap and private-route exclusions retain their existing behavior.

This is an alternative supported discovery path and diagnostic, not a claim that the XML report is repaired or that Google has indexed every listed page. Validate the new URL live, submit it once in Search Console, and record the resulting processing status separately from the existing XML entry. Keep the XML entry and endpoint available.

Validation: production build; compare both sitemap URL lists; check 200/text/plain UTF-8, GET/HEAD, canonical-domain redirects, and public/private separation. Run the existing `scripts/check-search.cjs` against the local production server. No database, auth, retailer, DNS or firewall changes are involved.

Reference: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap#text
