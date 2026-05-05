# Monorepo Template

A contract-first full-stack application template with typed API client generation.

## Architecture

```
                    ┌─────────────────────────────────┐
                    │        packages/db                │
                    │  Drizzle + SQLite schema         │
                    │  In-memory for dev/tests        │
                    └──────────────┬──────────────────┘
                                 │
                    ┌────────────▼──────────────────┐
                    │        apps/api              │
                    │  Hono + @hono/zod-openapi │
                    │  Zod schemas → OpenAPI spec │
                    └──────┬───────────────┬──────┘
                          │             │
                    emits spec    serves HTTP
                          │             │
              ┌────────────▼───┐    ┌─────▼──────────┐
              │packages/       │    │   apps/web     │
              │openapi/       │    │   Next.js 16  │
              │openapi.json   │    │   App Router  │
              └───────┬────────┘    └──────▲───────┘
                     │                  │
              generates types    imports typed client
                     │                  │
              ┌──────▼────────┐          │
              │packages/      ├──────────┘
              │api-client-ts │
              │openapi-fetch │
              └─────────────┘
```

## Quick Start

```bash
# Install dependencies
pnpm install

# Run API (in-memory, no Docker)
pnpm --filter @<org>/api dev

# Run web (in another terminal)
pnpm --filter @<org>/web dev

# Run both
pnpm dev
```

Visit http://localhost:3000

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/register | Create account |
| POST | /auth/login | Get JWT |
| POST | /auth/verify-email | Verify email |
| POST | /auth/forgot-password | Request reset |
| POST | /auth/reset-password | Reset password |
| GET | /auth/me | Get current user |
| PATCH | /auth/me | Update profile |

## Development

### In-Memory Mode

Without `DATABASE_URL`, the API runs in-memory:
- Users reset on restart
- Fast for development
- No Docker required

### With SQLite

```bash
DATABASE_URL=file:./dev.db pnpm dev
```

### Production

```bash
pnpm build
docker build -f apps/api/Dockerfile . apps/web/Dockerfile .
```

## Adding a New Module

Follow the auth module pattern:

```
modules/<name>/
├── domain/           # Entity + ports + errors (pure TS)
├── application/     # Use cases
├── infrastructure/  # InMemory + Drizzle adapters
└── routes/          # Zod schemas + Hono handlers
```

## Testing

```bash
pnpm turbo run test
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3001 | API port |
| DATABASE_URL | - | SQLite connection |
| JWT_SECRET | dev-secret | JWT signing key |
| WEB_ORIGIN | http://localhost:3000 | CORS origin |
| SMTP_* | - | Email config |