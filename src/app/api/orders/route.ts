import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ORDER_RATE_LIMIT, orderSchema } from "@/lib/validation";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_ITEMS = 50;

type CartLine = { kind: "product" | "combo"; id: string; quantity: number };

function clientIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message.startsWith("VALIDACION:")) {
    return error.message.slice("VALIDACION:".length);
  }
  return "No se pudo procesar el pedido. Intentá de nuevo.";
}

export async function POST(request: NextRequest) {
  const rate = await consumeRateLimit({
    bucket: "orders",
    key: clientIp(request),
    limit: ORDER_RATE_LIMIT.limit,
    windowMs: ORDER_RATE_LIMIT.windowMs,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Demasiados pedidos. Probá en unos minutos." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos. Revisá nombre, teléfono y dirección." },
      { status: 400 },
    );
  }
  const input = parsed.data;

  if (input.deliveryType === "delivery" && !input.address) {
    return NextResponse.json(
      { error: "VALIDACION:La dirección de entrega es obligatoria para delivery." },
      { status: 400 },
    );
  }

  // Honeypot: respondemos éxito falso para no revelar el mecanismo al bot.
  if (input.company) {
    return NextResponse.json({
      ok: true,
      orderNumber: "MTB-BOT",
      whatsappUrl: "about:blank",
      total: 0,
      items: [],
    });
  }

  const cartRaw = input.cart;
  if (!cartRaw || cartRaw.length === 0 || cartRaw.length > MAX_ITEMS) {
    return NextResponse.json(
      { error: "VALIDACION:El carrito está vacío o es demasiado grande." },
      { status: 400 },
    );
  }
  const lines: CartLine[] = cartRaw.map((item) => ({
    kind: item.kind,
    id: item.id,
    quantity: item.quantity,
  }));

  try {
    const result = await prisma.$transaction(async (tx) => {
      const store = await tx.storeConfig.findFirst();
      if (!store || store.maintenanceMode) {
        throw new Error("VALIDACION:La tienda está temporalmente cerrada.");
      }
      if (input.deliveryType === "delivery" && !store.deliveryEnabled) {
        throw new Error("VALIDACION:El delivery está deshabilitado por ahora.");
      }

      const productIds = lines.filter((line) => line.kind === "product").map((line) => line.id);
      const comboIds = lines.filter((line) => line.kind === "combo").map((line) => line.id);

      const [products, combos] = await Promise.all([
        productIds.length
          ? tx.product.findMany({ where: { id: { in: productIds }, isActive: true } })
          : Promise.resolve([]),
        comboIds.length
          ? tx.combo.findMany({
              where: {
                id: { in: comboIds },
                isActive: true,
                OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }],
                AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] }],
              },
            })
          : Promise.resolve([]),
      ]);

      const productMap = new Map(products.map((product) => [product.id, product]));
      const comboMap = new Map(combos.map((combo) => [combo.id, combo]));

      type Snapshot = {
        kind: "product" | "combo";
        id: string;
        title: string;
        price: number;
        quantity: number;
      };
      const snapshots: Snapshot[] = [];
      const seen = new Set<string>();

      for (const line of lines) {
        const key = `${line.kind}:${line.id}`;
        if (seen.has(key)) throw new Error("VALIDACION:Hay productos duplicados en el carrito.");
        seen.add(key);

        if (line.kind === "product") {
          const product = productMap.get(line.id);
          if (!product) throw new Error("VALIDACION:Uno de los productos ya no está disponible.");
          snapshots.push({
            kind: "product",
            id: product.id,
            title: product.name,
            price: product.price,
            quantity: line.quantity,
          });
        } else {
          const combo = comboMap.get(line.id);
          if (!combo) throw new Error("VALIDACION:Uno de los combos ya no está disponible.");
          snapshots.push({
            kind: "combo",
            id: combo.id,
            title: combo.name,
            price: combo.price,
            quantity: line.quantity,
          });
        }
      }

      // Calculamos el consumo real de stock de cada producto (combos incluidos).
      const comboItems = comboIds.length
        ? await tx.comboItem.findMany({ where: { comboId: { in: comboIds } } })
        : [];
      const productConsumption = new Map<string, number>();
      for (const snapshot of snapshots) {
        if (snapshot.kind === "product") {
          productConsumption.set(
            snapshot.id,
            (productConsumption.get(snapshot.id) ?? 0) + snapshot.quantity,
          );
        } else {
          for (const item of comboItems.filter((i) => i.comboId === snapshot.id)) {
            productConsumption.set(
              item.productId,
              (productConsumption.get(item.productId) ?? 0) +
                item.quantity * snapshot.quantity,
            );
          }
        }
      }

      for (const [productId, needed] of productConsumption) {
        const result = await tx.product.updateMany({
          where: { id: productId, isActive: true, stock: { gte: needed } },
          data: { stock: { decrement: needed } },
        });
        if (result.count !== 1) {
          throw new Error("VALIDACION:Stock insuficiente. Revisá el carrito y volvé a intentar.");
        }
      }

      const subtotal = snapshots.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      const deliveryFee =
        input.deliveryType === "delivery" && store.deliveryEnabled
          ? store.deliveryFee
          : 0;
      const total = subtotal + deliveryFee;

      // MTB-XXXX derivado de UUID: 8 caracteres hexadecimales en mayúsculas.
      let orderNumber = "";
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidate = `MTB-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
        const exists = await tx.order.findUnique({ where: { orderNumber: candidate } });
        if (!exists) {
          orderNumber = candidate;
          break;
        }
      }
      if (!orderNumber) throw new Error("No se pudo generar el número de pedido.");

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          deliveryType: input.deliveryType === "delivery" ? "DELIVERY" : "PICKUP",
          address: input.address,
          notes: input.notes,
          paymentMethod: input.paymentMethod ?? "EFECTIVO",
          subtotal,
          deliveryFee,
          total,
          items: {
            create: snapshots.map((item) => ({
              ...(item.kind === "product"
                ? { productId: item.id }
                : { comboId: item.id }),
              titleSnapshot: item.title,
              unitPriceSnapshot: item.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      return { order, store, snapshots, deliveryFee };
    });

    const { order, store, snapshots, deliveryFee } = result;
    const money = (cents: number) => `$${(cents / 100).toLocaleString("es-AR")}`;
    const detail = snapshots
      .map((item) => `• ${item.quantity}x ${item.title} — ${money(item.price * item.quantity)}`)
      .join("\n");
    const deliveryLabel = order.deliveryType === "DELIVERY" ? "Delivery" : "Retiro en local";
    const message = [
      `Hola! Soy ${order.customerName}. Quiero hacer el pedido ${order.orderNumber} de Kiosco Matoba:`,
      "",
      detail,
      "",
      deliveryFee > 0 ? `Envío: ${money(deliveryFee)}` : null,
      `TOTAL: ${money(order.total)}`,
      "",
      `Modalidad: ${deliveryLabel}`,
      `Pago: ${order.paymentMethod === "TRANSFERENCIA" ? "Transferencia" : "Efectivo"}`,
      ...(order.address ? [`Dirección: ${order.address}`] : []),
      `Teléfono: ${order.customerPhone}`,
      ...(order.notes ? [`Observaciones: ${order.notes}`] : []),
      ...(store.transferAlias ? [`Alias para transferencia: ${store.transferAlias}`] : []),
      "",
      "Por favor confirmá disponibilidad y horario de entrega. ¡Gracias!",
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const whatsappUrl = `https://wa.me/${store.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

    return NextResponse.json({
      ok: true,
      orderNumber: order.orderNumber,
      whatsappUrl,
      total: order.total,
      items: order.items.map((item) => ({
        name: item.titleSnapshot,
        quantity: item.quantity,
      })),
    });
  } catch (error) {
    console.error("[orders] error al crear pedido", error);
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}
