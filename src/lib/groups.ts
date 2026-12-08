import "server-only";
import { hashToken } from "@/lib/security";
import { supabaseAdmin } from "@/lib/supabase";

export type SantaGroup = {
  id: string;
  name: string;
  host_name: string;
  host_email: string;
  management_token_hash: string;
  spending_limit: number | null;
  currency: string;
  draw_date: string | null;
  message: string | null;
  joining_open: boolean;
  draw_complete: boolean;
};

export type Participant = {
  id: string;
  group_id: string;
  name: string;
  email: string;
  wishlist: string | null;
  access_token_hash: string;
};

export function hostParticipantView(
  participants: Array<Pick<Participant, "id" | "name" | "email"> & { created_at: string }>,
) {
  return participants.map(({ id, name, email, created_at }) => ({
    id,
    name,
    email,
    created_at,
  }));
}

export async function getGroupByManagementToken(token: string) {
  const { data, error } = await supabaseAdmin()
    .from("secret_santa_groups")
    .select("*")
    .eq("management_token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw error;
  return (data as SantaGroup | null) ?? null;
}

export async function getParticipantByToken(token: string) {
  const client = supabaseAdmin();
  const { data: participant, error } = await client
    .from("secret_santa_participants")
    .select("id,group_id,name,email,wishlist,access_token_hash")
    .eq("access_token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw error;
  if (!participant) return null;

  const { data: group, error: groupError } = await client
    .from("secret_santa_groups")
    .select("name,spending_limit,currency,draw_date,draw_complete,message")
    .eq("id", participant.group_id)
    .maybeSingle();
  if (groupError) throw groupError;
  if (!group) return null;

  let recipient: { name: string; wishlist: string | null } | null = null;
  if (group.draw_complete) {
    const { data: assignment, error: assignmentError } = await client
      .from("secret_santa_assignments")
      .select("recipient_id")
      .eq("group_id", participant.group_id)
      .eq("giver_id", participant.id)
      .maybeSingle();
    if (assignmentError) throw assignmentError;
    if (assignment) {
      const { data: recipientData, error: recipientError } = await client
        .from("secret_santa_participants")
        .select("name,wishlist")
        .eq("id", assignment.recipient_id)
        .eq("group_id", participant.group_id)
        .maybeSingle();
      if (recipientError) throw recipientError;
      recipient = recipientData
        ? { name: recipientData.name, wishlist: recipientData.wishlist }
        : null;
    }
  }

  return {
    participant: {
      id: participant.id,
      name: participant.name,
      wishlist: participant.wishlist,
    },
    group: {
      name: group.name,
      spendingLimit: group.spending_limit,
      currency: group.currency,
      drawDate: group.draw_date,
      drawComplete: group.draw_complete,
      message: group.message,
    },
    recipient,
  };
}

export async function consumeRateLimit(bucket: string, limit: number, windowSeconds: number) {
  const { data, error } = await supabaseAdmin().rpc("consume_secret_santa_rate_limit", {
    p_bucket_key: hashToken(bucket),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw error;
  return data === true;
}

export async function getPublicGroup(id: string) {
  const { data, error } = await supabaseAdmin()
    .from("secret_santa_groups")
    .select("id,name,spending_limit,currency,draw_date,message,joining_open,draw_complete")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
