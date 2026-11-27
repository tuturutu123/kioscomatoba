"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Diferencia el render del servidor del del cliente sin setState en un effect. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
