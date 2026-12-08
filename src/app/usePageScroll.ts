import { useLayoutEffect, useRef } from "react";

const scrollKey = "tiqora.reloadScroll";

export function scrollToTop() {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  window.scrollTo({
    top: 0,
    behavior: reduceMotion ? "instant" : "smooth",
  });
}

export function usePageScroll(pathname: string) {
  const previousPath = useRef(pathname);

  useLayoutEffect(() => {
    let pendingPosition: number | undefined;

    function savePosition() {
      try {
        sessionStorage.setItem(
          scrollKey,
          JSON.stringify({
            url: location.href,
            top: pendingPosition ?? window.scrollY,
          }),
        );
      } catch {
        // native scroll restoration remains available without storage
      }
    }

    window.addEventListener("pagehide", savePosition);

    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      window.scrollTo(0, 0);
    } else if (
      performance
        .getEntriesByType("navigation")
        .some(
          (entry) => (entry as PerformanceNavigationTiming).type === "reload",
        )
    ) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(scrollKey) ?? "null");
        if (
          saved?.url === location.href &&
          Number.isFinite(saved.top) &&
          saved.top > 0
        ) {
          pendingPosition = saved.top;
        }
      } catch {
        // native scroll restoration remains available without storage
      }
    }

    const top = pendingPosition;
    const root = document.getElementById("root");
    if (top === undefined || !root) {
      return () => window.removeEventListener("pagehide", savePosition);
    }

    const nativeRestoration = history.scrollRestoration;
    const originalMinHeight = document.body.style.minHeight;
    const inputEvents = [
      "wheel",
      "touchstart",
      "pointerdown",
      "keydown",
    ] as const;
    let active = true;
    let fontsReady = document.fonts.status === "loaded";
    history.scrollRestoration = "manual";

    function finish() {
      if (!active) return;
      active = false;
      pendingPosition = undefined;
      observer.disconnect();
      clearTimeout(timeout);
      for (const event of inputEvents)
        window.removeEventListener(event, finish);
      document.body.style.minHeight = originalMinHeight;
      history.scrollRestoration = nativeRestoration;
    }

    function restore() {
      if (!active || top === undefined) return;
      // keep saved offset reachable while route renders its content
      const minimumHeight = top + window.innerHeight;
      document.body.style.minHeight = `${minimumHeight}px`;
      window.scrollTo(0, top);
      if (fontsReady && root && root.offsetHeight >= minimumHeight) finish();
    }

    const observer = new ResizeObserver(restore);
    const timeout = window.setTimeout(finish, 6000);
    for (const event of inputEvents) {
      window.addEventListener(event, finish, { passive: true });
    }
    observer.observe(root);
    void document.fonts.ready.then(() => {
      fontsReady = true;
      restore();
    });
    restore();

    return () => {
      finish();
      window.removeEventListener("pagehide", savePosition);
    };
  }, [pathname]);
}
