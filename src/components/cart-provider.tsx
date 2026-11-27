"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export type CartItem = {
  kind: "product" | "combo";
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
};

type CartState = {
  items: CartItem[];
  totalCents: number;
  totalItems: number;
  add: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "matoba-cart-v1";
const CART_EVENT = "matoba:cart-change";
const CartContext = createContext<CartState | null>(null);

// Si localStorage está bloqueado, el carrito sigue funcionando en memoria.
let memoryCart: string | null = null;

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CartItem>;
  return (
    (item.kind === "product" || item.kind === "combo") &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    Number.isInteger(item.price) &&
    item.price >= 0 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= 99
  );
}

function parseItems(raw: string): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isCartItem)
      .slice(0, 50)
      .map(({ kind, id, name, price, quantity, imageUrl }) => ({
        kind,
        id,
        name,
        price,
        quantity,
        imageUrl,
      }));
  } catch {
    return [];
  }
}

function subscribe(onStoreChange: () => void) {
  const onStorage = () => {
    memoryCart = null;
    onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CART_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CART_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  if (memoryCart !== null) return memoryCart;
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerSnapshot() {
  return "";
}

function writeCart(next: CartItem[]) {
  const serialized = JSON.stringify(next);
  memoryCart = serialized;
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Storage bloqueado o sin espacio: se mantiene solo en memoria.
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const items = useMemo(() => parseItems(raw), [raw]);

  const add = useCallback((item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
    const quantity = item.quantity ?? 1;
    const current = parseItems(getSnapshot());
    const existing = current.find((entry) => entry.id === item.id);
    const next = existing
      ? current.map((entry) =>
          entry.id === item.id
            ? { ...entry, quantity: Math.min(entry.quantity + quantity, 99) }
            : entry,
        )
      : [...current, { ...item, quantity: Math.min(quantity, 99) }].slice(0, 50);
    writeCart(next);
    document.dispatchEvent(new CustomEvent("matoba:cart-open"));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    const current = parseItems(getSnapshot());
    writeCart(
      quantity <= 0
        ? current.filter((entry) => entry.id !== id)
        : current.map((entry) =>
            entry.id === id ? { ...entry, quantity: Math.min(quantity, 99) } : entry,
          ),
    );
  }, []);

  const remove = useCallback((id: string) => {
    writeCart(parseItems(getSnapshot()).filter((entry) => entry.id !== id));
  }, []);

  const clear = useCallback(() => writeCart([]), []);

  const value = useMemo<CartState>(() => {
    const totalCents = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    return {
      items,
      totalCents,
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    };
  }, [items, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider");
  return context;
}
