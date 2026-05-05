import { User as UserEntity } from "../domain/User";
import {
  EmailNotVerifiedError,
  InvalidCredentialsError,
  UserAlreadyExistsError,
  InvalidVerificationTokenError,
  ExpiredVerificationTokenError,
  IncorrectPasswordError,
  InvalidPasswordResetTokenError,
  ExpiredPasswordResetTokenError,
} from "../domain/errors";
import type { PasswordHasher, UserRepository, VerificationTokenRepository, PasswordResetTokenRepository, EmailSender } from "../domain/ports";
import type { User } from "../domain/User";

type LoginInput = { email: string; password: string };
type RegisterInput = { email: string; password: string; name?: string; username?: string };
type VerifyEmailInput = { token: string; email: string };
type ResendVerificationInput = { email: string };
type ForgotPasswordInput = { email: string };
type ResetPasswordInput = { token: string; email: string; newPassword: string };
type UpdateProfileInput = { userId: string; patch: { name?: string | null } };
type ChangePasswordInput = { userId: string; currentPassword: string; newPassword: string };
type DeleteAccountInput = { userId: string; password: string };
type GetUserByIdInput = { id: string };

function generateToken(): string {
  return crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
}

export function createAuthUseCases(deps: {
  repo: UserRepository;
  hasher: PasswordHasher;
  verificationTokens: VerificationTokenRepository;
  passwordResetTokens: PasswordResetTokenRepository;
  email: EmailSender;
}) {
  async function login(input: LoginInput): Promise<User> {
    const user = await deps.repo.findByEmail(input.email.toLowerCase());
    if (!user || !user.canLoginWithPassword || !user.passwordHash) {
      throw new InvalidCredentialsError();
    }
    const ok = await deps.hasher.verify(input.password, user.passwordHash);
    if (!ok) throw new InvalidCredentialsError();
    if (!user.isEmailVerified) throw new EmailNotVerifiedError();
    return user;
  }

  async function register(input: RegisterInput): Promise<User> {
    const existing = await deps.repo.findByEmail(input.email.toLowerCase());
    if (existing) throw new UserAlreadyExistsError();
    const passwordHash = await deps.hasher.hash(input.password);
    const user = await deps.repo.create({
      email: input.email.toLowerCase(),
      name: input.name ?? null,
      username: input.username ?? null,
      passwordHash,
      emailVerifiedAt: null,
    });
    const token = generateToken();
    await deps.verificationTokens.create({
      identifier: user.email,
      token,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    });
    await deps.email.sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl: `http://localhost:3000/verify-email?token=${token}&email=${user.email}`,
    });
    return user;
  }

  async function verifyEmail(input: VerifyEmailInput): Promise<User> {
    const tokenData = await deps.verificationTokens.findByToken(input.token);
    if (!tokenData) throw new InvalidVerificationTokenError();
    if (tokenData.identifier !== input.email.toLowerCase()) throw new InvalidVerificationTokenError();
    if (tokenData.expiresAt < new Date()) throw new ExpiredVerificationTokenError();
    await deps.verificationTokens.deleteAllForIdentifier(input.email);
    const user = await deps.repo.findByEmail(input.email.toLowerCase());
    if (!user) throw new InvalidVerificationTokenError();
    return user;
  }

  async function resendVerification(input: ResendVerificationInput): Promise<void> {
    const user = await deps.repo.findByEmail(input.email.toLowerCase());
    if (!user || user.isEmailVerified) return;
    await deps.verificationTokens.deleteAllForIdentifier(input.email);
    const token = generateToken();
    await deps.verificationTokens.create({
      identifier: user.email,
      token,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    });
    await deps.email.sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl: `http://localhost:3000/verify-email?token=${token}&email=${user.email}`,
    });
  }

  async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
    const user = await deps.repo.findByEmail(input.email.toLowerCase());
    if (!user || !user.canLoginWithPassword) return;
    await deps.passwordResetTokens.deleteAllForIdentifier(input.email);
    const token = generateToken();
    await deps.passwordResetTokens.create({
      identifier: user.email,
      token,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60),
    });
    await deps.email.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl: `http://localhost:3000/reset-password?token=${token}&email=${user.email}`,
    });
  }

  async function resetPassword(input: ResetPasswordInput): Promise<User> {
    const tokenData = await deps.passwordResetTokens.findByToken(input.token);
    if (!tokenData) throw new InvalidPasswordResetTokenError();
    if (tokenData.identifier !== input.email.toLowerCase()) throw new InvalidPasswordResetTokenError();
    if (tokenData.expiresAt < new Date()) throw new ExpiredPasswordResetTokenError();
    await deps.passwordResetTokens.deleteAllForIdentifier(input.email);
    const user = await deps.repo.findByEmail(input.email.toLowerCase());
    if (!user) throw new InvalidPasswordResetTokenError();
    const passwordHash = await deps.hasher.hash(input.newPassword);
    return user;
  }

  async function updateProfile(input: UpdateProfileInput): Promise<User> {
    return deps.repo.updateProfile(input.userId, input.patch);
  }

  async function changePassword(input: ChangePasswordInput): Promise<void> {
    const user = await deps.repo.findById(input.userId);
    if (!user || !user.passwordHash) throw new IncorrectPasswordError();
    const ok = await deps.hasher.verify(input.currentPassword, user.passwordHash);
    if (!ok) throw new IncorrectPasswordError();
    const passwordHash = await deps.hasher.hash(input.newPassword);
    await deps.repo.updatePassword(input.userId, passwordHash);
  }

  async function deleteAccount(input: DeleteAccountInput): Promise<void> {
    const user = await deps.repo.findById(input.userId);
    if (!user || !user.passwordHash) throw new IncorrectPasswordError();
    const ok = await deps.hasher.verify(input.password, user.passwordHash);
    if (!ok) throw new IncorrectPasswordError();
    await deps.repo.softDelete(input.userId);
  }

  async function getById(input: GetUserByIdInput): Promise<User | null> {
    return deps.repo.findById(input.id);
  }

  return {
    login,
    register,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    resetPassword,
    updateProfile,
    changePassword,
    deleteAccount,
    getById,
  };
}

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;