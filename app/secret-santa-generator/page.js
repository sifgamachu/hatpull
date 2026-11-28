import Image from "next/image";
import LandingSteps from "@/components/LandingSteps";
import { APP_STORE_URL } from "@/lib/app-links";
import "./landing.css";
import StartHero from '@/components/StartHero';
import AppDownloadBanner from '@/components/AppDownloadBanner';
import { siteIdentity } from "@/lib/search";
import Link from "next/link";
import Festive from "@/components/Festive";
import DrawPreview from "@/components/DrawPreview";
import { Bow } from "@/components/bits";
import { LANDINGS } from "@/lib/landings";
import { upcomingOccasions, fmtDate, XMAS_OCC } from "@/lib/core";

const homepageTitle = "Hatpull | Free Secret Santa Generator & Wish Lists";
const homepageDescription = "Organize your Secret Santa on Hatpull. Draw names for 3–200 people, set exclusions, and share private matches and gift wish lists with one invitation.";

export const metadata = {
  title: { absolute: homepageTitle },
  description: homepageDescription,
  alternates: { canonical: "https://hatpull.com/" },
  verification: { other: { "msvalidate.01": "F4861D58DE9F22DD604DD37B0F0CE192" } },
  openGraph: { title: homepageTitle, description: homepageDescription, url: "https://hatpull.com/", siteName: "Hatpull", type: "website" },
};
export const revalidate = 3600;

const FAQ = [
  ["How does the Secret Santa generator work?", "Enter the names in your group, add any exclusions, and share one invitation link. Each person opens it, picks their own name, and draws someone. Only they can see who they drew."],
  ["Can someone draw their own name?", "No. The generator never lets anyone draw themselves, so you never have to start over."],
  ["Can I stop couples from drawing each other?", "Yes. With at least four people, add exclusions for couples, siblings, housemates, or anyone who drew each other last year."],
  ["Does everyone need an account?", "The organizer signs in with Google or email to create and manage the celebration. Participants can join with the invitation link and pick their name without an account."],
  ["Can the organizer see who drew whom?", "Not while the exchange is running. The organizer can view the full results after the celebration date, so you can set exclusions to avoid the same matches next year."],
  ["How do wish lists work?", "Open your participant invitation or sign in, then choose your celebration in Gift Finder. Save eBay products directly, paste an Amazon product link, or add a gift link from another store. Add size or color preferences so your gift-giver knows what to choose. Your gift-giver opens your list from the celebration and can reserve individual gifts without showing you the reservation."],
  ["Is it free?", "Yes. Drawing names, wish lists and invitations are all free."],
];

export default function SantaLanding() {
  const upcoming = upcomingOccasions().slice(0, 3);
  return (
    <div className="page journey-surface landing-page">
      <Festive />
      <AppDownloadBanner />
      <StartHero/>

      <DrawPreview/>
      <LandingSteps/>

      <section className="section landing-gifts" aria-labelledby="landing-gifts-title">
        <div className="landing-section-heading"><div><p className="eyebrow">A little inspiration goes a long way</p><h2 id="landing-gifts-title">Their wishes. Your perfect starting point.</h2></div><Link className="btn ghost" href="/gift-finder">Find a gift <span aria-hidden="true">→</span></Link></div>
        <p>Keep gift ideas in one Hatpull wish list. Your Secret Santa opens it from their match and buys at the store.</p>
        <div className="landing-store-grid">
          <article><div className="landing-store-title"><span className="landing-ebay-mark"><img src="/stores/ebay.svg" alt="eBay" width="144" height="144"/></span><span>Search &amp; save</span></div><h3>Find it. Tap to save it.</h3><p>Browse eBay products and add a favorite straight to your list. USD item-price filters follow your budget; shipping and tax may be extra.</p></article>
          <article><div className="landing-store-title"><strong className="landing-amazon-name">Amazon</strong><span>Browse &amp; paste</span></div><h3>Choose on Amazon. Save in Hatpull.</h3><ol><li>Browse Amazon from Gift Finder.</li><li>Copy the product’s link.</li><li>Paste it into Hatpull and add your size or color.</li></ol></article>
        </div>
        <p className="landing-store-note">Have a favorite somewhere else? Add a product link from any store. No browser extension needed.</p>
        <Link className="link" href="/secret-santa-generator-with-wish-list">More about wish lists <span aria-hidden="true">→</span></Link>
      </section>

      <section className="section landing-native" aria-labelledby="hatpull-on-your-phone">
        <div className="landing-native-image"><Image src="/app/hatpull-iphone.jpg" width={1206} height={2622} sizes="220px" alt="Hatpull’s iPhone app showing celebrations, wish lists, Gift Finder and Friends" /></div>
        <div><p className="eyebrow">Bring the surprise with you</p><h2 id="hatpull-on-your-phone">Your celebration, in your pocket.</h2><p>Keep your match and wish lists close. Get the free Hatpull app for iPhone and iPad in the US App Store, or join in your browser on any device.</p><div className="row"><a className="btn" href={APP_STORE_URL}>Get the free iPhone app <span aria-hidden="true">↗</span></a><Link className="link" href="/app">App &amp; device details</Link></div></div>
      </section>

      <section className="section landing-other" aria-labelledby="start-choice-title">
        <h2 id="start-choice-title">More ways to make someone’s day.</h2>
        <div className="landing-other-grid">
          <Link className="landing-other-card" href="/new?mode=wish"><span aria-hidden="true">♡</span><div><h3>Just sharing wishes?</h3><p>Create a wish-list group for birthdays, family or any occasion.</p><strong>Start a wish-list group →</strong></div></Link>
          <Link className="landing-other-card" href="/gift-finder"><span aria-hidden="true">✦</span><div><h3>Looking for inspiration?</h3><p>Explore gift ideas before you join a celebration.</p><strong>Open Gift Finder →</strong></div></Link>
        </div>
      </section>

      <section className="section">
        <div className="row between"><h2>Plan your next celebration</h2><Link className="link" href="/how-it-works">How it works</Link></div>
        <p>Suggested dates for your next gift exchange. Choose the day that works for your group.</p>
        <div className="cards">{upcoming.map(o => (
          <div key={o.k} className={`panel stack ${XMAS_OCC.includes(o.k) ? "card-x" : ""}`} style={{ gap: 8 }}>
            {XMAS_OCC.includes(o.k) && <Bow />}
            <p className="eyebrow">Suggested date · {fmtDate(o.date, { month: "long", day: "numeric" })}</p>
            <h3>{o.k}</h3>
            <Link className="btn small ghost" href={`/new?occ=${o.i}`} style={{ alignSelf: "flex-start" }}>Start a draw</Link>
          </div>))}
        </div>
      </section>

      <section className="section landing-guides" aria-label="Secret Santa guides">
        <details><summary>Secret Santa guides &amp; celebrations all year</summary>
          <div className="chip-links">{LANDINGS.map(l => <Link key={l.slug} href={`/${l.slug}`}>{l.nav}</Link>)}</div>
        </details>
      </section>

      <section className="section faq">
        <h2>Secret Santa questions</h2>
        <p>Planning your first exchange? Use our <Link href="/secret-santa-rules">Secret Santa rules, organizer checklist and invitation template</Link>.</p>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>

      <div className="cta-band">
        <h2>Ready to draw names?</h2>
        <p className="muted" style={{ margin: "8px 0 16px" }}>Free to use. Organizers sign in; participants join by link.</p>
        <Link className="btn" href="/new?occ=0">Start your Secret Santa</Link>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@graph": [
          ...siteIdentity(false),
          { "@type": "WebApplication", "@id": "https://hatpull.com/#app", name: "Hatpull Secret Santa Generator", publisher: { "@id": "https://hatpull.com/#organization" }, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, url: "https://hatpull.com/" },
          { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        ] }) }} />
    </div>
  );
}
