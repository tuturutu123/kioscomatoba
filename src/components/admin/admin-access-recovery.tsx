"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, ShieldAlert } from "lucide-react";

/**
 * Reemplazo del antiguo `<main>No autorizado</main>` del layout del panel.
 * Nunca deja al usuario frente a texto plano sin navegación: limpia la cookie
 * vencida y vuelve al login, o explica el rechazo por permisos con salidas.
 */
export function AdminAccessRecovery({ status }: { status: 401 | 403 }) {
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(status === 401);
  const expired = status === 401;

  useEffect(() => {
    if (!expired) return;
    let mounted = true;
    (async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Igual se intenta el login: el logout es best-effort acá.
      }
      if (mounted) router.replace("/admin/login");
    })();
    return () => {
      mounted = false;
    };
  }, [expired, router]);

  async function backToLogin() {
    setRedirecting(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Se intenta igual: /admin/login tampoco depende de que esto funcione.
    }
    router.replace("/admin/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 text-[var(--text-main)]">
      <div className="surface-card anim-fade-in w-full max-w-md rounded-2xl p-6 text-center">
        <span className="btn-outline mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
          {expired ? <LogIn size={22} /> : <ShieldAlert size={22} />}
        </span>
        <h1 className="mt-4 text-xl font-black">
          {expired ? "Tu sesión venció" : "Permisos insuficientes"}
        </h1>
        <p className="muted-text mt-2 text-sm">
          {expired
            ? "Tenés que iniciar sesión de nuevo para seguir en el panel."
            : "Tu usuario no tiene acceso a esta sección. Volvé al resumen o cerrá la sesión."}
        </p>
        {expired ? (
          <button
            type="button"
            onClick={backToLogin}
            disabled={redirecting}
            className="btn-primary mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm disabled:opacity-60"
          >
            {redirecting ? "Redirigiendo..." : "Iniciar sesión de nuevo"}
          </button>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            <a href="/admin" className="btn-primary flex min-h-11 items-center justify-center rounded-xl text-sm">
              Volver al resumen
            </a>
            <button
              type="button"
              onClick={backToLogin}
              className="btn-outline flex min-h-11 items-center justify-center rounded-xl text-sm"
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
