import { writeFileSync } from "node:fs";
import { createApp } from "./app";
import { buildInMemoryContainer } from "./app-container";

const container = buildInMemoryContainer();
const app = createApp(container);

const spec = app.document;
const json = JSON.stringify(spec, null, 2);
writeFileSync("packages/openapi/openapi.json", json);
console.log("OpenAPI spec written to packages/openapi/openapi.json");