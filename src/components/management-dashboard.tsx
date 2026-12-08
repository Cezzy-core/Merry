"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CopyButton } from "@/components/copy-button";

type Group = {
  id: string;
  name: string;
  hostName: string;
  spendingLimit: number | null;
  currency: string;
  drawDate: string | null;
  message: string | null;
  joiningOpen: boolean;
  drawComplete: boolean;
};

type Participant = { id: string; name: string; email: string };
type DashboardData = { group: Group; participants: Participant[] };

export function ManagementDashboard({ token, origin, initialData }: { token: string; origin: string; initialData: DashboardData }) {
  const [data, setData] = useState<DashboardData | null>(initialData);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"draw" | "delete" | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const dialogRef = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const base = `/api/manage/${token}`;

  const load = useCallback(async () => {
    try {
      const response = await fetch(base, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We couldn't load your group.");
      setData(result as DashboardData);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't load your group.");
    }
  }, [base]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!confirm || !dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getButtons = () => Array.from(dialog.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    getButtons()[0]?.focus();
    function keepFocusInside(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setConfirm(null);
        return;
      }
      if (event.key !== "Tab") return;
      const buttons = getButtons();
      if (!buttons.length) return;
      if (event.shiftKey && document.activeElement === buttons[0]) {
        event.preventDefault();
        buttons[buttons.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
        event.preventDefault();
        buttons[0].focus();
      }
    }
    document.addEventListener("keydown", keepFocusInside);
    return () => {
      document.removeEventListener("keydown", keepFocusInside);
      previousFocus?.focus();
    };
  }, [confirm]);

  async function action(path: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "That didn't work. Please try again.");
      setNotice(result.message ?? "All done!");
      if (method !== "DELETE") await load();
      return result;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "That didn't work. Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function saveGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await action("", "PATCH", {
      name: form.get("name"),
      spendingLimit: form.get("spendingLimit"),
      currency: form.get("currency"),
      drawDate: form.get("drawDate"),
      message: form.get("message"),
    });
    if (result) setEditOpen(false);
  }

  async function runAction() {
    if (confirm === "delete") {
      const result = await action("", "DELETE");
      if (result) router.push("/");
    } else if (confirm === "draw") {
      const result = await action("/draw", "POST");
      if (result?.emailFailures) setNotice(`The draw is complete. ${result.emailFailures} match email(s) didn't send; use Resend below to try again.`);
    }
    setConfirm(null);
  }

  if (!data) return <section className="expired-card"><h1>We couldn&apos;t open this group.</h1><p>{error}</p></section>;

  const { group, participants } = data;
  const joinUrl = `${origin}/join/${group.id}`;

  return (
    <section className="dashboard">
      <div className="dashboard-top">
        <div><span className="eyebrow">Host dashboard</span><h1>{group.name}</h1><p className="dashboard-subtitle">A little overview for the person behind the magic.</p></div>
        <span className={`status-pill ${group.drawComplete ? "status-done" : group.joiningOpen ? "status-open" : "status-closed"}`}>{group.drawComplete ? "Draw complete" : group.joiningOpen ? "Joining open" : "Joining closed"}</span>
      </div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {notice && <p className="notice notice-success" role="status">{notice}</p>}
      {busy && <p className="dashboard-progress" role="status"><span className="spinner" /> Saving a little holiday magic…</p>}

      <div className="dashboard-grid">
        <section className="dashboard-card share-card">
          <span className="eyebrow">Invite your people</span><h2>Your group link</h2>
          <p>Anyone with this link can join while joining is open.</p>
          <div className="share-row"><input aria-label="Group join link" readOnly value={joinUrl} /><CopyButton value={joinUrl} /></div>
        </section>
        <section className="dashboard-card detail-card">
          <div className="card-title-row">
            <div><span className="eyebrow">The little details</span><h2>Group info</h2></div>
            {!group.drawComplete && <button className="text-button" type="button" onClick={() => setEditOpen(!editOpen)}>{editOpen ? "Cancel" : "Edit"}</button>}
          </div>
          {editOpen && !group.drawComplete ? (
            <form className="edit-form" onSubmit={saveGroup}>
              <label>Group name<input name="name" required maxLength={80} defaultValue={group.name} /></label>
              <div className="form-grid">
                <label>Spending limit<input name="spendingLimit" type="number" min="0.01" step="0.01" defaultValue={group.spendingLimit ?? ""} /></label>
                <label>Currency<select name="currency" defaultValue={group.currency}>{["USD", "CAD", "GBP", "EUR", "AUD", "NZD", "INR"].map((item) => <option key={item}>{item}</option>)}</select></label>
              </div>
              <label>Draw date<input name="drawDate" type="date" defaultValue={group.drawDate ?? ""} /></label>
              <label>Group note<textarea name="message" rows={3} maxLength={500} defaultValue={group.message ?? ""} /></label>
              <button className="button button-primary" disabled={busy}>Save changes</button>
            </form>
          ) : (
            <dl className="details-list">
              <div><dt>Spending limit</dt><dd>{group.spendingLimit === null ? "Not set" : `${group.currency} ${Number(group.spendingLimit).toFixed(2)}`}</dd></div>
              <div><dt>Draw date</dt><dd>{group.drawDate ?? "Not set (you draw manually)"}</dd></div>
              {group.message && <div><dt>Group note</dt><dd>{group.message}</dd></div>}
            </dl>
          )}
        </section>
      </div>

      <section className="dashboard-card participants-card">
        <div className="card-title-row">
          <div><span className="eyebrow">The gift-giving circle</span><h2>Participants <span className="count-badge">{participants.length}</span></h2></div>
          {!group.drawComplete && <button className="button button-outline" disabled={busy} onClick={() => void action("/joining", "PATCH", { joiningOpen: !group.joiningOpen })}>{group.joiningOpen ? "Close joining" : "Open joining"}</button>}
        </div>
        {!participants.length ? (
          <div className="empty-state"><span aria-hidden="true">🎄</span><h3>Your list is still snowy</h3><p>Share the group link above to invite your friends.</p></div>
        ) : (
          <ul className="participant-list">
            {participants.map((participant) => (
              <li key={participant.id}>
                <div className="participant-avatar" aria-hidden="true">{participant.name.slice(0, 1).toUpperCase()}</div>
                <div className="participant-main"><strong>{participant.name}</strong><span>{participant.email}</span></div>
                <div className="participant-actions">
                  <button className="text-button" disabled={busy} onClick={() => void action(`/participants/${participant.id}/resend`, "POST")}>Resend link</button>
                  {!group.drawComplete && <button className="text-button danger-text" disabled={busy} onClick={() => window.confirm(`Remove ${participant.name} from the group?`) && void action(`/participants/${participant.id}`, "DELETE")}>Remove</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="draw-panel">
        <div><span className="eyebrow">{group.drawComplete ? "The secret is out" : "Ready when you are"}</span><h2>{group.drawComplete ? "Names have been drawn!" : "Time to draw names?"}</h2><p>{group.drawComplete ? "Everyone has a private link to their match. You won't see anyone's assignment here." : `You'll need at least 3 people. ${participants.length} ${participants.length === 1 ? "person" : "people"} have joined so far.`}</p></div>
        {!group.drawComplete && <button className="button button-primary" disabled={busy || participants.length < 3} onClick={() => setConfirm("draw")}>Draw names</button>}
      </section>
      <div className="delete-row"><button className="text-button danger-text" type="button" onClick={() => setConfirm("delete")}>Delete this group</button><span>Deleting removes all group, participant, and draw data permanently.</span></div>

      {confirm && (
        <div className="dialog-backdrop" role="presentation">
          <section ref={dialogRef} className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
            <span className="eyebrow">{confirm === "draw" ? "One more thing" : "Are you sure?"}</span>
            <h2 id="dialog-title">{confirm === "draw" ? "Draw names now?" : "Delete this group?"}</h2>
            <p>{confirm === "draw" ? "This is final: everyone will get one match, joining will close, and you won't be able to see the assignments." : "This permanently deletes the group, participants, wishlists, and draw. This can't be undone."}</p>
            <div className="dialog-actions">
              <button className="button button-outline" disabled={busy} onClick={() => setConfirm(null)}>Keep group</button>
              <button className={`button ${confirm === "delete" ? "button-danger" : "button-primary"}`} disabled={busy} onClick={() => void runAction()}>{busy ? "One moment…" : confirm === "draw" ? "Yes, draw names" : "Delete forever"}</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
