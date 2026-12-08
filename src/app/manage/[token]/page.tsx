import Link from "next/link";
import { ManagementDashboard } from "@/components/management-dashboard";
import { Snow } from "@/components/snow";
import { PageShell } from "@/components/site-header";
import { getGroupByManagementToken, hostParticipantView } from "@/lib/groups";
import { appUrl, supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let initialData: {
    group: {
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
    participants: ReturnType<typeof hostParticipantView>;
  } | null = null;
  let loadFailed = false;
  try {
    const group = await getGroupByManagementToken(token);
    if (group) {
      const { data: participants, error } = await supabaseAdmin()
        .from("secret_santa_participants")
        .select("id,name,email,created_at")
        .eq("group_id", group.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      initialData = {
        group: {
          id: group.id,
          name: group.name,
          hostName: group.host_name,
          spendingLimit: group.spending_limit,
          currency: group.currency,
          drawDate: group.draw_date,
          message: group.message,
          joiningOpen: group.joining_open,
          drawComplete: group.draw_complete,
        },
        participants: hostParticipantView(participants ?? []),
      };
    }
  } catch {
    loadFailed = true;
  }
  return (
    <PageShell>
      <Snow />
      {loadFailed ? (
        <section className="expired-card">
          <span className="eyebrow">A little pause</span>
          <h1>We couldn&apos;t load your group.</h1>
          <p>Please refresh in a moment. Your private management link is still safe.</p>
        </section>
      ) : initialData ? (
        <ManagementDashboard token={token} origin={appUrl()} initialData={initialData} />
      ) : (
        <section className="expired-card">
          <span className="eyebrow">Private host page</span>
          <h1>This management link is <span>expired.</span></h1>
          <p>Check that you opened the latest link from your email, or create a new group.</p>
          <Link className="button button-secondary" href="/">Back home</Link>
        </section>
      )}
    </PageShell>
  );
}
