import { amazonRedirectResponse } from '@/lib/amazon-redirect.mjs';
import { createColdSearchLimiter } from '@/lib/catalog-pressure.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const admit = createColdSearchLimiter();
export async function GET(request) {
  return amazonRedirectResponse(request, { admit, tag: process.env.NEXT_PUBLIC_AMAZON_TAG });
}
