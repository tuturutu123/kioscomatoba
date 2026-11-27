"use client";

import { useEffect } from "react";

/** Cachea estáticos en producción: con wifi malo no vuelven a bajar JS/CSS. */
export function ServiceWorker() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator) ||
      window.location.pathname.startsWith("/admin")
    ) {
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Sin service worker la app sigue funcionando normalmente.
    });
  }, []);

  return null;
}
