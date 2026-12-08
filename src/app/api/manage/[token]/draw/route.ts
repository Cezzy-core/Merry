import { NextRequest } from "next/server";
import { sendMatchReadyEmail } from "@/lib/email";
import { AppError, errorResponse } from "@/lib/errors";
import { getGroupByManagementToken } from "@/lib/groups";
import { limitOrThrow, requestAddress, routeToken } from "@/lib/http";
import { appUrl, supabaseAdmin } from "@/lib/supabase";
import { hashToken, makeDraw, newToken } from "@/lib/security";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    const address = await requestAddress();
    await limitOrThrow(`draw:${group.id}:${address}`, 3, 3600);
    if (group.draw_complete) throw new AppError("The names have already been drawn.", 409);

    const client = supabaseAdmin();
    const { data: participants, error: participantError } = await client
      .from("secret_santa_participants")
      .select("id,name,email")
      .eq("group_id", group.id);
    if (participantError) throw participantError;
    if (!participants) throw new Error("Participant query returned no result.");
    const pairs = makeDraw(participants);
    const deliveries = participants.map((participant) => ({
      participant,
      privateToken: newToken(),
    }));
    const { error: drawError } = await client.rpc("complete_secret_santa_draw", {
      p_group_id: group.id,
      p_pairs: pairs,
      p_token_hashes: deliveries.map(({ participant, privateToken }) => ({
        participant_id: participant.id,
        access_token_hash: hashToken(privateToken),
      })),
    });
    if (drawError) {
      if (drawError.message.includes("DRAW_ALREADY_COMPLETE")) {
        throw new AppError("The names have already been drawn.", 409);
      }
      if (drawError.message.includes("NOT_ENOUGH_PARTICIPANTS")) {
        throw new AppError("Add at least 3 people before drawing names.", 400);
      }
      if (drawError.message.includes("JOINING_CLOSED")) {
        throw new AppError("Open joining again before drawing names.", 409);
      }
      if (drawError.message.includes("INVALID_DRAW")) {
        throw new AppError("The participant list changed while we were preparing the draw. Refresh and try again.", 409);
      }
      throw drawError;
    }

    const mailResults = await Promise.all(
      deliveries.map(async ({ participant, privateToken }) => {
        try {
          await sendMatchReadyEmail(
            participant.name,
            participant.email,
            group.name,
            `${appUrl()}/gift/${privateToken}`,
          );
          return true;
        } catch {
          console.error("Match-ready email delivery failed.");
          return false;
        }
      }),
    );
    return Response.json({
      message: "The draw is complete. Everyone's private match page is ready.",
      emailFailures: mailResults.filter((sent) => !sent).length,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
