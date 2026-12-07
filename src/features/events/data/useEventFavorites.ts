import { useContext, useSyncExternalStore } from "react";
import { AuthSessionContext } from "../../auth/AuthSessionContext";

const prefix = "tiqora.favoriteEvents.";
const listeners = new Set<() => void>();
const lists = new Map<string, readonly string[]>();
const empty: readonly string[] = [];

function accountId(token: string) {
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    const id = claims.sub ?? claims.nameid ?? claims["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"];
    return typeof id === "string" && id ? id : "";
  } catch {
    return "";
  }
}

function browserStorage(key: string) {
  return key.startsWith("account.") ? localStorage : sessionStorage;
}

function getFavorites(key: string): readonly string[] {
  const cached = lists.get(key);
  if (cached) return cached;
  let favorites: readonly string[] = empty;
  try {
    const stored: unknown = key === "guest" || key.startsWith("account.")
      ? JSON.parse(browserStorage(key).getItem(prefix + key) ?? "[]") : [];
    if (Array.isArray(stored)) favorites = stored.filter((id): id is string => typeof id === "string");
  } catch {
    // Keep the list usable in memory.
  }
  lists.set(key, favorites);
  return favorites;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function syncAccount(event: StorageEvent) {
    if (event.key?.startsWith(prefix + "account.")) {
      lists.delete(event.key.slice(prefix.length));
      listener();
    }
  }
  window.addEventListener("storage", syncAccount);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", syncAccount);
  };
}

export function useEventFavorites() {
  const { accessToken, email, restoring } = useContext(AuthSessionContext);
  const account = accessToken ? accountId(accessToken) || email.trim().toLowerCase() : "";
  const key = account ? `account.${encodeURIComponent(account)}` : accessToken ? accessToken : "guest";
  const favorites = useSyncExternalStore(subscribe, () => restoring ? empty : getFavorites(key));

  function toggleFavorite(id: string) {
    if (restoring) return;
    const previous = getFavorites(key);
    const next = previous.includes(id) ? previous.filter((favorite) => favorite !== id) : [...previous, id];
    lists.set(key, next);
    try {
      if (account || !accessToken) browserStorage(key).setItem(prefix + key, JSON.stringify(next));
    } catch {
      // Keep the updated list in memory.
    }
    listeners.forEach((listener) => listener());
  }

  return { favorites, toggleFavorite };
}
