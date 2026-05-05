import { z } from "@hono/zod-openapi";

export const UserSchema = z
  .object({
    id: z.string().openapi({ example: "clxyz0001" }),
    email: z.string().email().openapi({ example: "user@example.com" }),
    name: z.string().nullable(),
    username: z.string().nullable(),
    role: z.enum(["user", "admin"]),
    emailVerifiedAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
  })
  .openapi("User");

export const LoginInputSchema = z
  .object({ email: z.string().email(), password: z.string().min(1) })
  .openapi("LoginInput");

export const RegisterInputSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().optional(),
    username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  })
  .openapi("RegisterInput");

export const VerifyEmailInputSchema = z
  .object({ token: z.string().min(1), email: z.string().email() })
  .openapi("VerifyEmailInput");

export const ResendVerificationInputSchema = z
  .object({ email: z.string().email() })
  .openapi("ResendVerificationInput");

export const ForgotPasswordInputSchema = z
  .object({ email: z.string().email() })
  .openapi("ForgotPasswordInput");

export const ResetPasswordInputSchema = z
  .object({ token: z.string().min(1), email: z.string().email(), newPassword: z.string().min(8) })
  .openapi("ResetPasswordInput");

export const UpdateProfileInputSchema = z
  .object({ name: z.string().max(120).nullable().optional() })
  .openapi("UpdateProfileInput");

export const ChangePasswordInputSchema = z
  .object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) })
  .openapi("ChangePasswordInput");

export const DeleteAccountInputSchema = z
  .object({ password: z.string().min(1) })
  .openapi("DeleteAccountInput");

export const AuthResultSchema = z
  .object({ user: UserSchema, token: z.string() })
  .openapi("AuthResult");

export const RegisterResultSchema = z
  .object({ user: UserSchema, message: z.string() })
  .openapi("RegisterResult");

export const VerifyEmailResultSchema = z
  .object({ user: UserSchema })
  .openapi("VerifyEmailResult");

export const OkResponseSchema = z.object({ ok: z.literal(true) }).openapi("OkResponse");

export const MeResponseSchema = z.object({ user: UserSchema }).openapi("MeResponse");

export const ErrorSchema = z.object({ code: z.string(), message: z.string() }).openapi("Error");