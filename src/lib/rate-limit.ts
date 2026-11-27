import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

type Bucket = { count: number; resetAt: number };

// Backend en memoria: suficiente para una sola instancia (Docker/Node).
const buckets = new Map<string, Bucket>();
let lastCleanup = Date.now();

function cleanup(now: number) {
  if (now - lastCleanup < 60_000) return;
  lastCleanup = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  cleanup(now);
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000),
    };
  }
  current.count += 1;
  return {
    allowed: true,
    remaining: limit - current.count,
    retryAfterSeconds: 0,
  };
}

type ConsumeOptions = {
  bucket: string;
  key: string;
  limit: number;
  windowMs: number;
};

/**
 * Contadores atómicos en PostgreSQL (UPSERT condicional) para serverless.
 * Si la DB falla en producción se falla cerrado: nunca se deja sin límite.
 */
export async function consumeRateLimit(
  options: ConsumeOptions,
): Promise<RateLimitResult> {
  const memoryKey = `${options.bucket}:${options.key}`;
  if (process.env.RATE_LIMIT_STORE === "memory") {
    return rateLimit(memoryKey, options.limit, options.windowMs);
  }

  try {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + options.windowMs);
    const bucketKey = options.key.slice(0, 255);

    if (Math.random() < 0.02) {
      await prisma.rateLimitHit.deleteMany({ where: { expiresAt: { lt: now } } });
    }

    const rows = await prisma.$queryRaw<
      { count: number; expiresAt: Date }[]
    >`
      INSERT INTO "RateLimitHit" ("id", "bucket", "key", "count", "expiresAt", "createdAt", "updatedAt")
      VALUES (${randomUUID()}, ${options.bucket}, ${bucketKey}, 1, ${expiresAt}, ${now}, ${now})
      ON CONFLICT ("bucket", "key") DO UPDATE
        SET "count" = CASE
              WHEN "RateLimitHit"."expiresAt" <= ${now} THEN 1
              ELSE "RateLimitHit"."count" + 1
            END,
            "expiresAt" = CASE
              WHEN "RateLimitHit"."expiresAt" <= ${now} THEN ${expiresAt}
              ELSE "RateLimitHit"."expiresAt"
            END,
            "updatedAt" = ${now}
        WHERE "RateLimitHit"."expiresAt" <= ${now}
           OR "RateLimitHit"."count" < ${options.limit}
      RETURNING "count", "expiresAt"
    `;

    if (rows.length > 0) {
      const row = rows[0];
      return {
        allowed: true,
        remaining: Math.max(options.limit - Number(row.count), 0),
        retryAfterSeconds: 0,
      };
    }

    const blocked = await prisma.rateLimitHit.findUnique({
      where: { bucket_key: { bucket: options.bucket, key: bucketKey } },
    });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(((blocked?.expiresAt ?? expiresAt).getTime() - now.getTime()) / 1000),
      ),
    };
  } catch (error) {
    console.error("[rate-limit] backend PostgreSQL falló", error);
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, remaining: 0, retryAfterSeconds: 60 };
    }
    return rateLimit(memoryKey, options.limit, options.windowMs);
  }
}
