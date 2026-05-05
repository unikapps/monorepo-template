#!/usr/bin/env node
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { cwd } from "node:process";

const TEMPLATE_DIR = dirname(cwd());

async function ask(question, options = {}) {
  const readline = await import("readline");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer || options.default);
    });
  });
}

async function main() {
  console.log("\n=== Monorepo Template Setup ===\n");

  const projectName = await ask("Project name (e.g., myapp): ", { default: "myapp" });
  const orgName = await ask("Organization name (e.g., acme): ", { default: "acme" });
  const apiPort = await ask("API port (default 3001): ", { default: "3001" });
  const webPort = await ask("Web port (default 3000): ", { default: "3000" });

  const targetDir = join(cwd(), "..", projectName);
  console.log(`\nScaffolding to ${targetDir}...`);

  mkdirSync(targetDir, { recursive: true });
  cpSync(TEMPLATE_DIR, targetDir, { recursive: true, force: true });

  const replaceInFile = (file, from, to) => {
    const content = readFileSync(file, "utf-8");
    const updated = content.replace(new RegExp(`<%=\\s*${from}\s*%>`, "g"), to);
    writeFileSync(file, updated);
  };

  const findFiles = (dir) => {
    const files = [];
    const fs = require("node:fs");
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...findFiles(path));
      } else if (path.endsWith(".ts") || path.endsWith(".tsx") || path.endsWith(".json") || path.endsWith(".yml")) {
        files.push(path);
      }
    }
    return files;
  };

  for (const file of findFiles(targetDir)) {
    replaceInFile(file, "projectName", projectName);
    replaceInFile(file, "org", orgName);
    replaceInFile(file, "apiPort", apiPort);
    replaceInFile(file, "webPort", webPort);
  }

  const rmScripts = join(targetDir, "scripts", "init.js");
  try { rmSync(rmScripts); } catch {}

  console.log("\n✅ Done! Run:");
  console.log(`  cd ../${projectName}`);
  console.log("  pnpm install");
  console.log("  pnpm dev");
  console.log("\nThen open http://localhost:" + webPort);
}

main().catch(console.error);