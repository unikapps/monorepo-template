import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createBiokitClient } from "@<%= org %>/api-client-ts";

declare module "next-auth/jwt" {
  interface JWT {
    apiToken?: string;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const api = createBiokitClient({
          baseUrl: process.env.BIOKIT_API_URL || "http://localhost:3001",
        });
        const { data, error } = await api.POST("/auth/login", {
          body: { email: credentials?.email, password: credentials?.password },
        });
        if (error) return null;
        return { id: data.user.id, email: data.user.email, name: data.user.name, apiToken: data.token };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.apiToken = (user as any).apiToken;
      return token;
    },
    async session({ session, token }) {
      session.user = { ...session.user, apiToken: token.apiToken };
      return session;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
};