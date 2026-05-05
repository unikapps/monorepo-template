import type { UserRole } from "./User";

export type UserRole = "user" | "admin";

export type UserProps = {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  role: UserRole;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
};

export class User {
  readonly id: string;
  readonly email: string;
  readonly name: string | null;
  readonly username: string | null;
  readonly role: UserRole;
  readonly passwordHash: string | null;
  readonly emailVerifiedAt: Date | null;
  readonly createdAt: Date;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.name = props.name;
    this.username = props.username;
    this.role = props.role;
    this.passwordHash = props.passwordHash;
    this.emailVerifiedAt = props.emailVerifiedAt;
    this.createdAt = props.createdAt;
  }

  static create(props: UserProps): User {
    if (!props.id) throw new Error("User: id is required");
    if (!props.email) throw new Error("User: email is required");
    if (props.role !== "user" && props.role !== "admin") {
      throw new Error(`User: invalid role "${props.role}"`);
    }
    return new User(props);
  }

  get isEmailVerified(): boolean {
    return this.emailVerifiedAt !== null;
  }

  get canLoginWithPassword(): boolean {
    return this.passwordHash !== null;
  }

  toPublic() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      username: this.username,
      role: this.role,
      emailVerifiedAt: this.emailVerifiedAt?.toISOString() ?? null,
      createdAt: this.createdAt.toISOString(),
    };
  }
}