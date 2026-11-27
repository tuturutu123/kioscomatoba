import { UserManager } from "@/components/admin/user-manager";
import { authorize } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const auth = await authorize(["ADMIN"]);
  if (!auth.ok) return null;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  return (
    <UserManager
      currentUserId={auth.user.sub}
      users={users.map((user) => ({
        ...user,
        createdAt: user.createdAt.toISOString(),
      }))}
    />
  );
}
