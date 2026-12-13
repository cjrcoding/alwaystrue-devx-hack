import { art } from "./catalog.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/vault.css", ["vault.css", "text/css"]],
  ["/vault.js", ["vault.js", "text/javascript"]],
  ["/catalog.mjs", ["catalog.mjs", "text/javascript"]],
  ["/floors.mjs", ["floors.mjs", "text/javascript"]],
  ...art.map(({src}) => [src, [src.slice(1), src.endsWith(".webp") ? "image/webp" : "image/png"]]),
  ["/payment.js", ["payment.js", "text/javascript"]],
  ["/receipt.mjs", ["receipt.mjs", "text/javascript"]],
  ["/evidence/preprod-payment.json", ["../evidence/preprod-payment.json", "application/json"]],
]);

createServer(async (req, res) => {
  const file = files.get(req.url);
  if (!file || req.method !== "GET") return res.writeHead(404).end();
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { "Content-Type": file[1], "Cache-Control": file[1].startsWith("image/") ? "private, max-age=300" : "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
