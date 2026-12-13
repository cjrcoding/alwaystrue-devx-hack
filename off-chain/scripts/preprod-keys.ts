import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MeshWallet } from "@meshsdk/core";

// Use Windows CurrentUser DPAPI. Secrets pass through pipes, never argv or logs.
function protect(input: string, decrypt: boolean) {
  const operation = decrypt
    ? "[Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($s),$null,'CurrentUser'); [Text.Encoding]::UTF8.GetString($bytes)"
    : "[Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($s),$null,'CurrentUser'); [Convert]::ToBase64String($bytes)";
  return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
    "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $s=[Console]::In.ReadToEnd(); $bytes=" + operation],
    { input, encoding: "utf8", stdio: "pipe" }).trim();
}

export function identity(create = false) {
  if (!process.env.LOCALAPPDATA || process.platform !== "win32") throw Error("Windows account required");
  if (process.env.LOCALAPPDATA.includes("#!sandbox")) throw Error("Use your normal PowerShell window");
  const dir = join(process.env.LOCALAPPDATA, "AlwaysTrue", "preprod");
  const file = join(dir, "test-keys.dpapi");
  if (create && !existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    const words = Array.from({ length: 5 }, () => MeshWallet.brew());
    writeFileSync(file, protect(JSON.stringify(words), false), { flag: "wx" });
  }
  const keys: string[][] = JSON.parse(protect(readFileSync(file, "utf8"), true));
  if (keys.length !== 5 || keys.some(words => !Array.isArray(words) || words.length !== 24))
    throw Error("Cannot load test identities");
  return { dir, keys };
}
