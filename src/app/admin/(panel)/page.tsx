import Link from "next/link";
import {
  ArrowUpRight,
  Package,
  TriangleAlert,
  Tags,
  ShoppingCart,
  Clock3,
  Radio,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatARS } from "@/lib/money";

export const dynamic = "force-dynamic";

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

const statusLabel: Record<string, string> = {
  PENDING: "Pendiente",
  PREPARING: "Preparando",
  ON_THE_WAY: "En camino",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export default async function AdminDashboardPage() {
  const today = startOfToday();
  const [
    products,
    activeProducts,
    outOfStock,
    offers,
    activeCombos,
    ordersToday,
    pendingOrders,
    revenue,
    recentOrders,
    lowStock,
    theme,
    store,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, stock: { lte: 0 } } }),
    prisma.product.count({ where: { isActive: true, isOffer: true } }),
    prisma.combo.count({ where: { isActive: true } }),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.count({ where: { status: { in: ["PENDING", "PREPARING", "ON_THE_WAY"] } } }),
    prisma.order.aggregate({
      where: { createdAt: { gte: today }, status: { not: "CANCELLED" } },
      _sum: { total: true },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { items: true } } },
    }),
    prisma.product.findMany({
      where: { isActive: true, stock: { gt: 0, lte: 5 } },
      orderBy: { stock: "asc" },
      take: 5,
    }),
    prisma.themeConfig.findFirst(),
    prisma.storeConfig.findFirst(),
  ]);

  const kpis = [
    { label: "Productos activos", value: activeProducts, detail: `${products} en total`, icon: Package },
    { label: "Sin stock", value: outOfStock, detail: "Reponer urgente", icon: TriangleAlert },
    { label: "En oferta", value: offers, detail: `${activeCombos} combos activos`, icon: Tags },
    { label: "Pedidos hoy", value: ordersToday, detail: `${pendingOrders} pendientes`, icon: ShoppingCart },
  ];

  return (
    <div className="space-y-6">
      <div className="anim-fade-in">
        <p className="accent-text text-xs font-black uppercase tracking-[0.25em]">
          Bv. Sarmiento 1898 · Villa María
        </p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Resumen del negocio</h1>
        <p className="muted-text mt-1 text-sm">
          Todo lo que Mirna necesita ver antes de abrir la tienda.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="surface-card anim-fade-up rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="muted-text text-[11px] font-bold uppercase tracking-wider">
                  {kpi.label}
                </span>
                <Icon size={16} className="accent-text" />
              </div>
              <p className="mt-2 text-3xl font-black">{kpi.value}</p>
              <p className="muted-text mt-1 text-[11px]">{kpi.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-black">Últimos pedidos</h2>
            <Link href="/admin/pedidos" className="accent-text flex items-center text-xs font-bold">
              Ver todos <ArrowUpRight size={13} />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="muted-text py-8 text-center text-sm">Todavía no hay pedidos.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{order.orderNumber}</p>
                    <p className="muted-text truncate text-xs">
                      {order.customerName} · {order._count.items} items ·{" "}
                      {order.deliveryType === "DELIVERY" ? "Delivery" : "Retiro"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="price-text text-sm">{formatARS(order.total)}</p>
                    <p className="accent-text text-[10px] font-bold">
                      {statusLabel[order.status] ?? order.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-lg font-black">Caja de hoy</h2>
            <p className="price-text mt-2 text-3xl">{formatARS(revenue._sum.total ?? 0)}</p>
            <p className="muted-text mt-1 text-xs">
              Pedidos confirmados (excluye cancelados).
            </p>
          </div>
          <div className="surface-card rounded-2xl p-5">
            <h2 className="mb-3 text-lg font-black">Stock bajo</h2>
            {lowStock.length === 0 ? (
              <p className="muted-text text-sm">Todo con stock suficiente.</p>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((product) => (
                  <li key={product.id} className="flex justify-between gap-3 text-sm">
                    <span className="truncate">{product.name}</span>
                    <span className="promo-text shrink-0 font-bold">{product.stock} u.</span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/admin/productos"
              className="accent-text mt-4 inline-flex items-center text-xs font-bold"
            >
              Editar precios y stock <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      <div className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Radio size={18} className="accent-text" />
          <div>
            <p className="text-sm font-bold">
              Tema activo: <span className="accent-text">{theme?.activeTheme ?? "default"}</span>
            </p>
            <p className="muted-text text-xs">
              Programación automática: {theme?.autoScheduleEnabled ? "activada" : "desactivada"} ·{" "}
              {store?.maintenanceMode ? "TIENDA EN MANTENIMIENTO" : "Tienda abierta"}
            </p>
          </div>
        </div>
        <Link href="/admin/festividades" className="btn-outline min-h-11 rounded-xl px-4 text-xs font-bold">
          Configurar festividades
        </Link>
      </div>

      <p className="muted-text flex items-center gap-1 text-xs">
        <Clock3 size={13} /> Precios en centavos ARS · actualizado {new Date().toLocaleTimeString("es-AR")}
      </p>
    </div>
  );
}
