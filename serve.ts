// serve.ts — a tiny static server for the deal finder, Node 22 stdlib only.
// Serves app/ on 127.0.0.1:8080 (or --port <n>), nothing else. Run it with
// `node serve.ts` and open http://localhost:8080 in a browser.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APP_ROOT = resolve(join(fileURLToPath(new URL(".", import.meta.url)), "app"));

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

function parsePort(argv: string[]): number {
  const at = argv.indexOf("--port");
  if (at === -1) return 8080;
  const n = Number(argv[at + 1]);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 8080;
}

const port = parsePort(process.argv.slice(2));

const server = createServer(async (req, res) => {
  let rawPath: string;
  try {
    rawPath = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  } catch {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("Bad request\n");
    return;
  }
  try {
    const withIndex = rawPath.endsWith("/") ? `${rawPath}index.html` : rawPath;
    const filePath = resolve(join(APP_ROOT, withIndex));
    if (filePath !== APP_ROOT && !filePath.startsWith(APP_ROOT + sep)) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      res.end("Forbidden\n");
      return;
    }
    const info = await stat(filePath).catch(() => null);
    if (!info || !info.isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found\n");
      return;
    }
    const body = await readFile(filePath);
    res.writeHead(200, {
      "content-type": MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      "content-length": body.length,
      "cache-control": "no-store",
    });
    res.end(body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    }
    res.end("Internal error\n");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Black Friday Deal Finder at http://127.0.0.1:${port}/`);
});
