import { AppError, errorResponse } from "@/lib/errors";
import { getGroupByManagementToken } from "@/lib/groups";
import { routeToken } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ token: string; participantId: string }> },
) {
  try {
    const { participantId } = await context.params;
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    if (group.draw_complete) throw new AppError("Participants are locked after the draw.", 409);
    const { data: removed, error } = await supabaseAdmin().rpc("remove_secret_santa_participant", {
      p_group_id: group.id,
      p_participant_id: participantId,
    });
    if (error) {
      if (error.message.includes("DRAW_ALREADY_COMPLETE")) {
        throw new AppError("Participants are locked after the draw.", 409);
      }
      throw error;
    }
    if (removed !== true) throw new AppError("That participant could not be found.", 404);
    return Response.json({ message: "Participant removed." });
  } catch (error) {
    return errorResponse(error);
  }
}
