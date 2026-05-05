export class InvalidCredentialsError extends Error {
  readonly code = "auth.invalid_credentials";
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
  }
}

export class EmailNotVerifiedError extends Error {
  readonly code = "auth.email_not_verified";
  constructor() {
    super("Please verify your email before logging in");
    this.name = "EmailNotVerifiedError";
  }
}

export class UserAlreadyExistsError extends Error {
  readonly code = "auth.user_already_exists";
  constructor() {
    super("An account with this email already exists");
    this.name = "UserAlreadyExistsError";
  }
}

export class UsernameTakenError extends Error {
  readonly code = "auth.username_taken";
  constructor() {
    super("That username is already taken");
    this.name = "UsernameTakenError";
  }
}

export class UserNotFoundError extends Error {
  readonly code = "auth.user_not_found";
  constructor(id: string) {
    super(`User ${id} not found`);
    this.name = "UserNotFoundError";
  }
}

export class InvalidVerificationTokenError extends Error {
  readonly code = "auth.invalid_verification_token";
  constructor() {
    super("The verification link is invalid");
    this.name = "InvalidVerificationTokenError";
  }
}

export class ExpiredVerificationTokenError extends Error {
  readonly code = "auth.expired_verification_token";
  constructor() {
    super("The verification link has expired");
    this.name = "ExpiredVerificationTokenError";
  }
}

export class IncorrectPasswordError extends Error {
  readonly code = "auth.incorrect_password";
  constructor() {
    super("Current password is incorrect");
    this.name = "IncorrectPasswordError";
  }
}

export class InvalidPasswordResetTokenError extends Error {
  readonly code = "auth.invalid_password_reset_token";
  constructor() {
    super("The password reset link is invalid");
    this.name = "InvalidPasswordResetTokenError";
  }
}

export class ExpiredPasswordResetTokenError extends Error {
  readonly code = "auth.expired_password_reset_token";
  constructor() {
    super("The password reset link has expired");
    this.name = "ExpiredPasswordResetTokenError";
  }
}