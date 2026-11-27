// shots.mjs — take the entry's screenshots with headless Chrome over CDP.
// Reads shots.json at the repo root, serves app/ on a port (argv, default
// 8123), opens each view, waits for window.__shotReady, and writes the
// capture to screenshots/<file>. Run: `node shots.mjs [port]`.

import { spawn } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const REPO = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] ?? 8123) || 8123;
const DEBUG_PORT = 9334;
const CHROME =
  process.env.CHROME_BIN ??
  join(homedir(), ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error(`could not reach ${url}`);
}

const shots = JSON.parse(await readFile(join(REPO, "shots.json"), "utf-8"));

const server = spawn(process.execPath, ["serve.ts", "--port", String(PORT)], {
  cwd: REPO,
  stdio: "pipe",
});
await sleep(1200);

const chrome = spawn(CHROME, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  `--remote-debugging-port=${DEBUG_PORT}`,
  "--window-size=1280,800",
  "about:blank",
], { stdio: "pipe" });

let exitCode = 0;
try {
  const targets = await getJson(`http://localhost:${DEBUG_PORT}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method === "Runtime.exceptionThrown") {
      console.error("page exception:", JSON.stringify(msg.params).slice(0, 400));
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      console.error("page error:", msg.params.entry.text);
    }
  };
  const send = (method, params = {}) => {
    const mid = ++id;
    ws.send(JSON.stringify({ id: mid, method, params }));
    return new Promise((res) => pending.set(mid, res));
  };
  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (res.result?.exceptionDetails) {
      throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 300));
    }
    return res.result?.result?.value;
  };

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Log.enable");
  await mkdir(join(REPO, "screenshots"), { recursive: true });

  for (const shot of shots) {
    const { width, height } = shot.viewport;
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await send("Page.navigate", { url: `http://localhost:${PORT}/${shot.path}` });
    let ready = false;
    for (let i = 0; i < 100; i += 1) {
      await sleep(200);
      if (await evalJs("window.__shotReady === true")) {
        ready = true;
        break;
      }
    }
    if (!ready) {
      console.error(`shot ${shot.file}: page never became ready`);
      exitCode = 1;
      continue;
    }
    const format = shot.file.endsWith(".jpg") || shot.file.endsWith(".jpeg") ? "jpeg" : "png";
    const capture = await send("Page.captureScreenshot", { format, quality: 88 });
    await writeFile(join(REPO, "screenshots", shot.file), Buffer.from(capture.result.data, "base64"));
    console.log(`wrote screenshots/${shot.file} (${width}x${height})`);
  }
  ws.close();
} finally {
  chrome.kill();
  server.kill();
}
process.exit(exitCode);
