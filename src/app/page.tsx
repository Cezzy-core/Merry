import Link from "next/link";
import { CandyCaneIllustration, GiftIllustration, Snow, SnowmanIllustration, TreeIllustration } from "@/components/snow";
import { PageShell } from "@/components/site-header";

export default function Home() {
  return (
    <PageShell>
      <Snow />
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span aria-hidden="true">✦</span> A little holiday magic, from afar</span>
          <h1>Good friends.<br /><span>Secret gifts.</span><br />All the merry.</h1>
          <p>Bring your favorite people together for a Secret Santa, wherever the season finds you. We&apos;ll keep every match a secret.</p>
          <Link className="button button-primary hero-button" href="/create">Create a group <span aria-hidden="true">→</span></Link>
          <p className="hero-footnote">Free, easy, and made for long-distance holiday cheer.</p>
        </div>
        <div className="hero-art" aria-label="Christmas illustrations">
          <div className="art-glow" />
          <TreeIllustration className="hero-tree" />
          <GiftIllustration className="hero-gift" />
          <SnowmanIllustration className="hero-snowman" />
          <CandyCaneIllustration className="hero-cane" />
          <span className="art-star star-one" aria-hidden="true">✦</span>
          <span className="art-star star-two" aria-hidden="true">✧</span>
        </div>
      </section>
      <section className="how-section">
        <div className="section-heading">
          <span className="eyebrow">From your couch to theirs</span>
          <h2>Three little steps to <span>big holiday smiles.</span></h2>
        </div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number">01</span><div className="step-icon" aria-hidden="true">🎄</div><h3>Make your group</h3><p>Add the details, then share your one-of-a-kind join link with your people.</p></article>
          <article className="step-card"><span className="step-number">02</span><div className="step-icon" aria-hidden="true">💌</div><h3>Everyone joins</h3><p>Each friend gets their own private link. Wishlists help make gifting extra thoughtful.</p></article>
          <article className="step-card"><span className="step-number">03</span><div className="step-icon" aria-hidden="true">🎁</div><h3>Open the magic</h3><p>When you&apos;re ready, draw names and let the secret gift-giving begin.</p></article>
        </div>
      </section>
      <div className="home-cane"><CandyCaneIllustration className="cane-small" /></div>
    </PageShell>
  );
}
