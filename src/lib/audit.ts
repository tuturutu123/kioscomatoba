import { Prisma, type AuditLog } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type AuditInput = {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

export async function logAudit(input: AuditInput): Promise<AuditLog> {
  return prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action.slice(0, 80),
      entity: input.entity.slice(0, 80),
      entityId: input.entityId ?? null,
      metadata: input.metadata,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

/** No interrumpe el flujo principal si la auditoría falla. */
export async function safeLogAudit(input: AuditInput): Promise<void> {
  try {
    await logAudit(input);
  } catch (error) {
    console.error("[audit] no se pudo registrar el evento", error);
  }
}
