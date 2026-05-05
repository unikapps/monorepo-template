import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema";

const sqlite = new Database(":memory:");
export const db = drizzle(sqlite, { schema });

export function resetDatabase() {
  sqlite.exec(`
    DROP TABLE IF EXISTS accounts;
    DROP TABLE IF EXISTS sessions;
    DROP TABLE IF EXISTS password_reset_tokens;
    DROP TABLE IF EXISTS verification_tokens;
    DROP TABLE IF EXISTS users;
  `);
}

resetDatabase();