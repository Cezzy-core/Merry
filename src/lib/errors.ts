export class AppError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("Request failed.");
  return Response.json(
    { error: "A little holiday hiccup happened. Please try again." },
    { status: 500 },
  );
}
