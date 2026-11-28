import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  matobaDbClient: PrismaClient | undefined;
};

/** El PostgreSQL embebido de desarrollo puede cerrar todas sus conexiones al reiniciar. */
function isTransientDbError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return /Connection terminated unexpectedly|Server has closed the connection|ECONNRESET|ECONNREFUSED|EPIPE|P1001|P1008|P1017|P2024/i.test(
    error.message,
  );
}

function createClient(): PrismaClient {
  const { DATABASE_URL: connectionString } = getServerEnv();
  // Pool pequeño por instancia: en serverless se usa el pooler del proveedor.
  const configuredMax = Number(process.env.DATABASE_POOL_MAX ?? 3);
  // Descartar conexiones inactivas evita reutilizar sockets cerrados.
  const pool = new pg.Pool({
    connectionString,
    max: Number.isFinite(configuredMax) && configuredMax > 0 ? configuredMax : 3,
    idleTimeoutMillis: 2_000,
    connectionTimeoutMillis: 10_000,
  });
  pool.on("error", (error) => console.error("[db] conexión del pool cerrada", error));
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

let current = globalForPrisma.matobaDbClient ?? createClient();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.matobaDbClient = current;
}

function replaceClient() {
  // No esperamos al disconnect: si el servidor cerró la conexión puede colgar.
  void current.$disconnect().catch(() => {});
  current = createClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.matobaDbClient = current;
  }
}

/**
 * Reintenta resolviendo el cliente actual: ante P1017 se descarta el pool
 * completo, porque varias conexiones pueden estar muertas a la vez.
 * `$transaction` se deja sin reintentos para no duplicar escrituras.
 */
async function withRetry<T>(run: (client: PrismaClient) => Promise<T>): Promise<T> {
  const attempts = 4;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await run(current);
    } catch (error) {
      if (attempt === attempts - 1 || !isTransientDbError(error)) throw error;
      replaceClient();
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw new Error("No se pudo conectar con la base de datos");
}

/** Proxy estable: las llamadas siempre usan el cliente vigente. */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const value = Reflect.get(current, property);
    if (typeof value === "function") {
      // Solo se reintentan lecturas: `$queryRaw` también es de solo lectura y
      // lo usan el healthcheck y el rate limiter. Escrituras/transacciones no,
      // para no duplicarlas si la conexión murió después de ejecutarlas.
      const noRetry =
        typeof property === "string" &&
        (property.startsWith("$executeRaw") ||
          ["$transaction", "$connect", "$disconnect", "$on"].includes(property));
      if (typeof property === "string" && property.startsWith("$") && noRetry) {
        return (value as (...input: unknown[]) => unknown).bind(current);
      }
      return (...args: unknown[]) =>
        withRetry((client) => {
          const fn = Reflect.get(client, property) as (...input: unknown[]) => Promise<unknown>;
          return fn.apply(client, args);
        });
    }
    if (value && typeof value === "object") {
      return new Proxy(value as object, {
        get(delegate, method) {
          const fn = Reflect.get(delegate, method);
          if (typeof fn !== "function") return fn;
          return (...args: unknown[]) =>
            withRetry((client) => {
              const model = Reflect.get(client, property) as object;
              const methodFn = Reflect.get(model, method) as (...input: unknown[]) => Promise<unknown>;
              return methodFn.apply(model, args);
            });
        },
      });
    }
    return value;
  },
});


