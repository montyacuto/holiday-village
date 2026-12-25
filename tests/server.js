import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";
const root = fileURLToPath(new URL("../site/", import.meta.url));
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ttf": "font/ttf",
};
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const name =
      decodeURIComponent(url.pathname)
        .replace(/^\/holiday-village\//, "/")
        .slice(1) || "index.html";
    const path = resolve(root, name);
    if (!path.startsWith(resolve(root) + sep)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(path);
    const headers = {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Accept-Ranges": "bytes",
    };
    // Browser media elements use byte ranges to seek in an MP3.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    if (range) {
      const start = Number(range[1]);
      const end = Math.min(
        range[2] ? Number(range[2]) : data.length - 1,
        data.length - 1,
      );
      if (start > end) {
        res.writeHead(416, { "Content-Range": "bytes */" + data.length });
        res.end();
        return;
      }
      res.writeHead(206, {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${data.length}`,
        "Content-Length": end - start + 1,
      });
      res.end(data.subarray(start, end + 1));
    } else {
      res.writeHead(200, { ...headers, "Content-Length": data.length });
      res.end(data);
    }
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
