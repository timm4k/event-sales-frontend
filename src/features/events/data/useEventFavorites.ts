import { useSyncExternalStore } from "react";

const favoritesKey = "tiqora.favoriteEvents";
const listeners = new Set<() => void>();
let favorites: readonly string[] | undefined;

function readFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(favoritesKey) ?? "[]",
    );
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function getFavorites() {
  return (favorites ??= readFavorites());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function toggleFavorite(id: string) {
  const previous = getFavorites();
  favorites = previous.includes(id)
    ? previous.filter((favorite) => favorite !== id)
    : [...previous, id];
  try {
    localStorage.setItem(favoritesKey, JSON.stringify(favorites));
  } catch {
    // keep current tab usable when storage unavailable
  }
  listeners.forEach((listener) => listener());
}

export function useEventFavorites() {
  return {
    favorites: useSyncExternalStore(subscribe, getFavorites),
    toggleFavorite,
  };
}
