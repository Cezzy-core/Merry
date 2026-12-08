import { NextRequest } from "next/server";
import { AppError, errorResponse } from "@/lib/errors";
import { getGroupByManagementToken, hostParticipantView } from "@/lib/groups";
import { parseJson, routeToken } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase";
import { groupUpdateSchema } from "@/lib/validation";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    const client = supabaseAdmin();
    const { data: participants, error } = await client
      .from("secret_santa_participants")
      .select("id,name,email,created_at")
      .eq("group_id", group.id)
      .order("created_at", { ascending: true });
    if (error) throw error;

    return Response.json(
      {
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
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    if (group.draw_complete) throw new AppError("Group details are locked after the draw.", 409);
    const input = await parseJson(request, groupUpdateSchema);
    const { data, error } = await supabaseAdmin()
      .from("secret_santa_groups")
      .update({
        name: input.name,
        spending_limit: input.spendingLimit,
        currency: input.currency.toUpperCase(),
        draw_date: input.drawDate,
        message: input.message,
      })
      .eq("id", group.id)
      .eq("draw_complete", false)
      .select("id");
    if (error) throw error;
    if (!data?.length) throw new AppError("Group details are locked after the draw.", 409);
    return Response.json({ message: "Group details saved." });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    const { error } = await supabaseAdmin()
      .from("secret_santa_groups")
      .delete()
      .eq("id", group.id);
    if (error) throw error;
    return Response.json({ message: "Group deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}
