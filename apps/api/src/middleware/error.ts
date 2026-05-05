import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";

type ErrorBody = {
  code: string;
  message: string;
  details?: unknown;
};

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof HTTPException) {
    const body: ErrorBody = {
      code: `http.${err.status}`,
      message: err.message,
    };
    return c.json(body, err.status);
  }

  if (err instanceof ZodError) {
    const body: ErrorBody = {
      code: "validation_error",
      message: "Request validation failed",
      details: err.issues,
    };
    return c.json(body, 400);
  }

  if (
    err instanceof Error &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string"
  ) {
    const domainErr = err as { code: string; statusCode?: number };
    const body: ErrorBody = { code: domainErr.code, message: err.message };
    return c.json(body, (domainErr.statusCode ?? 422) as 422);
  }

  console.error("[unhandled]", err);
  const body: ErrorBody = {
    code: "internal_error",
    message: "Internal server error",
  };
  return c.json(body, 500);
};