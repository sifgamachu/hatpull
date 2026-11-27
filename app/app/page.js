import Link from "next/link";
import { APP_STORE_ID, APP_STORE_URL, APP_STORE_REVIEW_URL } from "@/lib/app-links";
import { siteIdentity } from "@/lib/search";
import styles from "./page.module.css";

const title = "Hatpull App | Secret Santa & Wish Lists for iPhone and Web";
const description = "Get the official free Hatpull app for iPhone and iPad in the US App Store. Use Hatpull in your browser on Android or desktop to draw names and share wish lists.";

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "https://hatpull.com/app" },
  itunes: { appId: APP_STORE_ID },
  openGraph: { title, description, url: "https://hatpull.com/app", siteName: "Hatpull", type: "website" },
};

export default function AppPage() {
  return <div className={`page ${styles.page}`}>
    <header className={styles.intro}>
      <img src="/icons/hatpull-192.png?v=20261113-redhat" width="88" height="88" alt="" className={styles.icon} />
      <p className="eyebrow">Hatpull · Secret Santa &amp; Wish Lists</p>
      <h1>Your gift exchange, in your pocket.</h1>
      <p>Draw names privately, share gift wishes and keep your celebration together. Choose how you want to use Hatpull.</p>
    </header>

    <div className={styles.options}>
      <section className={`panel stack ${styles.option}`} aria-labelledby="ios-title">
        <p className="eyebrow">iPhone &amp; iPad</p>
        <h2 id="ios-title">Get the free Hatpull app</h2>
        <p>Create a celebration, invite your people and open your match’s wish list from your phone.</p>
        <a className={`btn ${styles.action}`} href={APP_STORE_URL}>Download on the App Store <span aria-hidden="true">↗</span></a>
        <p className="muted small">Available in the United States. Requires iOS or iPadOS 16.4 or later.</p>
      </section>
      <section className={`panel stack ${styles.option}`} aria-labelledby="web-title">
        <p className="eyebrow">Android · iPhone · Desktop</p>
        <h2 id="web-title">Open Hatpull in your browser</h2>
        <p>Start your Secret Santa or open an invitation on any device with a supported browser. No download needed.</p>
        <Link className={`btn ghost ${styles.action}`} href="/new?occ=0">Start on the website</Link>
        <p className="muted small">There isn’t a Google Play release yet. Android users can use the mobile website now.</p>
      </section>
    </div>

    <section className={`panel stack ${styles.help}`} aria-labelledby="already-have-celebration">
      <h2 id="already-have-celebration">Already have a celebration?</h2>
      <p>Sign in with the same Hatpull account to find your saved celebrations. If you joined as a guest, open your original participant invitation. Keep that link private—it gives access to your participant profile.</p>
      <div className="row"><Link className="btn ghost" href="/my">Open my celebrations</Link><Link className="link" href="/contact">Get help</Link></div>
    </section>

    <section className={`stack ${styles.details}`} aria-labelledby="what-hatpull-does">
      <h2 id="what-hatpull-does">A little less organizing. More surprise.</h2>
      <ul>
        <li>Organize a Secret Santa for 3–200 people with a date and gift budget.</li>
        <li>Keep matches private and share gift wishes with your group.</li>
        <li>Save gift links or find eBay gifts to add to your wish list.</li>
        <li>Use the website for advanced celebration settings.</li>
      </ul>
      <p>Hatpull is a product of Teregna LLC. Drawing names and sharing wish lists are free. Product purchases happen at the retailer, and Hatpull may earn affiliate commissions from qualifying purchases.</p>
      <p><Link href="/how-it-works">See how Hatpull works</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></p>
      <p>Already use the Hatpull app? <a href={APP_STORE_REVIEW_URL}>Share an honest rating or review on the App Store</a>.</p>
    </section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        ...siteIdentity(),
        { "@type": "MobileApplication", "@id": "https://hatpull.com/app#ios", name: "Hatpull", url: "https://hatpull.com/app", description,
          applicationCategory: "LifestyleApplication", operatingSystem: "iOS 16.4 or later; iPadOS 16.4 or later", downloadUrl: APP_STORE_URL,
          sameAs: APP_STORE_URL, publisher: { "@id": "https://hatpull.com/#organization" },
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: APP_STORE_URL, eligibleRegion: "US" } },
      ],
    }) }} />
  </div>;
}
