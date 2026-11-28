import Image from 'next/image';
import Link from 'next/link';

export default function StartHero() {
  return <section className="start-hero reference-hero landing-hero" aria-label="Secret Santa generator">
    <div className="reference-hero-copy">
      <p className="eyebrow">Free Secret Santa &amp; wish lists</p>
      <h1>Draw names for your Secret Santa!</h1>
      <p className="landing-lede">One invitation. A secret match. Gifts they’ll love.</p>
      <Link className="btn reference-start" href="/new?occ=0">Start Drawing Names <span aria-hidden="true">›</span></Link>
      <a className="link reference-sample" href="#sample-draw-card">See a sample draw <span aria-hidden="true">↓</span></a>
      <p className="landing-reassurance"><strong>Free for 3–200 people.</strong><br/>Organizers sign in. Guests join by invitation.</p>
    </div>
    <figure className="landing-phone-preview">
      <span className="landing-phone-spark" aria-hidden="true">✦</span>
      <div className="landing-phone"><Image src="/app/hatpull-iphone.jpg" width={1206} height={2622} sizes="260px" alt="Hatpull’s iPhone app, with options to join a celebration, share wish lists and start drawing names" /></div>
      <figcaption>Little wishes. A lovely surprise.<small>The Hatpull app for iPhone &amp; iPad.</small></figcaption>
    </figure>
  </section>;
}
