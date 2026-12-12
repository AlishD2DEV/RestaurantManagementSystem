#!/usr/bin/env node
/**
 * One-time project setup: creates the backend .env, installs dependencies,
 * prepares Prisma, creates the PostgreSQL database if needed and applies
 * migrations.
 *
 *   pnpm setup
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { pnpmCommand } from "./lib/pnpm.mjs";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const backendDir = path.join(rootDir, "RestaurantBackend");
const frontendDir = path.join(rootDir, "RestaurantFrontend");
const envPath = path.join(backendDir, ".env");

function run(args, cwd) {
  console.log(`\n> pnpm ${args.join(" ")}  (${path.relative(rootDir, cwd) || "."})`);
  const invocation = pnpmCommand(args);
  const result = spawnSync(invocation.command, invocation.args, {
    cwd,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status}): pnpm ${args.join(" ")}`);
  }
}

function readEnv(file) {
  const values = {};
  for (const rawLine of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function ensureEnvFile() {
  if (existsSync(envPath)) {
    console.log("Using existing RestaurantBackend/.env");
    return readEnv(envPath);
  }

  const databaseUrl =
    process.env.DATABASE_URL?.trim() ||
    "postgresql://postgres:root@localhost:5432/pos";
  const secret = randomBytes(48).toString("hex");

  writeFileSync(
    envPath,
    `NODE_ENV=development

HOST=127.0.0.1
PORT=8000

DATABASE_URL="${databaseUrl}"

FRONTEND_DIST=

JWT_SECRET=${secret}
JWT_EXPIRES_IN=900
JWT_REFRESH_EXPIRES_IN=86400

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

COOKIE_SECURE=false
COOKIE_SAME_SITE=lax

# Default admin created on first backend start (development only)
SEED_ADMIN_EMAIL=admin@pos.local
SEED_ADMIN_USERNAME=admin
SEED_ADMIN_PASSWORD=admin123
`,
  );
  console.log("Created RestaurantBackend/.env with development defaults.");
  return readEnv(envPath);
}

async function ensureDatabase(env) {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing from RestaurantBackend/.env");
  }

  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error(`DATABASE_URL is not a valid URL: ${databaseUrl}`);
  }

  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!databaseName) {
    throw new Error("DATABASE_URL does not contain a database name");
  }

  // `pg` ships with the backend (via @prisma/adapter-pg). It is resolvable
  // here because dependencies are installed with pnpm's hoisted linker.
  const require = createRequire(path.join(backendDir, "package.json"));
  const { Client } = require("pg");

  const maintenanceUrl = new URL(databaseUrl);
  maintenanceUrl.pathname = "/postgres";
  const client = new Client({ connectionString: maintenanceUrl.toString() });

  try {
    await client.connect();
  } catch (error) {
    throw new Error(
      `Could not connect to PostgreSQL at ${url.host}. ` +
        `Make sure PostgreSQL is running and DATABASE_URL in RestaurantBackend/.env is correct.\n` +
        `Underlying error: ${error.message}`,
    );
  }

  try {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName],
    );
    if (existing.rowCount === 0) {
      const escaped = databaseName.replace(/"/g, '""');
      await client.query(`CREATE DATABASE "${escaped}"`);
      console.log(`Created PostgreSQL database "${databaseName}".`);
    } else {
      console.log(`PostgreSQL database "${databaseName}" already exists.`);
    }
  } finally {
    await client.end();
  }
}

async function main() {
  console.log("=== Restaurant Management System setup ===");
  const env = ensureEnvFile();

  run(["install"], backendDir);
  run(["install"], frontendDir);

  run(["exec", "prisma", "generate"], backendDir);
  await ensureDatabase(env);
  run(["exec", "prisma", "migrate", "deploy"], backendDir);

  console.log(`
=== Setup complete ===
Run both apps with:

  pnpm dev

Then open http://localhost:5173
`);
}

main().catch((error) => {
  console.error(`\nSetup failed: ${error.message}`);
  if (/EPERM|EBUSY|operation not permitted/i.test(error.message)) {
    console.error(
      "\nHint: the backend may still be running and holding generated files. Stop it (Ctrl+C) and run `pnpm setup` again.",
    );
  }
  process.exit(1);
});
