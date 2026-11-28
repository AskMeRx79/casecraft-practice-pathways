// Serves the static build (dist/client) the way GitHub Pages does: files under
// BASE_PATH, directories -> index.html, anything else -> 404.html (the SPA shell).
// Usage: BASE_PATH=/casecraft-practice-pathways/ bun run preview
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist/client");
const trimmed = (process.env.BASE_PATH ?? "/").trim().replace(/^\/+|\/+$/g, "");
const base = trimmed === "" ? "/" : `/${trimmed}/`;
const port = Number(process.env.PORT ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

if (!existsSync(join(root, "index.html"))) {
  console.error("dist/client/index.html not found. Run `bun run build` first.");
  process.exit(1);
}

function send(res, status, file) {
  res.writeHead(status, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  if (`${pathname}/` === base) {
    res.writeHead(301, { Location: base });
    return res.end();
  }
  if (!pathname.startsWith(base)) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    return res.end(`Not found. The app is served at ${base}`);
  }
  let file = normalize(join(root, pathname.slice(base.length)));
  if (!file.startsWith(root)) {
    res.writeHead(400);
    return res.end();
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (existsSync(file) && statSync(file).isFile()) return send(res, 200, file);
  return send(res, 404, join(root, "404.html"));
}).listen(port, () => console.log(`Static preview: http://localhost:${port}${base}`));
