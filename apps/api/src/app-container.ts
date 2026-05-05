import { createAuthUseCases, type AuthUseCases } from "./application";
import type { UserRepository, PasswordHasher, VerificationTokenRepository, PasswordResetTokenRepository, EmailSender } from "./domain/ports";
import { buildInMemoryContainer } from "./infrastructure/container";

export type AppContainer = {
  auth: AuthUseCases;
};

export function buildInMemoryContainer(): AppContainer {
  const container = buildInMemoryAuthContainer();
  return { auth: createAuthUseCases(container) };
}

export function buildProductionContainer(): AppContainer {
  throw new Error("Production container requires Drizzle implementation");
}

function buildInMemoryAuthContainer(): {
  repo: UserRepository;
  hasher: PasswordHasher;
  verificationTokens: VerificationTokenRepository;
  passwordResetTokens: PasswordResetTokenRepository;
  email: EmailSender;
} {
  return {
    repo: new InMemoryUserRepository(),
    hasher: new PlainPasswordHasher(),
    verificationTokens: new InMemoryVerificationTokenRepository(),
    passwordResetTokens: new InMemoryPasswordResetTokenRepository(),
    email: new ConsoleEmailSender(),
  };
}

class PlainPasswordHasher implements PasswordHasher {
  async hash(plaintext: string): Promise<string> {
    return `plain:${plaintext}`;
  }
  async verify(plaintext: string, hash: string): Promise<boolean> {
    return hash === `plain:${plaintext}`;
  }
}

class ConsoleEmailSender implements EmailSender {
  async sendVerificationEmail(input: { to: string; name: string | null; verificationUrl: string }): Promise<void> {
    console.log(`[EMAIL] Verification to ${input.to}: ${input.verificationUrl}`);
  }
  async sendPasswordResetEmail(input: { to: string; name: string | null; resetUrl: string }): Promise<void> {
    console.log(`[EMAIL] Password reset to ${input.to}: ${input.resetUrl}`);
  }
}

import { User as UserEntity } from "./domain/User";
import type { User } from "./domain/User";

class InMemoryUserRepository implements UserRepository {
  private users = new Map<string, User>();

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }
  async findByEmail(email: string): Promise<User | null> {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }
  async findByUsername(username: string): Promise<User | null> {
    return [...this.users.values()].find((u) => u.username === username) ?? null;
  }
  async create(input: { email: string; name: string | null; username: string | null; passwordHash: string; emailVerifiedAt: Date | null }): Promise<User> {
    const user = UserEntity.create({
      id: crypto.randomUUID(),
      email: input.email,
      name: input.name,
      username: input.username,
      role: "user",
      passwordHash: input.passwordHash,
      emailVerifiedAt: input.emailVerifiedAt,
      createdAt: new Date(),
    });
    this.users.set(user.id, user);
    return user;
  }
  async markEmailVerified(id: string): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    return UserEntity.create({ ...user, emailVerifiedAt: new Date() } as any);
  }
  async updatePassword(id: string, passwordHash: string): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    return UserEntity.create({ ...user, passwordHash } as any);
  }
  async updateProfile(id: string, patch: { name?: string | null }): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    return UserEntity.create({ ...user, name: patch.name ?? user.name } as any);
  }
  async softDelete(_id: string): Promise<void> {}
}

class InMemoryVerificationTokenRepository implements VerificationTokenRepository {
  private tokens = new Map<string, { identifier: string; expiresAt: Date }>();

  async create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void> {
    this.tokens.set(input.token, { identifier: input.identifier, expiresAt: input.expiresAt });
  }
  async findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null> {
    return this.tokens.get(token) ?? null;
  }
  async deleteAllForIdentifier(identifier: string): Promise<void> {
    for (const [token, data] of this.tokens) {
      if (data.identifier === identifier) this.tokens.delete(token);
    }
  }
}

class InMemoryPasswordResetTokenRepository implements PasswordResetTokenRepository {
  private tokens = new Map<string, { identifier: string; expiresAt: Date }>();

  async create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void> {
    this.tokens.set(input.token, { identifier: input.identifier, expiresAt: input.expiresAt });
  }
  async findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null> {
    return this.tokens.get(token) ?? null;
  }
  async deleteAllForIdentifier(identifier: string): Promise<void> {
    for (const [token, data] of this.tokens) {
      if (data.identifier === identifier) this.tokens.delete(token);
    }
  }
}