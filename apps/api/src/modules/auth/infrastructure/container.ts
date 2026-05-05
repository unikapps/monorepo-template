import { User as UserEntity } from "../domain/User";
import type { UserRepository, PasswordHasher, VerificationTokenRepository, PasswordResetTokenRepository, EmailSender } from "../domain/ports";

export type AuthContainer = {
  repo: UserRepository;
  hasher: PasswordHasher;
  verificationTokens: VerificationTokenRepository;
  passwordResetTokens: PasswordResetTokenRepository;
  email: EmailSender;
};

export function buildInMemoryContainer(): AuthContainer {
  return {
    repo: new InMemoryUserRepository(),
    hasher: new PlainPasswordHasher(),
    verificationTokens: new InMemoryVerificationTokenRepository(),
    passwordResetTokens: new InMemoryPasswordResetTokenRepository(),
    email: new ConsoleEmailSender(),
  };
}

export function buildProductionContainer(): AuthContainer {
  return {
    repo: new DrizzleUserRepository(),
    hasher: new BcryptPasswordHasher(),
    verificationTokens: new DrizzleVerificationTokenRepository(),
    passwordResetTokens: new DrizzlePasswordResetTokenRepository(),
    email: configureEmailSender(),
  };
}

function configureEmailSender() {
  // TODO: Implement Drizzle + Nodemailer adapters
  return new ConsoleEmailSender();
}

class PlainPasswordHasher implements PasswordHasher {
  async hash(plaintext: string): Promise<string> {
    return `plain:${plaintext}`;
  }
  async verify(plaintext: string, hash: string): Promise<boolean> {
    return hash === `plain:${plaintext}`;
  }
}

import bcrypt from "bcryptjs";
class BcryptPasswordHasher implements PasswordHasher {
  async hash(plaintext: string): Promise<string> {
    return bcrypt.hashSync(plaintext, 10);
  }
  async verify(plaintext: string, hash: string): Promise<boolean> {
    return bcrypt.compareSync(plaintext, hash);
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

import type { User } from "../domain/User";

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
    return UserEntity.create({
      ...user,
      emailVerifiedAt: new Date(),
    });
  }
  async updatePassword(id: string, passwordHash: string): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    return UserEntity.create({
      ...user,
      passwordHash,
    });
  }
  async updateProfile(id: string, patch: { name?: string | null }): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    return UserEntity.create({
      ...user,
      name: patch.name ?? user.name,
    });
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

class InMemoryPasswordResetTokenRepository implements VerificationTokenRepository {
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

class DrizzleUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> { throw new Error("Not implemented") }
  async findByEmail(email: string): Promise<User | null> { throw new Error("Not implemented") }
  async findByUsername(username: string): Promise<User | null> { throw new Error("Not implemented") }
  async create(input: { email: string; name: string | null; username: string | null; passwordHash: string; emailVerifiedAt: Date | null }): Promise<User> { throw new Error("Not implemented") }
  async markEmailVerified(id: string): Promise<User> { throw new Error("Not implemented") }
  async updatePassword(id: string, passwordHash: string): Promise<User> { throw new Error("Not implemented") }
  async updateProfile(id: string, patch: { name?: string | null }): Promise<User> { throw new Error("Not implemented") }
  async softDelete(id: string): Promise<void> { throw new Error("Not implemented") }
}

class DrizzleVerificationTokenRepository implements VerificationTokenRepository {
  async create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void> { throw new Error("Not implemented") }
  async findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null> { throw new Error("Not implemented") }
  async deleteAllForIdentifier(identifier: string): Promise<void> { throw new Error("Not implemented") }
}

class DrizzlePasswordResetTokenRepository implements PasswordResetTokenRepository {
  async create(input: { identifier: string; token: string; expiresAt: Date }): Promise<void> { throw new Error("Not implemented") }
  async findByToken(token: string): Promise<{ identifier: string; expiresAt: Date } | null> { throw new Error("Not implemented") }
  async deleteAllForIdentifier(identifier: string): Promise<void> { throw new Error("Not implemented") }
}