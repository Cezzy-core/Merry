"use client";

import { FormEvent, useState } from "react";

export function JoinGroupForm({ groupId }: { groupId: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setMessage("");
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/groups/${groupId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          wishlist: form.get("wishlist"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We couldn't join this group. Please try again.");
      setMessage(result.message);
      formElement.reset();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="form-card compact-form" onSubmit={submit}>
      <span className="eyebrow">Save your spot</span>
      <label>
        Your name <span aria-hidden="true">*</span>
        <input name="name" required maxLength={80} autoComplete="name" placeholder="Your lovely name" />
      </label>
      <label>
        Your email <span aria-hidden="true">*</span>
        <input name="email" required type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" />
      </label>
      <label>
        Wishlist or note <span className="optional-tag">optional</span>
        <textarea name="wishlist" rows={3} maxLength={500} placeholder="A bookworm, a baker, a fan of cozy socks…" />
      </label>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {message && <p className="notice notice-success" role="status">{message}</p>}
      <button className="button button-primary button-wide" disabled={loading} type="submit">
        {loading ? <><span className="spinner" aria-hidden="true" /> Saving your spot…</> : "Join the group"}
      </button>
      <p className="form-footnote">Your private link will arrive by email. Your email stays hidden from the group.</p>
    </form>
  );
}
