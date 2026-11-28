/**
 * Sirve el build standalone de producción para Playwright.
 * Next 16 no copia `public/` ni `.next/static/` dentro de `.next/standalone`,
 * así que se replican antes de arrancar `server.js` (igual que hace Dockerfile).
 */
import { spawn } from "node:child_process";
import { cp } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

await cp(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"), {
  recursive: true,
});
await cp(path.join(root, "public"), path.join(standalone, "public"), { recursive: true });

const server = spawn(process.execPath, [path.join(standalone, "server.js")], {
  cwd: standalone,
  env: process.env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
