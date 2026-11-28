import { execFileSync } from "node:child_process";
import { readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const SNAPSHOT = path.join(os.tmpdir(), "matoba-qa-uploads.json");

/** Prepara datos deterministas y guarda el estado previo para poder restaurarlo. */
export default async function globalSetup() {
  execFileSync(process.execPath, ["scripts/e2e-db.mjs", "prepare"], {
    cwd: process.cwd(),
    stdio: "inherit",
  });
  const existing = await readdir(UPLOADS_DIR).catch(() => [] as string[]);
  await writeFile(SNAPSHOT, JSON.stringify(existing), "utf8");
}
