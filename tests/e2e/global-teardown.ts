import { execFileSync } from "node:child_process";
import { readFile, readdir, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const SNAPSHOT = path.join(os.tmpdir(), "matoba-qa-uploads.json");

/**
 * Borra archivos subidos por los tests, datos QA y restaura la configuración.
 * Se ejecuta aunque un test falle a mitad: la limpieza de DB va en `finally`
 * para que nunca queden productos/categorías QA-* colgados.
 */
export default async function globalTeardown() {
  try {
    const before = JSON.parse(await readFile(SNAPSHOT, "utf8").catch(() => "[]")) as string[];
    const after = await readdir(UPLOADS_DIR).catch(() => [] as string[]);
    const added = after.filter((file) => !before.includes(file));
    for (const file of added) {
      await unlink(path.join(UPLOADS_DIR, file)).catch(() => {});
    }
    if (added.length) console.log(`[QA] ${added.length} archivo(s) de upload eliminado(s)`);
  } finally {
    try {
      execFileSync(process.execPath, ["scripts/e2e-db.mjs", "clean"], {
        cwd: process.cwd(),
        stdio: "inherit",
      });
    } finally {
      await unlink(SNAPSHOT).catch(() => {});
    }
  }
}
