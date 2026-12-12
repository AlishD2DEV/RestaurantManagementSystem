#!/usr/bin/env node
/**
 * Starts the backend (nodemon + tsx) and the frontend (Vite) together and
 * prefixes their logs, so the whole app runs with one command:
 *
 *   pnpm dev
 *
 * On a fresh clone it runs `pnpm setup` automatically first.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { isWindows, pnpmCommand } from "./lib/pnpm.mjs";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const backendDir = path.join(rootDir, "RestaurantBackend");
const frontendDir = path.join(rootDir, "RestaurantFrontend");
const envPath = path.join(backendDir, ".env");

const colors = {
  backend: "\x1b[36m", // cyan
  frontend: "\x1b[35m", // magenta
  reset: "\x1b[0m",
  dim: "\x1b[2m",
};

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

function looksPortTaken(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    let settled = false;
    const finish = (taken) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(taken);
    };
    socket.setTimeout(500);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

function prefixStream(stream, name) {
  let buffer = "";
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      process.stdout.write(
        `${colors[name]}[${name}]${colors.reset} ${line}\n`,
      );
    }
  });
  stream.on("end", () => {
    if (buffer) {
      process.stdout.write(
        `${colors[name]}[${name}]${colors.reset} ${buffer}\n`,
      );
    }
  });
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (isWindows && child.pid) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else {
    child.kill("SIGTERM");
  }
}

let shuttingDown = false;
const children = [];

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) killTree(child);
  setTimeout(() => process.exit(code), 400);
}

async function main() {
  const needsSetup =
    !existsSync(envPath) ||
    !existsSync(path.join(backendDir, "node_modules")) ||
    !existsSync(path.join(frontendDir, "node_modules"));

  if (needsSetup) {
    console.log(
      "First run detected — preparing dependencies, database and migrations...\n",
    );
    const result = spawnSync(
      process.execPath,
      [path.join(rootDir, "scripts", "setup.mjs")],
      { stdio: "inherit" },
    );
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }

  const env = readEnv(envPath);
  const backendPort = Number(env.PORT) || 8000;
  const frontendPort = 5173;

  if (await looksPortTaken(backendPort)) {
    console.error(
      `Port ${backendPort} is already in use. Stop the running backend or change PORT in RestaurantBackend/.env.`,
    );
    process.exit(1);
  }
  if (await looksPortTaken(frontendPort)) {
    console.error(
      `Port ${frontendPort} is already in use. Stop the running frontend first.`,
    );
    process.exit(1);
  }

  const targets = [
    {
      name: "backend",
      cwd: backendDir,
      args: ["run", "dev"],
    },
    {
      name: "frontend",
      cwd: frontendDir,
      args: ["run", "dev"],
    },
  ];

  for (const target of targets) {
    const invocation = pnpmCommand(target.args);
    const child = spawn(invocation.command, invocation.args, {
      cwd: target.cwd,
      env: { ...process.env, FORCE_COLOR: "1" },
    });
    children.push(child);

    prefixStream(child.stdout, target.name);
    prefixStream(child.stderr, target.name);

    child.on("error", (error) => {
      if (shuttingDown) return;
      console.error(`[${target.name}] failed to start: ${error.message}`);
      shutdown(1);
    });

    child.on("exit", (code) => {
      if (shuttingDown) return;
      console.error(
        `\n[${target.name}] stopped${code === null ? "" : ` (exit code ${code})`}. Shutting down the other process...`,
      );
      shutdown(code ?? 1);
    });
  }

  const adminEmail = env.SEED_ADMIN_EMAIL;
  const adminPassword = env.SEED_ADMIN_PASSWORD;

  console.log("");
  console.log("  Restaurant Management System is starting");
  console.log(`  Frontend : http://localhost:${frontendPort}`);
  console.log(`  Backend  : http://localhost:${backendPort}`);
  if (adminEmail && adminPassword) {
    console.log(`  Login    : ${adminEmail} / ${adminPassword}`);
  }
  console.log("  Press Ctrl+C to stop both.");
  console.log("");

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));
}

main().catch((error) => {
  console.error(`Failed to start: ${error.message}`);
  process.exit(1);
});
