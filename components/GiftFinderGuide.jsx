import Link from 'next/link';
import { AFF_REL, amazonUrl } from '@/lib/core';

const ideas = [
  ['A little everyday upgrade', 'A useful notebook, coffee accessory or small desk organizer makes a thoughtful starting point.', 'notebook coffee desk gifts', 25, 'Browse ideas under $25'],
  ['Something for their downtime', 'Try a board game, an art kit or something cozy. Start with what they already enjoy.', 'board game art kit cozy gifts', 50, 'Browse ideas under $50'],
  ['A gift for their favorite hobby', 'Look for a specific tool or accessory they have mentioned. Check the size, model and compatibility before saving.', 'hobby gift ideas', 100, 'Browse ideas under $100'],
];

export default function GiftFinderGuide() {
  return <section className="gift-finder-guide panel" aria-labelledby="gift-guide-heading">
    <p className="eyebrow">A thoughtful gift starts with a small clue</p>
    <h2 id="gift-guide-heading">Find something they’ll actually use</h2>
    <p>Hatpull brings your gift ideas into one wish list. Search eBay here, browse Amazon, or save a product link from another store. You can explore without an account; open your invitation or sign in when you’re ready to save.</p>
    <div className="gift-guide-ideas">{ideas.map(([title, text, query, max, label]) => <article key={title}>
      <h3>{title}</h3><p>{text}</p><a href={amazonUrl(query, 0, max)} target="_blank" rel={AFF_REL}>{label} on Amazon ↗</a>
    </article>)}</div>
    <p className="small muted">These are ideas to explore, not product listings or price promises. Amazon links use a US-dollar price filter; confirm the current price, shipping, tax and delivery date at the store. Shopping links may earn Hatpull a commission.</p>
    <h3>From “that’s the one” to your wish list</h3>
    <ol className="gift-guide-steps">
      <li><b>Choose your wish list.</b> Open your celebration so gifts go to the right person. Its budget comes with you.</li>
      <li><b>Make it yours.</b> Set interests and preferences, or search for something specific. For children, check the retailer’s age guidance.</li>
      <li><b>Save the exact gift.</b> Add an eBay result here, or copy a store’s product link and paste it below the catalog. Include the size, color or version you want.</li>
      <li><b>Let your gift-giver choose.</b> They open the saved product from your list and buy at the retailer. Saving a wish never places an order.</li>
    </ol>
    <div className="row"><Link href="/my" className="btn small ghost">Open my celebrations</Link><Link href="/secret-santa-gift-ideas" className="link">More Secret Santa gift ideas →</Link></div>
  </section>;
}
