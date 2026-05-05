import { createBiokitClient } from "@<%= org %>/api-client-ts";
import { auth } from "@/auth";

export const api = createBiokitClient({
  baseUrl: process.env.BIOKIT_API_URL || "http://localhost:3001",
});

export async function apiForUser() {
  const session = await auth();
  const apiToken = (session as any)?.apiToken;
  return createBiokitClient({
    baseUrl: process.env.BIOKIT_API_URL || "http://localhost:3001",
    headers: { authorization: `Bearer ${apiToken}` },
  });
}