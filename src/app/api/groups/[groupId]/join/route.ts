import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { sendParticipantLinkEmail } from "@/lib/email";
import { AppError, errorResponse } from "@/lib/errors";
import { limitOrThrow, parseJson, requestAddress } from "@/lib/http";
import { appUrl, supabaseAdmin } from "@/lib/supabase";
import { hashToken, newToken } from "@/lib/security";
import { joinGroupSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ groupId: string }> },
) {
  try {
    const { groupId } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(groupId)) throw new AppError("This group link isn't valid.", 404);
    const address = await requestAddress();
    await limitOrThrow(`join:${groupId}:${address}`, 8, 3600);
    const input = await parseJson(request, joinGroupSchema);
    const client = supabaseAdmin();
    const { data: group, error: groupError } = await client
      .from("secret_santa_groups")
      .select("name,joining_open,draw_complete")
      .eq("id", groupId)
      .maybeSingle();
    if (groupError) throw groupError;
    if (!group || !group.joining_open || group.draw_complete) {
      throw new AppError("Joining is closed for this group.", 410);
    }

    const token = newToken();
    const { data: inserted, error } = await client.rpc("join_secret_santa_group", {
      p_participant_id: randomUUID(),
      p_group_id: groupId,
      p_name: input.name,
      p_email: input.email,
      p_wishlist: input.wishlist,
      p_access_token_hash: hashToken(token),
    });
    if (error) {
      if (error.message.includes("GROUP_FULL")) throw new AppError("This group is full (100 people).", 409);
      if (error.message.includes("JOINING_CLOSED")) throw new AppError("Joining is closed for this group.", 410);
      if (error.message.includes("GROUP_NOT_FOUND")) throw new AppError("This group link has expired.", 404);
      throw error;
    }

    if (inserted === true) {
      try {
        await sendParticipantLinkEmail(
          input.name,
          input.email,
          group.name,
          `${appUrl()}/gift/${token}`,
        );
      } catch {
        console.error("Participant link email delivery failed.");
      }
    }
    return Response.json({
      message: "Thanks! If a private link is available for that address, it will arrive by email shortly.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
