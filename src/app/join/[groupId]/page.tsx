import Link from "next/link";
import { JoinGroupForm } from "@/components/join-group-form";
import { Snow, TreeIllustration } from "@/components/snow";
import { PageShell } from "@/components/site-header";
import { getPublicGroup } from "@/lib/groups";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  let group: Awaited<ReturnType<typeof getPublicGroup>> = null;
  let loadFailed = false;
  if (/^[0-9a-f-]{36}$/i.test(groupId)) {
    try {
      group = await getPublicGroup(groupId);
    } catch {
      loadFailed = true;
    }
  }

  return (
    <PageShell>
      <Snow />
      {loadFailed ? (
        <section className="expired-card">
          <span className="eyebrow">One snowy moment</span>
          <h1>We couldn&apos;t load this group.</h1>
          <p>Please refresh in a moment, or ask your host for help.</p>
        </section>
      ) : !group || group.draw_complete ? (
        <section className="expired-card">
          <span className="eyebrow">Oh, sugarplum</span>
          <h1>This group link has <span>expired.</span></h1>
          <p>It may have been deleted, or the names may already have been drawn. Ask your host for help.</p>
          <Link className="button button-secondary" href="/">Back home</Link>
        </section>
      ) : (
        <section className="join-layout">
          <div className="join-intro">
            <TreeIllustration className="join-tree" />
            <span className="eyebrow">You&apos;re invited!</span>
            <h1>Join <span>{group.name}</span></h1>
            {group.message && <p className="group-message">“{group.message}”</p>}
            <div className="group-details">
              {group.spending_limit !== null && <p><span aria-hidden="true">✦</span> Keep gifts around {group.currency} {Number(group.spending_limit).toFixed(2)}</p>}
              {group.draw_date && <p><span aria-hidden="true">✦</span> Draw date: {group.draw_date}</p>}
              <p><span aria-hidden="true">✦</span> Your match stays secret until you open your private page.</p>
            </div>
            {!group.joining_open && <p className="notice notice-warning">The host has paused new members for now.</p>}
          </div>
          {group.joining_open ? (
            <JoinGroupForm groupId={group.id} />
          ) : (
            <div className="form-card closed-card"><span className="eyebrow">A little pause</span><h2>Joining is closed</h2><p>Ask the host if they can open the group again.</p></div>
          )}
        </section>
      )}
    </PageShell>
  );
}
