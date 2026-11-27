import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="promo-text text-6xl font-black">404</p>
      <h1 className="text-2xl font-black">Página no encontrada</h1>
      <p className="muted-text max-w-md text-sm">
        Esa dirección no existe o cambió. Podés seguir comprando desde el catálogo.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="btn-primary min-h-11 rounded-lg px-5 py-2 text-sm font-bold"
        >
          Ir al inicio
        </Link>
        <Link
          href="/catalogo"
          className="btn-outline min-h-11 rounded-lg px-5 py-2 text-sm font-bold"
        >
          Ver catálogo
        </Link>
      </div>
    </main>
  );
}
