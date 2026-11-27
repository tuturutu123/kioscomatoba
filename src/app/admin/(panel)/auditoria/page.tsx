import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const actionLabels: Record<string, string> = {
  PRODUCT_CREATE: "Producto creado",
  PRODUCT_PRICE_UPDATE: "Precio actualizado",
  PRODUCT_STOCK_UPDATE: "Stock actualizado",
  PRODUCT_DEACTIVATE: "Producto dado de baja",
  PRODUCT_BULK_INCREASE: "Aumento masivo",
  CATEGORY_CREATE: "Categoría creada",
  CATEGORY_UPDATE: "Categoría actualizada",
  COMBO_CREATE: "Combo creado",
  COMBO_UPDATE: "Combo actualizado",
  COMBO_DEACTIVATE: "Combo dado de baja",
  ORDER_STATUS_UPDATE: "Estado de pedido",
  THEME_UPDATE: "Tema actualizado",
  THEME_SCHEDULE_CREATE: "Festividad programada",
  THEME_SCHEDULE_UPDATE: "Festividad actualizada",
  THEME_SCHEDULE_DELETE: "Festividad eliminada",
  STORE_CONFIG_UPDATE: "Configuración guardada",
  USER_CREATE: "Usuario creado",
  USER_UPDATE: "Usuario actualizado",
  UPLOAD_IMAGE: "Imagen subida",
  LOGIN_SUCCESS: "Inicio de sesión",
  LOGIN_FAILED: "Intento de acceso fallido",
  LOGIN_BLOCKED: "Cuenta bloqueada",
  LOGIN_RATE_LIMITED: "Acceso limitado por IP",
  LOGIN_2FA_FAILED: "Código 2FA inválido",
  LOGOUT: "Cierre de sesión",
  TOTP_SETUP: "2FA configurado",
  TOTP_ENABLED: "2FA activado",
};

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const params = await searchParams;
  const action = params.action?.trim().slice(0, 80) || undefined;

  const logs = await prisma.auditLog.findMany({
    where: action ? { action } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, email: true } } },
  });

  const actions = await prisma.auditLog.findMany({
    distinct: ["action"],
    orderBy: { action: "asc" },
    select: { action: true },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">Auditoría</h1>
        <p className="muted-text text-sm">
          Registro de los últimos 100 cambios. Nunca se guardan contraseñas ni secretos.
        </p>
      </div>

      <nav className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Filtrar auditoría">
        <a
          href="/admin/auditoria"
          className={`min-h-10 shrink-0 rounded-full px-3 text-xs font-bold ${!action ? "btn-primary" : "btn-outline"}`}
        >
          Todas
        </a>
        {actions.map((item) => (
          <a
            key={item.action}
            href={`/admin/auditoria?action=${encodeURIComponent(item.action)}`}
            className={`min-h-10 shrink-0 rounded-full px-3 text-xs font-bold ${action === item.action ? "btn-primary" : "btn-outline"}`}
          >
            {actionLabels[item.action] ?? item.action}
          </a>
        ))}
      </nav>

      <div className="surface-card rounded-2xl p-4">
        {logs.length === 0 ? (
          <p className="muted-text py-8 text-center text-sm">No hay eventos registrados.</p>
        ) : (
          <div className="no-scrollbar overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="muted-text uppercase tracking-wider">
                <tr>
                  <th className="py-2">Cuándo</th>
                  <th className="py-2">Acción</th>
                  <th className="py-2">Usuario</th>
                  <th className="py-2">Detalle</th>
                  <th className="py-2">IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-t border-[var(--border-color)] align-top">
                    <td className="muted-text py-2 pr-3 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("es-AR")}
                    </td>
                    <td className="py-2 pr-3 font-bold">
                      {actionLabels[log.action] ?? log.action}
                    </td>
                    <td className="py-2 pr-3">
                      {log.user?.name ?? "Sistema"}
                      <span className="muted-text block text-[10px]">{log.user?.email}</span>
                    </td>
                    <td className="muted-text py-2 pr-3">
                      <span className="block max-w-xs break-words">
                        {log.entity}
                        {log.entityId ? ` · ${log.entityId}` : ""}
                      </span>
                      {log.metadata && (
                        <span className="block max-w-xs break-all text-[10px] opacity-70">
                          {JSON.stringify(log.metadata)}
                        </span>
                      )}
                    </td>
                    <td className="muted-text py-2">{log.ipAddress ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
