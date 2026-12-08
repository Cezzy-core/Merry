import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { sendManagementEmail, sendParticipantLinkEmail } from "@/lib/email";
import { appUrl, supabaseAdmin } from "@/lib/supabase";
import { AppError, errorResponse } from "@/lib/errors";
import { limitOrThrow, parseJson, requestAddress } from "@/lib/http";
import { hashToken, newToken } from "@/lib/security";
import { createGroupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const address = await requestAddress();
    await limitOrThrow(`create:${address}`, 5, 3600);
    const input = await parseJson(request, createGroupSchema);
    const groupId = randomUUID();
    const participantId = randomUUID();
    const managementToken = newToken();
    const participantToken = newToken();
    const { data, error } = await supabaseAdmin().rpc("create_secret_santa_group", {
      p_id: groupId,
      p_name: input.name,
      p_host_name: input.hostName,
      p_host_email: input.hostEmail,
      p_management_token_hash: hashToken(managementToken),
      p_spending_limit: input.spendingLimit,
      p_currency: input.currency.toUpperCase(),
      p_draw_date: input.drawDate,
      p_message: input.message,
      p_host_participates: input.hostParticipates,
      p_participant_id: participantId,
      p_participant_token_hash: hashToken(participantToken),
    });
    if (error || data !== groupId) throw error ?? new Error("Group creation did not complete.");

    const managementLink = `${appUrl()}/manage/${managementToken}`;
    const participantLink = `${appUrl()}/gift/${participantToken}`;
    const emailErrors: string[] = [];
    try {
      await sendManagementEmail(input.hostName, input.hostEmail, managementLink);
    } catch {
      console.error("Management email delivery failed.");
      emailErrors.push("management");
    }
    if (input.hostParticipates) {
      try {
        await sendParticipantLinkEmail(input.hostName, input.hostEmail, input.name, participantLink);
      } catch {
        console.error("Participant email delivery failed.");
        emailErrors.push("participant");
      }
    }

    return Response.json({
      groupId,
      joinUrl: `${appUrl()}/join/${groupId}`,
      ...(emailErrors.length
        ? {
            emailWarning:
              "Your group is ready, but one or more emails could not be sent. Save this management link somewhere safe so you can resend them.",
            managementUrl: managementLink,
          }
        : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("duplicate key")) {
      return errorResponse(new AppError("A group with these details could not be created. Please try again.", 409));
    }
    return errorResponse(error);
  }
}
