import { NextRequest } from "next/server";
import { sendMatchReadyEmail, sendParticipantLinkEmail } from "@/lib/email";
import { AppError, errorResponse } from "@/lib/errors";
import { getGroupByManagementToken } from "@/lib/groups";
import { limitOrThrow, requestAddress, routeToken } from "@/lib/http";
import { appUrl, supabaseAdmin } from "@/lib/supabase";
import { hashToken, newToken } from "@/lib/security";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string; participantId: string }> },
) {
  try {
    const { participantId } = await context.params;
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    const address = await requestAddress();
    await limitOrThrow(`resend:${group.id}:${address}`, 8, 3600);
    const client = supabaseAdmin();
    const { data: participant, error } = await client
      .from("secret_santa_participants")
      .select("id,name,email")
      .eq("id", participantId)
      .eq("group_id", group.id)
      .maybeSingle();
    if (error) throw error;
    if (!participant) throw new AppError("That participant could not be found.", 404);

    const privateToken = newToken();
    const { data: drawComplete, error: rotateError } = await client.rpc(
      "rotate_secret_santa_participant_token",
      {
        p_group_id: group.id,
        p_participant_id: participantId,
        p_access_token_hash: hashToken(privateToken),
      },
    );
    if (rotateError) {
      if (rotateError.message.includes("GROUP_NOT_FOUND")) {
        throw new AppError("This management link is invalid or has expired.", 404);
      }
      if (rotateError.message.includes("PARTICIPANT_NOT_FOUND")) {
        throw new AppError("That participant could not be found.", 404);
      }
      throw rotateError;
    }
    if (typeof drawComplete !== "boolean") {
      throw new Error("Participant link rotation returned an invalid group state.");
    }
    const privateLink = `${appUrl()}/gift/${privateToken}`;
    if (drawComplete === true) {
      await sendMatchReadyEmail(participant.name, participant.email, group.name, privateLink);
      return Response.json({ message: "A fresh match link has been emailed." });
    }
    await sendParticipantLinkEmail(participant.name, participant.email, group.name, privateLink);
    return Response.json({ message: "A fresh private link has been emailed." });
  } catch (error) {
    if (!(error instanceof AppError)) console.error("Participant link email delivery failed.");
    return errorResponse(error);
  }
}
