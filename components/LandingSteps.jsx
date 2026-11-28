import Link from 'next/link';

export default function LandingSteps() {
  return <section className="section landing-steps" id="how" aria-labelledby="landing-how-title">
    <p className="eyebrow">From your group chat to a happy surprise</p>
    <h2 id="landing-how-title">One celebration. Three simple steps.</h2>
    <div className="landing-step-grid">
      <article>
        <div className="landing-ui-preview" role="group" aria-label="Example celebration settings">
          <div className="landing-ui-label">Secret Santa · example</div>
          <div className="landing-avatar-row" aria-hidden="true"><span>S</span><span>A</span><span>J</span><span>R</span></div>
          <div className="landing-detail-row"><span>Gift budget</span><strong>$25</strong></div>
          <div className="landing-detail-row"><span>Celebration</span><strong>December 25</strong></div>
        </div>
        <h3><span>1</span>{" "}Make it your celebration</h3>
        <p>Add names, a date and a budget. With four or more people, keep couples or other pairs from drawing each other.</p>
      </article>
      <article>
        <div className="landing-ui-preview" role="group" aria-label="Example invitation">
          <div className="landing-ui-label">You’re invited</div>
          <strong className="landing-ui-heading">Which one is you?</strong>
          <div className="landing-name-example">Sam <span>Choose your name</span></div>
          <div className="landing-name-example">Alex <span>Confirm it’s you</span></div>
          <small>One invitation for the whole group.</small>
        </div>
        <h3><span>2</span>{" "}Send one invitation</h3>
        <p>Share the link in your group chat. Everyone selects and confirms their own name, in the app or browser.</p>
      </article>
      <article>
        <div className="landing-ui-preview landing-ui-wishes" role="group" aria-label="Illustrative wish list">
          <div className="landing-ui-label">Jordan’s wishes · example</div>
          <div className="landing-wish-example"><span aria-hidden="true">♡</span><div><strong>A board game</strong><small>For our next night in</small></div></div>
          <div className="landing-wish-example"><span aria-hidden="true">♡</span><div><strong>Coffee beans</strong><small>Whole bean, medium roast</small></div></div>
          <small>Picked by them. A surprise from you.</small>
        </div>
        <h3><span>3</span>{" "}Reveal, wish &amp; give</h3>
        <p>Discover your match and open their wishes. Save your own favorites, too, so your Secret Santa has a little inspiration.</p>
      </article>
    </div>
    <div className="landing-facts"><span>✓ No one draws themselves</span><span>✓ Individual matches stay private</span><span>✓ Gifts from any store</span></div>
    <Link className="link" href="/how-it-works">See the full setup guide <span aria-hidden="true">→</span></Link>
  </section>;
}
