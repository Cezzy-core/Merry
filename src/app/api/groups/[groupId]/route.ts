import { getPublicGroup } from "@/lib/groups";
import { AppError, errorResponse } from "@/lib/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ groupId: string }> },
) {
  try {
    const { groupId } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(groupId)) throw new AppError("This group link isn't valid.", 404);
    const group = await getPublicGroup(groupId);
    if (!group || group.draw_complete) throw new AppError("This group link has expired.", 404);
    return Response.json({ group });
  } catch (error) {
    return errorResponse(error);
  }
}
