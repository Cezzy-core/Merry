import { NextRequest } from "next/server";
import { AppError, errorResponse } from "@/lib/errors";
import { getParticipantByToken } from "@/lib/groups";
import { parseJson, routeToken } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase";
import { hashToken } from "@/lib/security";
import { wishlistSchema } from "@/lib/validation";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const token = await routeToken(context);
    const data = await getParticipantByToken(token);
    if (!data) throw new AppError("This private link is invalid or has expired.", 404);
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const token = await routeToken(context);
    const data = await getParticipantByToken(token);
    if (!data) throw new AppError("This private link is invalid or has expired.", 404);
    if (data.group.drawComplete) throw new AppError("Wishlists are locked after the draw.", 409);
    const input = await parseJson(request, wishlistSchema);
    const { data: updated, error } = await supabaseAdmin().rpc("update_secret_santa_wishlist", {
      p_access_token_hash: hashToken(token),
      p_wishlist: input.wishlist,
    });
    if (error) {
      if (error.message.includes("WISHLIST_LOCKED")) {
        throw new AppError("Wishlists are locked after the draw.", 409);
      }
      throw error;
    }
    if (updated !== true) throw new AppError("This private link is invalid or has expired.", 404);
    return Response.json({ message: "Your wishlist has been saved." });
  } catch (error) {
    return errorResponse(error);
  }
}
