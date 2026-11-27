import { resolveAmazonGift } from '@/lib/amazon-links.mjs';
import { createColdSearchLimiter } from '@/lib/catalog-pressure.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const admit = createColdSearchLimiter();
export async function GET(request) {
  const headers = { 'Cache-Control':'no-store', 'X-Robots-Tag':'noindex', 'Referrer-Policy':'no-referrer' };
  try {
    admit(request.headers.get('x-real-ip') || 'unknown');
    const destination = await resolveAmazonGift(new URL(request.url).searchParams.get('url'), { tag: process.env.NEXT_PUBLIC_AMAZON_TAG });
    return new Response(null, { status:302, headers:{ ...headers, Location:destination } });
  } catch (error) {
    return new Response('This Amazon share link could not be opened. Return to Hatpull and try again, or ask the gift recipient to copy the full product address from Amazon into their wish list.', { status:error.code==='busy'?429:400, headers:{ ...headers, 'Content-Type':'text/plain; charset=utf-8' } });
  }
}
