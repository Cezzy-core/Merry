import { AppError, errorResponse } from "@/lib/errors";
import { getGroupByManagementToken } from "@/lib/groups";
import { routeToken } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase";

export async function PATCH(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const token = await routeToken(context);
    const group = await getGroupByManagementToken(token);
    if (!group) throw new AppError("This management link is invalid or has expired.", 404);
    if (group.draw_complete) throw new AppError("Joining is locked after the draw.", 409);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError("Please check your selection and try again.", 400);
    }
    if (typeof body !== "object" || body === null || !("joiningOpen" in body) || typeof body.joiningOpen !== "boolean") {
      throw new AppError("Please choose whether joining should be open or closed.", 400);
    }
    const { data, error } = await supabaseAdmin()
      .from("secret_santa_groups")
      .update({ joining_open: body.joiningOpen })
      .eq("id", group.id)
      .eq("draw_complete", false)
      .select("id");
    if (error) throw error;
    if (!data?.length) throw new AppError("Joining is locked after the draw.", 409);
    return Response.json({ message: body.joiningOpen ? "Joining is open." : "Joining is closed." });
  } catch (error) {
    return errorResponse(error);
  }
}
