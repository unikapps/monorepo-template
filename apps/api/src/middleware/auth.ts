import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { type TokenClaims, verifyToken } from "../lib/jwt";

declare module "hono" {
  interface ContextVariableMap {
    user: TokenClaims;
  }
}

export const authMiddleware: MiddlewareHandler = async (c, next) => {
  let token: string | undefined;

  const header = c.req.header("authorization") ?? "";
  const [scheme, bearerToken] = header.split(" ");
  if (scheme?.toLowerCase() === "bearer" && bearerToken) {
    token = bearerToken;
  }

  if (!token) {
    token = getCookie(c, "session");
  }

  if (!token) {
    throw new HTTPException(401, { message: "Missing authentication" });
  }

  try {
    const claims = await verifyToken(token);
    c.set("user", claims);
  } catch {
    throw new HTTPException(401, { message: "Invalid or expired token" });
  }
  await next();
};

export const adminOnly: MiddlewareHandler = async (c, next) => {
  const user = c.get("user");
  if (user?.role !== "admin") {
    throw new HTTPException(403, { message: "Admin role required" });
  }
  await next();
};