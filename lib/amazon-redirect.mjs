import { amazonGiftHref, amazonLinkKind, cleanAmazonProductLink, resolveAmazonGift } from './amazon-links.mjs';

const headers = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
const redirect = destination => new Response(null, { status: 302, headers: { ...headers, Location: destination } });

// No supplied URL, participant identity or invitation token is reflected here.
function recovery() {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Open your gift | Hatpull</title><style>
  *{box-sizing:border-box}body{margin:0;background:#f1f3ff;color:#222;font:17px/1.55 system-ui,sans-serif;padding:24px;min-height:100svh;display:grid;place-items:center}main{width:100%;max-width:440px;background:white;padding:28px;border-radius:24px}header{font-size:24px;font-weight:750}h1{font-size:28px;line-height:1.2;margin:24px 0 14px}p{color:#52565f}a{display:block;text-align:center;padding:14px 16px;border-radius:12px;color:white;background:#2463eb;text-decoration:none;font-weight:700;margin-top:20px}a.secondary{color:#174cb7;background:#edf2ff;margin-top:12px}a:focus-visible{outline:3px solid #151515;outline-offset:4px}
  </style></head><body><main><header>🎅 Hatpull</header><h1>Let’s get you back to your gifts.</h1><p>This shopping link isn’t valid. Return to the wish list and open the gift again. If the link still doesn’t work, ask the recipient to update it.</p><a href="/wish-lists">Open wish lists</a><a class="secondary" href="/gift-finder">Find a gift</a></main></body></html>`, {
    status: 400,
    headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" },
  });
}

export async function amazonRedirectResponse(request, { admit = () => {}, tag = 'hatpull-20', fetcher = fetch, timeoutMs } = {}) {
  const value = new URL(request.url).searchParams.get('url');
  const kind = typeof value === 'string' && value.length <= 2048 && amazonLinkKind(value);
  if (!kind) return recovery();
  if (kind === 'store') return redirect(amazonGiftHref(value, tag));
  // Expanding improves attribution, but must never be a prerequisite to shopping.
  // Only the original validated retailer URL is used when the lookup is unavailable.
  const original = cleanAmazonProductLink(value);
  try {
    admit(request.headers.get('x-real-ip') || 'unknown');
    return redirect(await resolveAmazonGift(value, { tag, fetcher, timeoutMs }));
  } catch (error) {
    if (error?.message === 'invalid_amazon_link' || error?.message === 'invalid_amazon_destination') return recovery();
    return redirect(original);
  }
}
