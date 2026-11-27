import { authorize } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await authorize();
  if (!auth.ok) {
    return <main className="p-8 text-white">No autorizado</main>;
  }

  return (
    <AdminShell name={auth.user.name} email={auth.user.email} role={auth.user.role}>
      {children}
    </AdminShell>
  );
}
