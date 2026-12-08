import { headers } from "next/headers";

export async function requestAddress() {
  const requestHeaders = await headers();
  return (
    requestHeaders.get("x-real-ip") ??
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export async function limitOrThrow(bucket: string, limit: number, windowSeconds: number) {
  const { consumeRateLimit } = await import("@/lib/groups");
  const allowed = await consumeRateLimit(bucket, limit, windowSeconds);
  if (!allowed) {
    const { AppError } = await import("@/lib/errors");
    throw new AppError("You've been moving quickly! Please wait a little and try again.", 429);
  }
}

export async function parseJson<T>(request: Request, schema: { safeParse: (input: unknown) => { success: boolean; data?: T; error?: { issues: Array<{ message: string }> } } }): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new (await import("@/lib/errors")).AppError("Please check the form and try again.", 400);
  }
  const result = schema.safeParse(body);
  if (!result.success || result.data === undefined) {
    throw new (await import("@/lib/errors")).AppError(
      result.error?.issues[0]?.message ?? "Please check the form and try again.",
      400,
    );
  }
  return result.data;
}

export function routeToken(context: { params: Promise<{ token: string }> }) {
  return context.params.then(({ token }) => token);
}
