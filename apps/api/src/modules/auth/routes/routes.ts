import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { setCookie } from "hono/cookie";
import { signToken } from "../../../lib/jwt";
import { authMiddleware } from "../../../middleware/auth";
import type { User } from "../domain/User";
import type { AuthContainer } from "../infrastructure/container";
import {
  AuthResultSchema,
  ChangePasswordInputSchema,
  DeleteAccountInputSchema,
  ErrorSchema,
  ForgotPasswordInputSchema,
  LoginInputSchema,
  MeResponseSchema,
  OkResponseSchema,
  RegisterInputSchema,
  RegisterResultSchema,
  ResendVerificationInputSchema,
  ResetPasswordInputSchema,
  UpdateProfileInputSchema,
  VerifyEmailInputSchema,
  VerifyEmailResultSchema,
} from "./schemas";

async function issue(user: User) {
  const token = await signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  return { user: user.toPublic(), token };
}

const loginRoute = createRoute({
  method: "post",
  path: "/auth/login",
  tags: ["auth"],
  summary: "Exchange email + password for a JWT",
  request: {
    body: { content: { "application/json": { schema: LoginInputSchema } } },
  },
  responses: {
    200: { description: "Authenticated", content: { "application/json": { schema: AuthResultSchema } } },
    401: { description: "Invalid credentials", content: { "application/json": { schema: ErrorSchema } } },
  },
});

const registerRoute = createRoute({
  method: "post",
  path: "/auth/register",
  tags: ["auth"],
  summary: "Create an unverified account",
  request: {
    body: { content: { "application/json": { schema: RegisterInputSchema } } },
  },
  responses: {
    201: { description: "Created", content: { "application/json": { schema: RegisterResultSchema } } },
    409: { description: "Email exists", content: { "application/json": { schema: ErrorSchema } } },
  },
});

const verifyEmailRoute = createRoute({
  method: "post",
  path: "/auth/verify-email",
  tags: ["auth"],
  summary: "Verify email with token",
  request: {
    body: { content: { "application/json": { schema: VerifyEmailInputSchema } } },
  },
  responses: {
    200: { description: "Verified", content: { "application/json": { schema: VerifyEmailResultSchema } } },
    422: { description: "Invalid token", content: { "application/json": { schema: ErrorSchema } } },
  },
});

const resendVerificationRoute = createRoute({
  method: "post",
  path: "/auth/resend-verification",
  tags: ["auth"],
  summary: "Resend verification email",
  request: {
    body: { content: { "application/json": { schema: ResendVerificationInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: OkResponseSchema } } },
  },
});

const forgotPasswordRoute = createRoute({
  method: "post",
  path: "/auth/forgot-password",
  tags: ["auth"],
  summary: "Request password reset",
  request: {
    body: { content: { "application/json": { schema: ForgotPasswordInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: OkResponseSchema } } },
  },
});

const resetPasswordRoute = createRoute({
  method: "post",
  path: "/auth/reset-password",
  tags: ["auth"],
  summary: "Reset password with token",
  request: {
    body: { content: { "application/json": { schema: ResetPasswordInputSchema } } },
  },
  responses: {
    200: { description: "Reset", content: { "application/json": { schema: VerifyEmailResultSchema } } },
    422: { description: "Invalid token", content: { "application/json": { schema: ErrorSchema } } },
  },
});

const updateProfileRoute = createRoute({
  method: "patch",
  path: "/auth/me",
  tags: ["auth"],
  summary: "Update profile",
  security: [{ bearerAuth: [] }],
  middleware: [authMiddleware] as const,
  request: {
    body: { content: { "application/json": { schema: UpdateProfileInputSchema } } },
  },
  responses: {
    200: { description: "Updated", content: { "application/json": { schema: MeResponseSchema } } },
  },
});

const meRoute = createRoute({
  method: "get",
  path: "/auth/me",
  tags: ["auth"],
  summary: "Get current user",
  security: [{ bearerAuth: [] }],
  middleware: [authMiddleware] as const,
  responses: {
    200: { description: "User", content: { "application/json": { schema: MeResponseSchema } } },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorSchema } } },
  },
});

const changePasswordRoute = createRoute({
  method: "post",
  path: "/auth/change-password",
  tags: ["auth"],
  summary: "Change password",
  security: [{ bearerAuth: [] }],
  middleware: [authMiddleware] as const,
  request: {
    body: { content: { "application/json": { schema: ChangePasswordInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: { "application/json": { schema: OkResponseSchema } } },
  },
});

const deleteAccountRoute = createRoute({
  method: "delete",
  path: "/auth/me",
  tags: ["auth"],
  summary: "Delete account",
  security: [{ bearerAuth: [] }],
  middleware: [authMiddleware] as const,
  request: {
    body: { content: { "application/json": { schema: DeleteAccountInputSchema } } },
  },
  responses: {
    200: { description: "Deleted", content: { "application/json": { schema: OkResponseSchema } } },
  },
});

export function registerAuthRoutes(app: OpenAPIHono, useCases: AuthContainer): OpenAPIHono {
  app.openapi(loginRoute, async (c) => {
    const input = c.req.valid("json");
    const user = await useCases.login(input);
    const { token, ...rest } = await issue(user);
    setCookie(c, "session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "Lax", path: "/", maxAge: 60 * 60 * 24 });
    return c.json({ ...rest, token }, 200);
  });

  app.openapi(registerRoute, async (c) => {
    const input = c.req.valid("json");
    const user = await useCases.register(input);
    return c.json({ user: user.toPublic(), message: "Verification email sent" }, 201);
  });

  app.openapi(verifyEmailRoute, async (c) => {
    const input = c.req.valid("json");
    const user = await useCases.verifyEmail(input);
    return c.json({ user: user.toPublic() }, 200);
  });

  app.openapi(resendVerificationRoute, async (c) => {
    const input = c.req.valid("json");
    await useCases.resendVerification(input);
    return c.json({ ok: true as const }, 200);
  });

  app.openapi(forgotPasswordRoute, async (c) => {
    const input = c.req.valid("json");
    await useCases.requestPasswordReset(input);
    return c.json({ ok: true as const }, 200);
  });

  app.openapi(resetPasswordRoute, async (c) => {
    const input = c.req.valid("json");
    const user = await useCases.resetPassword(input);
    return c.json({ user: user.toPublic() }, 200);
  });

  app.openapi(updateProfileRoute, async (c) => {
    const claims = c.get("user");
    const patch = c.req.valid("json");
    const user = await useCases.updateProfile({ userId: claims.sub, patch });
    return c.json({ user: user.toPublic() }, 200);
  });

  app.openapi(changePasswordRoute, async (c) => {
    const claims = c.get("user");
    const { currentPassword, newPassword } = c.req.valid("json");
    await useCases.changePassword({ userId: claims.sub, currentPassword, newPassword });
    return c.json({ ok: true as const }, 200);
  });

  app.openapi(deleteAccountRoute, async (c) => {
    const claims = c.get("user");
    const { password } = c.req.valid("json");
    await useCases.deleteAccount({ userId: claims.sub, password });
    return c.json({ ok: true as const }, 200);
  });

  app.openapi(meRoute, async (c) => {
    const claims = c.get("user");
    const user = await useCases.getById({ id: claims.sub });
    return c.json({ user: user.toPublic() }, 200);
  });

  return app;
}