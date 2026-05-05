import type { User } from "./User";

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(input: { email: string; name: string | null; username: string | null; passwordHash: string; emailVerifiedAt: Date | null }): Promise<User>;
  markEmailVerified(id: string): Promise<User>;
  updatePassword(id: string, passwordHash: string): Promise<User>;
  updateProfile(id: string, patch: { name?: string | null }): Promise<User>;
  softDelete(id: string): Promise<void>;
}

export interface PasswordHasher {
  hash(plaintext: string): Promise<string>;
  verify(plaintext: string, hash: string): Promise<boolean>;
}

export interface VerificationTokenRepository {
  create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void>;
  findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null>;
  deleteAllForIdentifier(identifier: string): Promise<void>;
}

export interface PasswordResetTokenRepository {
  create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void>;
  findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null>;
  deleteAllForIdentifier(identifier: string): Promise<void>;
}

export interface EmailSender {
  sendVerificationEmail(input: { to: string; name: string | null; verificationUrl: string }): Promise<void>;
  sendPasswordResetEmail(input: { to: string; name: string | null; resetUrl: string }): Promise<void>;
}