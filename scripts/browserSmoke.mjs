#!/usr/bin/env node
// Loads key pages in headless Chrome and fails on anything a status-code check
// misses: uncaught exceptions, React errors, blank pages, broken hydration.
// No dependencies: drives Chrome over the DevTools protocol with Node's
// built-in WebSocket. Usage: node scripts/browserSmoke.mjs http://127.0.0.1:3100
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const REQUIRED = process.env.BROWSER_SMOKE === "required";

// Each page must render this selector after hydration.
const PAGES = [
  { path: "/", expect: "main" },
  { path: "/about", expect: "main" },
  { path: "/our-beliefs", expect: "main" },
  { path: "/events", expect: "main" },
  { path: "/sermons", expect: "main" },
  { path: "/announcements", expect: "main" },
  { path: "/ministries", expect: "main" },
  { path: "/contact", expect: "form input[type=email]" },
  { path: "/prayer-request", expect: "form textarea" },
  { path: "/plan-your-visit", expect: "form" },
  { path: "/admin/login", expect: "#admin-email" },
  { path: "/no-such-cms-page", expect: "main", status: 404 },
];

// Console noise that is expected when the build has no Firebase config or the
// sandbox has no network (CI): third-party scripts and App Check setup.
const IGNORED_CONSOLE = [
  /Failed to load resource/i,
  /appCheck|app-check|recaptcha/i,
  /firebase/i,
  /youtube|google/i,
];

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  ];
  return candidates.find((p) => p && existsSync(p));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch(chromePath) {
  const profile = mkdtempSync(path.join(tmpdir(), "browser-smoke-"));
  const proc = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--no-sandbox",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  // Chrome prints "DevTools listening on ws://..." to stderr once it is ready.
  let stderr = "";
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Chrome did not start in 30s.\n${stderr.slice(-2000)}`)), 30_000);
    proc.stderr.on("data", (chunk) => {
      stderr += chunk;
      const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited with code ${code}.\n${stderr.slice(-2000)}`));
    });
  });
  proc.stderr.resume();
  const close = () => {
    proc.kill();
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // Chrome may still hold files on Windows; the OS temp cleaner gets them.
    }
  };
  return { url, close };
}

function connect(url) {
  const ws = new WebSocket(url);
  let nextId = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else {
      for (const fn of listeners) fn(msg);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const opened = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  return { opened, send, on: (fn) => listeners.add(fn), close: () => ws.close() };
}

async function checkPage(cdp, page) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => cdp.send(method, params, sessionId);
  const problems = [];
  let status = null;
  let loaded = false;

  cdp.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails;
      problems.push(`uncaught: ${d.exception?.description?.split("\n")[0] ?? d.text}`);
    } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ");
      if (!IGNORED_CONSOLE.some((re) => re.test(text))) problems.push(`console.error: ${text.slice(0, 300)}`);
    } else if (msg.method === "Network.responseReceived" && msg.params.type === "Document" && status === null) {
      status = msg.params.response.status;
    } else if (msg.method === "Page.loadEventFired") {
      loaded = true;
    }
  });

  await Promise.all([call("Page.enable"), call("Runtime.enable"), call("Network.enable")]);
  await call("Page.navigate", { url: BASE + page.path });
  for (let i = 0; i < 300 && !loaded; i++) await sleep(100);
  if (!loaded) problems.push("page did not finish loading in 30s");

  // Give client components time to hydrate and run their effects.
  let found = false;
  for (let i = 0; i < 50 && !found; i++) {
    const { result } = await call("Runtime.evaluate", {
      expression: `!!document.querySelector(${JSON.stringify(page.expect)})`,
      returnByValue: true,
    });
    found = result.value === true;
    if (!found) await sleep(100);
  }
  await sleep(1000);
  if (!found) problems.push(`missing element: ${page.expect}`);
  const expectedStatus = page.status ?? 200;
  if (status !== expectedStatus) problems.push(`status ${status}, expected ${expectedStatus}`);

  const { result } = await call("Runtime.evaluate", {
    expression: "document.body ? document.body.innerText.trim().length : 0",
    returnByValue: true,
  });
  if (!result.value) problems.push("page body is empty");

  await cdp.send("Target.closeTarget", { targetId });
  return problems;
}

const chromePath = findChrome();
if (!chromePath) {
  const msg = "Chrome not found; set CHROME_PATH.";
  if (REQUIRED) {
    console.error(`::error title=Browser smoke test::${msg}`);
    process.exit(1);
  }
  console.log(`Skipping browser smoke test: ${msg}`);
  process.exit(0);
}

const chrome = await launch(chromePath);
const cdp = connect(chrome.url);
let failed = false;
try {
  await cdp.opened;
  for (const page of PAGES) {
    const problems = await checkPage(cdp, page);
    console.log(`${page.path} -> ${problems.length ? "FAIL" : "ok"}`);
    for (const p of problems) {
      console.log(`::error title=Browser smoke test ${page.path}::${p.replace(/%/g, "%25").replace(/\n/g, " ")}`);
    }
    failed ||= problems.length > 0;
  }
} finally {
  cdp.close();
  chrome.close();
}
process.exit(failed ? 1 : 0);
