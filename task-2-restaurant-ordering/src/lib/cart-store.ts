"use client";

import { useSyncExternalStore } from "react";

export type CartLine = { id: string; quantity: number };
const storageKey = "dinedesk-cart";
const emptyCart: CartLine[] = [];
const listeners = new Set<() => void>();
let previousValue: string | null | undefined;
let cachedCart: CartLine[] = emptyCart;

function getSnapshot() {
  if (typeof window === "undefined") return emptyCart;
  const value = localStorage.getItem(storageKey);
  if (value === previousValue) return cachedCart;
  previousValue = value;
  try {
    const parsed: unknown = value ? JSON.parse(value) : [];
    cachedCart = Array.isArray(parsed)
      ? parsed.flatMap((line) => {
        if (!line || typeof line.id !== "string" || !Number.isInteger(line.quantity) || line.quantity < 1) return [];
        return [{ id: line.id, quantity: Math.min(line.quantity, 30) }];
      })
      : emptyCart;
  } catch {
    localStorage.removeItem(storageKey);
    previousValue = null;
    cachedCart = emptyCart;
  }
  return cachedCart;
}

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      previousValue = undefined;
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, getSnapshot, () => emptyCart);
  function updateCart(updater: (current: CartLine[]) => CartLine[]) {
    const next = updater(getSnapshot());
    const serialized = JSON.stringify(next);
    localStorage.setItem(storageKey, serialized);
    previousValue = serialized;
    cachedCart = next;
    notify();
  }
  return [cart, updateCart] as const;
}
