"use client";

import { FormEvent, useState } from "react";
import { GiftIllustration } from "@/components/snow";

type GiftData = {
  participant: { id: string; name: string; wishlist: string | null };
  group: { name: string; spendingLimit: number | null; currency: string; drawDate: string | null; drawComplete: boolean; message: string | null };
  recipient: { name: string; wishlist: string | null } | null;
};

export function ParticipantGiftPage({ token, data: initialData }: { token: string; data: GiftData }) {
  const [data, setData] = useState(initialData);
  const [revealed, setRevealed] = useState(false);
  const [wishlist, setWishlist] = useState(initialData.participant.wishlist ?? "");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveWishlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/gift/${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlist }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Your wishlist couldn't be saved.");
      setNotice(result.message);
      setData({ ...data, participant: { ...data.participant, wishlist: wishlist.trim() || null } });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your wishlist couldn't be saved.");
    } finally {
      setBusy(false);
    }
  }

  if (!data.group.drawComplete) {
    return (
      <section className="participant-page">
        <div className="waiting-card">
          <div className="waiting-art"><GiftIllustration /></div>
          <span className="eyebrow">Hi, {data.participant.name}!</span>
          <h1>Your secret is <span>being wrapped.</span></h1>
          <p>The host hasn&apos;t drawn names yet. We&apos;ll keep your spot cozy until it&apos;s time.</p>
          <div className="waiting-details"><strong>{data.group.name}</strong>{data.group.drawDate && <span>Draw date: {data.group.drawDate}</span>}</div>
        </div>
        <form className="form-card wishlist-card" onSubmit={saveWishlist}>
          <span className="eyebrow">A little hint for your Santa</span><h2>Your wishlist</h2>
          <label className="sr-only" htmlFor="wishlist">Wishlist or note for your Secret Santa</label>
          <textarea id="wishlist" value={wishlist} onChange={(event) => setWishlist(event.target.value)} maxLength={500} rows={4} placeholder="Share a few things you love, or leave a note…" />
          <p className="field-hint">{wishlist.length}/500 characters. Your wishlist is shared only with your Secret Santa after the draw.</p>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {notice && <p className="notice notice-success" role="status">{notice}</p>}
          <button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save wishlist"}</button>
        </form>
      </section>
    );
  }

  if (!data.recipient) return <section className="expired-card"><h1>We couldn&apos;t find your match.</h1><p>Please ask the host to resend your private link.</p></section>;

  return (
    <section className={`reveal-page ${revealed ? "is-revealed" : ""}`}>
      {!revealed ? (
        <div className="reveal-card">
          <div className="reveal-gift"><GiftIllustration /></div>
          <span className="eyebrow">The moment is here</span>
          <h1>Your gift has a <span>destination.</span></h1>
          <p>Take a little breath, then open your Secret Santa match.</p>
          {data.group.spendingLimit !== null && <p className="limit-note">Keep your gift around {data.group.currency} {Number(data.group.spendingLimit).toFixed(2)}</p>}
          <button className="button button-primary reveal-button" onClick={() => setRevealed(true)}>Tap to open your gift <span aria-hidden="true">✦</span></button>
        </div>
      ) : (
        <div className="match-card" aria-live="polite">
          <div className="celebration" aria-hidden="true"><span>✦</span><span>✧</span><span>❄</span><span>✦</span><span>·</span><span>✧</span></div>
          <span className="eyebrow">Your Secret Santa match</span>
          <h1>You&apos;re gifting <span>{data.recipient.name}!</span></h1>
          <p className="match-intro">Time to make their holiday a little brighter.</p>
          {data.recipient.wishlist && <div className="recipient-wishlist"><span className="eyebrow">A few hints from {data.recipient.name}</span><p>{data.recipient.wishlist}</p></div>}
          {data.group.spendingLimit !== null && <p className="limit-note">Your group&apos;s spending limit: <strong>{data.group.currency} {Number(data.group.spendingLimit).toFixed(2)}</strong></p>}
          <p className="secret-reminder">Shhh… keep your match just between us.</p>
        </div>
      )}
    </section>
  );
}
