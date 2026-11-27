import { NextResponse, type NextRequest } from "next/server";
import { hash } from "bcryptjs";
import { auditAdmin, readAdminJson, requireAdmin } from "@/lib/admin-api";
import { userCreateSchema } from "@/lib/admin-validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await readAdminJson(userCreateSchema, request);
  if (!body.ok) return body.response;
  const input = body.data;

  const email = input.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) {
    return NextResponse.json({ error: "Ese email ya existe" }, { status: 400 });
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email,
      passwordHash: await hash(input.password, 12),
      role: input.role,
      active: true,
    },
  });

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "USER_CREATE",
    entity: "User",
    entityId: user.id,
    metadata: { email: user.email, role: user.role },
  });

  return NextResponse.json(
    { ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } },
    { status: 201 },
  );
}
