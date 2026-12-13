import { art } from "./catalog.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { lookupPayment } from "./demeter.mjs";

const live = process.argv.includes("--demeter");
const port = live ? 4175 : 4173;
const receipt = "/evidence/preprod-payment.json";
async function apiKey() {
  if (process.env.DEMETER_API_KEY?.trim()) return process.env.DEMETER_API_KEY.trim();
  const local = await readFile(new URL("../.env.local", import.meta.url), "utf8");
  return parseEnv(local).DEMETER_API_KEY?.trim();
}

const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/vault.css", ["vault.css", "text/css"]],
  ["/vault.js", ["vault.js", "text/javascript"]],
  ["/catalog.mjs", ["catalog.mjs", "text/javascript"]],
  ["/floors.mjs", ["floors.mjs", "text/javascript"]],
  ...art.map(({src}) => [src, [src.slice(1), src.endsWith(".webp") ? "image/webp" : "image/png"]]),
  ["/payment.js", ["payment.js", "text/javascript"]],
  ["/receipt.mjs", ["receipt.mjs", "text/javascript"]],
  [receipt, [".." + receipt, "application/json"]],
]);
if (live) files.set("/live.js", ["live.js", "text/javascript"]);

createServer(async (req, res) => {
  if (live && req.method === "GET" && req.url === "/api/payment") {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    try {
      const saved = JSON.parse(await readFile(new URL(".." + receipt, import.meta.url), "utf8"));
      const result = await lookupPayment(await apiKey(), saved);
      return res.end(JSON.stringify(result));
    } catch {
      // Provider errors can include the credential-bearing hostname.
      return res.writeHead(502).end('{"error":"Live verification failed"}');
    }
  }
  const file = files.get(req.url);
  if (!file || req.method !== "GET") return res.writeHead(404).end();
  try {
    let body = await readFile(new URL(file[0], import.meta.url));
    if (live && req.url === "/") {
      body = body.toString().replace("</head>", '<script type="module" src="/live.js"></script></head>');
    }
    res.writeHead(200, { "Content-Type": file[1], "Cache-Control": file[1].startsWith("image/") ? "private, max-age=300" : "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
