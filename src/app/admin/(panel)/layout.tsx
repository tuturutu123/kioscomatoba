import { authorize } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminAccessRecovery } from "@/components/admin/admin-access-recovery";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await authorize();
  if (!auth.ok) {
    return <AdminAccessRecovery status={auth.status} />;
  }

  return (
    <AdminShell name={auth.user.name} email={auth.user.email} role={auth.user.role}>
      {children}
    </AdminShell>
  );
}
