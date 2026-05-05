import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { type AppContainer, buildInMemoryContainer } from "./app-container";
import { config } from "./lib/config";
import { errorHandler } from "./middleware/error";
import { registerAuthRoutes } from "./modules/auth/routes/routes";

export function createApp(container: AppContainer = buildInMemoryContainer()): OpenAPIHono {
  const app = new OpenAPIHono();

  app.use(
    "*",
    cors({
      origin: config.WEB_ORIGIN,
      credentials: true,
    }),
  );

  app.onError(errorHandler);

  app.get("/health", (c) =>
    c.json({
      ok: true,
      service: "<%= projectName %>-api",
      env: config.NODE_ENV,
    }),
  );

  registerAuthRoutes(app, container.auth);

  app.openAPIRegistry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
  });

  app.doc("/openapi.json", {
    openapi: "3.1.0",
    info: {
      title: "<%= projectName %> API",
      version: "0.0.0",
      description: "Contract-first API for <%= projectName %>",
    },
    servers: [{ url: `http://localhost:${config.PORT}` }],
  });

  return app;
}