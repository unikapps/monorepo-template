import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { buildInMemoryContainer, buildProductionContainer } from "./app-container";
import { config } from "./lib/config";

const container = config.DATABASE_URL ? buildProductionContainer() : buildInMemoryContainer();
const app = createApp(container);

serve({ fetch: app.fetch, port: config.PORT }, (info) => {
  const storage = config.DATABASE_URL ? "SQLite" : "in-memory";
  console.log(`<%= projectName %> API listening on http://localhost:${info.port} (${config.NODE_ENV}, ${storage})`);
});