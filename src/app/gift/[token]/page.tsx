import Link from "next/link";
import { ParticipantGiftPage } from "@/components/participant-gift-page";
import { Snow } from "@/components/snow";
import { PageShell } from "@/components/site-header";
import { getParticipantByToken } from "@/lib/groups";

export const dynamic = "force-dynamic";

export default async function GiftPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let data: Awaited<ReturnType<typeof getParticipantByToken>> = null;
  let loadFailed = false;
  try {
    data = await getParticipantByToken(token);
  } catch {
    loadFailed = true;
  }
  return (
    <PageShell>
      <Snow />
      {loadFailed ? (
        <section className="expired-card">
          <span className="eyebrow">A little pause</span>
          <h1>We couldn&apos;t load your gift page.</h1>
          <p>Please refresh in a moment. Your match stays safe while we sort things out.</p>
        </section>
      ) : data ? (
        <ParticipantGiftPage token={token} data={data} />
      ) : (
        <section className="expired-card">
          <span className="eyebrow">Private gift page</span>
          <h1>This private link is <span>expired.</span></h1>
          <p>Ask your host to resend your private link. We won&apos;t reveal whether an email address is in the group.</p>
          <Link className="button button-secondary" href="/">Back home</Link>
        </section>
      )}
    </PageShell>
  );
}
