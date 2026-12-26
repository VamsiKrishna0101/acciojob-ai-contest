// Runs all of Twiggy Genie on your own computer: node start.mjs
// It needs only Node 22+. The database comes from npm and lives in .local/, so there is nothing else to install.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { parseEnv } from "node:util";

const ROOT = import.meta.dirname;
const BACKEND = join(ROOT, "backend");
const FRONTEND = join(ROOT, "frontend");
const LOCAL = join(ROOT, ".local");
const ENV_FILE = join(BACKEND, ".env");
const API_PORT = 4000;
const WEB_PORT = 3000;
const DB_PORT = 54329;
const DATABASE = "embedded-postgres@17.12.0-beta.19";
const WINDOWS = process.platform === "win32";

const running = [];
let stopDatabase;
let stopping = false;

function start(command, args, options) {
  const child = spawn(command, args, { stdio: "inherit", ...options, env: { ...process.env, ...options.env } });
  running.push(child);
  return child;
}

/** Runs a command to its end. Its output is shown only when it fails. */
function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = start(command, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (text) => (output += text));
    child.stderr.on("data", (text) => (output += text));
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${args.join(" ")} failed:\n${output}`))));
  });
}

const node = (args, options) => run(process.execPath, args, options);
const install = (cwd, ...packages) =>
  run("npm", ["install", "--include=dev", "--no-audit", "--no-fund", ...packages], { cwd, shell: WINDOWS });

async function step(text, work) {
  const from = Date.now();
  process.stdout.write(`${text}... `);
  const result = await work();
  console.log(`done (${Math.round((Date.now() - from) / 1000)} s)`);
  return result;
}

function checkPort(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", () =>
      reject(new Error(`Port ${port} is in use. Close the program that uses it and try again.`)),
    );
    server.listen(port, () => server.close(resolve));
  });
}

/** backend/.env holds the LLM key. Git ignores that file, so the key stays on this computer. */
async function readSettings() {
  if (!existsSync(ENV_FILE)) writeFileSync(ENV_FILE, readFileSync(join(BACKEND, ".env.example")));
  const text = readFileSync(ENV_FILE, "utf8");
  // Only the file can name another database. One from another project in your terminal is never touched.
  const { DATABASE_URL, LLM_API_KEY } = parseEnv(text);
  const settings = { DATABASE_URL, LLM_API_KEY: LLM_API_KEY || process.env.LLM_API_KEY };
  if (settings.LLM_API_KEY || !process.stdin.isTTY) return settings;

  console.log("Genie needs a Gemini key. Make a free one at https://aistudio.google.com/apikey");
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const key = (await terminal.question("Paste it here (or press Enter to look around without the chat): ")).trim();
  terminal.close();
  if (key) writeFileSync(ENV_FILE, `${text.replace(/^LLM_API_KEY=.*\n?/m, "").trimEnd()}\nLLM_API_KEY=${key}\n`);
  return { ...settings, LLM_API_KEY: key };
}

/** Starts Postgres from npm and returns its address. */
async function startDatabase() {
  const load = (file) => import(pathToFileURL(join(LOCAL, "node_modules/embedded-postgres/dist", file)).href);
  const databaseDir = join(LOCAL, "database");
  if (!existsSync(join(databaseDir, "PG_VERSION"))) {
    const { default: EmbeddedPostgres } = await load("index.js");
    await new EmbeddedPostgres({
      databaseDir,
      user: "twiggy",
      password: "twiggy", // Only this computer can reach it.
      autoRehydrateSymlinks: true,
      initdbFlags: ["--encoding=UTF8", "--locale=C"],
      onLog: () => {},
      onError: () => {},
    }).initialise();
  }

  // Postgres refuses to run as a Windows administrator. Its own launcher, pg_ctl, takes care of that.
  const { pg_ctl } = await (await load("binary.js")).default();
  const control = (...args) => run(pg_ctl, ["-D", databaseDir, "-w", ...args]);
  const isRunning = await control("status").then(
    () => true, // Left over, because the window was closed without Ctrl+C.
    () => false,
  );
  if (!isRunning) await control("start", "-o", `-p ${DB_PORT}`, "-l", join(LOCAL, "database.log"));
  stopDatabase = () => control("stop", "-m", "fast");
  return `postgres://twiggy:twiggy@127.0.0.1:${DB_PORT}/postgres`;
}

async function waitFor(url) {
  for (let i = 0; i < 120; i++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${url} did not answer.`);
}

function openBrowser(url) {
  const [command, ...args] = WINDOWS
    ? ["cmd", "/c", "start", url]
    : [process.platform === "darwin" ? "open" : "xdg-open", url];
  spawn(command, args, { stdio: "ignore" }).on("error", () => {}); // Without a browser, the address is on the screen.
}

async function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of running) child.kill();
  await stopDatabase?.().catch(() => {});
  process.exit(code);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

try {
  if (Number(process.versions.node.split(".")[0]) < 22)
    throw new Error("Please install Node 22 or newer: https://nodejs.org");
  await Promise.all([checkPort(API_PORT), checkPort(WEB_PORT)]);
  const settings = await readSettings();
  mkdirSync(LOCAL, { recursive: true });
  writeFileSync(join(LOCAL, "package.json"), '{ "private": true }');

  await step("Installing packages (a few minutes the first time)", () =>
    Promise.all([install(BACKEND), install(FRONTEND), !settings.DATABASE_URL && install(LOCAL, DATABASE)]),
  );
  const DATABASE_URL = settings.DATABASE_URL || (await step("Starting the database", startDatabase));
  await step("Preparing restaurants, dishes and the web app", () =>
    Promise.all([
      node(["node_modules/drizzle-kit/bin.cjs", "migrate"], { cwd: BACKEND, env: { DATABASE_URL } }).then(() =>
        node(["--import", "tsx", "src/db/seed.ts"], { cwd: BACKEND, env: { DATABASE_URL } }),
      ),
      node(["node_modules/next/dist/bin/next", "build"], { cwd: FRONTEND }),
    ]),
  );

  const servers = [
    start(process.execPath, ["--import", "tsx", "src/server.ts"], {
      cwd: BACKEND,
      env: { DATABASE_URL, PORT: String(API_PORT), LLM_API_KEY: settings.LLM_API_KEY ?? "" },
    }),
    start(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(WEB_PORT)], {
      cwd: FRONTEND,
      env: { BACKEND_URL: `http://localhost:${API_PORT}`, ALLOW_HTTP_COOKIES: "1" },
      stdio: ["ignore", "ignore", "inherit"],
    }),
  ];
  for (const server of servers) server.on("exit", () => stop(1));
  await Promise.all([waitFor(`http://localhost:${API_PORT}/health`), waitFor(`http://localhost:${WEB_PORT}/login`)]);

  console.log(`\nGenie is ready: http://localhost:${WEB_PORT}`);
  console.log(`MCP server:     http://localhost:${API_PORT}/mcp`);
  console.log("Press Ctrl+C to stop.\n");
  if (process.stdin.isTTY) openBrowser(`http://localhost:${WEB_PORT}`);
} catch (error) {
  console.error(`\n${error.message}`);
  await stop(1);
}
