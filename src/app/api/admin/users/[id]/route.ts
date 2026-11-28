import { NextResponse, type NextRequest } from "next/server";
import { hash } from "bcryptjs";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { userPatchSchema } from "@/lib/admin-validation";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signSessionToken } from "@/lib/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await readAdminJson(userPatchSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  if (id === auth.user.sub && input.active === false) {
    return NextResponse.json(
      { error: "No podés desactivar tu propia cuenta" },
      { status: 400 },
    );
  }
  if (id === auth.user.sub && input.role && input.role !== "ADMIN") {
    return NextResponse.json(
      { error: "No podés quitarte el rol de administrador" },
      { status: 400 },
    );
  }

  const passwordHash = input.password ? await hash(input.password, 12) : undefined;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const previous = await tx.user.findUnique({
        where: { id },
        select: { role: true, active: true },
      });
      if (!previous) return null;

      // Solo revocar sesiones cuando cambia algo sensible. Antes se incrementaba
      // la versión incluso al editar el nombre: la propia cookie quedaba vieja
      // y el layout del panel respondía "No autorizado" en texto plano.
      const invalidateSessions =
        Boolean(input.password) ||
        (input.active !== undefined && input.active !== previous.active) ||
        (input.role !== undefined && input.role !== previous.role);

      // Nunca se puede dejar el sistema sin ningún ADMIN activo, ni siquiera
      // si el admin intenta desactivarse a sí mismo.
      const stopsBeingAdmin =
        previous.role === "ADMIN" &&
        previous.active &&
        (input.active === false || input.role !== undefined);
      if (stopsBeingAdmin) {
        const activeAdmins = await tx.user.count({
          where: { role: "ADMIN", active: true },
        });
        if (activeAdmins <= 1 && input.role !== "ADMIN" && input.active !== true) {
          throw new Error("Debe quedar al menos un administrador activo");
        }
      }

      const user = await tx.user.update({
        where: { id },
        data: {
          name: input.name,
          role: input.role,
          active: input.active,
          ...(invalidateSessions ? { sessionVersion: { increment: 1 } } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
      });
      return { user, invalidateSessions };
    });

    if (!result) {
      return NextResponse.json({ error: "Usuario inexistente" }, { status: 404 });
    }
    const { user, invalidateSessions } = result;

    // Si quien editó es el propio usuario, se reemite la cookie con la nueva
    // versión en lugar de dejarlo sin navegación en el panel.
    if (invalidateSessions && id === auth.user.sub && user.active) {
      const token = await signSessionToken({
        sub: user.id,
        email: auth.user.email,
        name: user.name,
        role: user.role,
        sessionVersion: user.sessionVersion,
      });
      await setSessionCookie(token);
    }

    await auditAdmin({
      user: auth.user,
      ip: auth.ip,
      action: "USER_UPDATE",
      entity: "User",
      entityId: id,
      metadata: {
        email: user.email,
        role: user.role,
        active: user.active,
        passwordChanged: Boolean(input.password),
      },
    });

    return NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Debe quedar al menos un administrador activo"
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
