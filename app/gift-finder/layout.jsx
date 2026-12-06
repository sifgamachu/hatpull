import GiftFinder from '@/components/GiftFinder';
import { connection } from 'next/server';
import { getPublicGiftSeed } from '@/lib/public-gift-seed.server';

// Keep the selected celebration, preferences and gift list mounted between steps.
export default async function Layout({children}) {
  // Render each request from the shared public data cache, not stale page HTML.
  await connection();
  const initialCatalog = await getPublicGiftSeed();
  return <div className="page"><GiftFinder initialCatalog={initialCatalog}>{children}</GiftFinder></div>;
}
