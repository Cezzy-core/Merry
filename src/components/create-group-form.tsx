"use client";

import { FormEvent, useState } from "react";
import { CopyButton } from "@/components/copy-button";

type CreatedGroup = {
  groupId: string;
  joinUrl: string;
  emailWarning?: string;
  managementUrl?: string;
};

const currencies = ["USD", "CAD", "GBP", "EUR", "AUD", "NZD", "INR"];

export function CreateGroupForm() {
  const [created, setCreated] = useState<CreatedGroup | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      name: form.get("name"),
      hostName: form.get("hostName"),
      hostEmail: form.get("hostEmail"),
      spendingLimit: form.get("spendingLimit"),
      currency: form.get("currency"),
      drawDate: form.get("drawDate"),
      message: form.get("message"),
      hostParticipates: form.get("hostParticipates") === "on",
    };
    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We couldn't create your group. Please try again.");
      setCreated(result as CreatedGroup);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <section className="success-panel" aria-live="polite">
        <span className="eyebrow">Group is ready</span>
        <h2>Let the merry-making begin!</h2>
        <p>Share this link with your friends so they can join your Secret Santa.</p>
        <div className="share-row">
          <label className="sr-only" htmlFor="join-link">Group join link</label>
          <input id="join-link" readOnly value={created.joinUrl} onFocus={(event) => event.currentTarget.select()} />
          <CopyButton value={created.joinUrl} />
        </div>
        <p className="small-note">We sent your private management link to your email.</p>
        {created.emailWarning && (
          <div className="notice notice-warning" role="status">
            <p>{created.emailWarning}</p>
            {created.managementUrl && (
              <div className="share-row">
                <input aria-label="Private management link" readOnly value={created.managementUrl} />
                <CopyButton value={created.managementUrl} label="Copy private link" />
              </div>
            )}
          </div>
        )}
        <a className="button button-secondary" href={created.joinUrl}>Preview the join page</a>
      </section>
    );
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-section">
        <span className="eyebrow">First, the basics</span>
        <label>
          Group name <span aria-hidden="true">*</span>
          <input name="name" required maxLength={80} placeholder="The Pinecone Pals" />
        </label>
        <div className="form-grid">
          <label>
            Your name <span aria-hidden="true">*</span>
            <input name="hostName" required maxLength={80} autoComplete="name" placeholder="Holly" />
          </label>
          <label>
            Your email <span aria-hidden="true">*</span>
            <input name="hostEmail" required type="email" maxLength={254} autoComplete="email" placeholder="holly@example.com" />
          </label>
        </div>
        <label className="check-label">
          <input type="checkbox" name="hostParticipates" defaultChecked />
          <span>I&apos;m taking part too</span>
        </label>
        <p className="field-hint">Your gift match stays private, even from the host dashboard.</p>
      </div>

      <details className="optional-details">
        <summary>Make it extra merry (optional)</summary>
        <div className="form-grid optional-grid">
          <label>
            Spending limit
            <div className="currency-field">
              <input name="spendingLimit" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="25" />
              <select name="currency" defaultValue="USD" aria-label="Spending limit currency">
                {currencies.map((currency) => <option key={currency}>{currency}</option>)}
              </select>
            </div>
          </label>
          <label>
            Draw date
            <input name="drawDate" type="date" />
          </label>
        </div>
        <label>
          A note for the group
          <textarea name="message" rows={3} maxLength={500} placeholder="Let the festive fun begin!" />
        </label>
      </details>

      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <button className="button button-primary button-wide" disabled={loading} type="submit">
        {loading ? <><span className="spinner" aria-hidden="true" /> Making your group…</> : "Create my group"}
      </button>
      <p className="form-footnote">We&apos;ll email you a private management link. Keep it secret, keep it safe.</p>
    </form>
  );
}
