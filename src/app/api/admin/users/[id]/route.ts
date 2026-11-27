import { NextResponse, type NextRequest } from "next/server";
import { hash } from "bcryptjs";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { userPatchSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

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

  let user;
  try {
    user = await prisma.$transaction(async (tx) => {
      const previous = await tx.user.findUnique({
        where: { id },
        select: { role: true, active: true },
      });
      if (!previous) return null;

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

      return tx.user.update({
        where: { id },
        data: {
          name: input.name,
          role: input.role,
          active: input.active,
          sessionVersion: { increment: 1 },
          ...(passwordHash ? { passwordHash } : {}),
        },
      });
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

  if (!user) {
    return NextResponse.json({ error: "Usuario inexistente" }, { status: 404 });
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
}
