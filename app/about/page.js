import { SITE } from "@/lib/core";
import Festive from "@/components/Festive";
export const metadata = { title: { absolute: "About Hatpull | Secret Santa and Private Gift Exchanges" }, description: "Hatpull is Teregna LLC’s free Secret Santa organizer at hatpull.com. Learn how invitations, private name draws, exclusions and wish lists work.", alternates: { canonical: "https://hatpull.com/about" } };
export default function Page() {
  return (
    <div className="page prose">
      <Festive on={false} />
      <h1>About Hatpull</h1>
      <p>Hatpull is a free Secret Santa organizer from {SITE.legalName}. Its official website is <a href="https://hatpull.com/">hatpull.com</a>. Our Secret Santa generator helps families, friends and offices run a gift exchange without the paper slips: add names, keep couples apart, share one link, and let everyone draw a name and make a wish list. Our online name picker spins a wheel to pick a fair random winner for classrooms, raffles and giveaways.</p>
      <h2>Two tools for different kinds of draws</h2>
      <ul><li><a href={SITE.santa}>Hatpull Secret Santa Generator</a> assigns one recipient to each participant, supports exclusions and shared wish lists, and keeps matches private during the exchange.</li><li><a href={SITE.picker}>Hatpull Online Name Picker</a> selects a winner from a list in your browser. Use it when you want one winner at a time rather than a private gift-exchange assignment.</li></ul>
      <h2>Hatpull on your phone</h2>
      <p>Use Hatpull in your browser on Android, iPhone or desktop, or download the free iPhone and iPad app from the US App Store. Our <a href="/app">official Hatpull app page</a> has the download link and device details. Sign in with the same Hatpull account to open your saved celebrations.</p>
      <h2>Planning a celebration</h2>
      <p>Follow the <a href="/how-it-works">draw walkthrough</a> to set up your first exchange, or see how to organize a <a href="/family-secret-santa">family Secret Santa</a> or an <a href="/office-secret-santa">workplace gift exchange</a>.</p>
      <h2>Accounts and privacy</h2>
      <p>The name picker and Secret Santa participants can use Hatpull without accounts. Organizers sign in with Google or email to create and manage celebrations. Keep participant links private, since they grant access to that participant. Older organizer links can be used once, with sign-in, to claim an unowned celebration. See our <a href="/privacy">privacy policy</a> for data handling and account deletion.</p>
      <p>We built Hatpull because organizing a gift exchange shouldn't need spreadsheets, accounts for every participant or someone who secretly knows everyone's match.</p>
      <p>Hatpull is a product of {SITE.legalName}. Questions or ideas? Write to us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </div>
  );
}
