import { useCallback, useEffect, useState } from "react";
import { refreshSession } from "./authApi";

const sessionKey = "tiqora.signed-in";
const emailKey = "tiqora.sessionEmail";

function hasSession() {
  try {
    return localStorage.getItem(sessionKey) === "1";
  } catch {
    return false;
  }
}

export function useAuthSession() {
  const [accessToken, updateToken] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(hasSession);
  const [email, updateEmail] = useState(() => {
    try {
      return hasSession() ? (sessionStorage.getItem(emailKey) ?? "") : "";
    } catch {
      return "";
    }
  });

  const setAccessToken = useCallback(
    (token: string | null, address?: string) => {
      if (!token || address !== undefined) {
        const nextEmail = token ? (address ?? "") : "";
        updateEmail(nextEmail);
        try {
          if (nextEmail) sessionStorage.setItem(emailKey, nextEmail);
          else sessionStorage.removeItem(emailKey);
        } catch {
          // The current session can still use the email in memory.
        }
      }
      try {
        if (token) localStorage.setItem(sessionKey, "1");
        else localStorage.removeItem(sessionKey);
      } catch {
        // current tab can still use the in-memory session
      }
      updateToken(token);
      setRestoring(false);
    },
    [],
  );

  useEffect(() => {
    if (!restoring) return;
    let subscribed = true;
    void refreshSession().then(
      (token) => {
        if (subscribed) setAccessToken(token);
      },
      () => {
        if (subscribed) setRestoring(false);
      },
    );
    return () => {
      subscribed = false;
    };
  }, [restoring, setAccessToken]);

  useEffect(() => {
    function syncLogout(event: StorageEvent) {
      if (event.key === sessionKey && !event.newValue) {
        setAccessToken(null);
      }
    }

    window.addEventListener("storage", syncLogout);
    return () => window.removeEventListener("storage", syncLogout);
  }, [setAccessToken]);

  return { accessToken, restoring, email, setAccessToken };
}
