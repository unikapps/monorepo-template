import { jwtVerify, SignJWT } from "jose";
import { config } from "./config";

const issuer = "<%= org %>-api";
const audience = "<%= org %>-clients";

export type TokenClaims = {
  sub: string;
  email: string;
  role: "user" | "admin";
};

function secret(): Uint8Array {
  return new TextEncoder().encode(config.JWT_SECRET);
}

export async function signToken(claims: TokenClaims, ttl = "24h"): Promise<string> {
  return new SignJWT({ email: claims.email, role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret());
}

export async function verifyToken(token: string): Promise<TokenClaims> {
  const { payload } = await jwtVerify(token, secret(), { issuer, audience });
  if (typeof payload.sub !== "string") {
    throw new Error("token: missing sub");
  }
  if (typeof payload.email !== "string") {
    throw new Error("token: missing email");
  }
  const role = payload.role === "admin" ? "admin" : "user";
  return { sub: payload.sub, email: payload.email, role };
}