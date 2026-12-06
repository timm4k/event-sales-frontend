import { useEffect, useRef } from "react";
import { createFoilRenderer } from "./foilRenderer";

export function FoilSurface({
  className = "",
  canvasEnabled = true,
}: {
  className?: string;
  canvasEnabled?: boolean;
}) {
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = surface.current;
    const host = layer?.parentElement;
    if (!layer || !host) return;

    const canvas = document.createElement("canvas");
    canvas.className = "foil-light";
    const renderer = canvasEnabled ? createFoilRenderer(canvas) : null;
    if (renderer) layer.appendChild(canvas);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let visible = false;
    let frame = 0;
    let lastTime = 0;

    function requestDraw() {
      if (visible && !frame && !document.hidden)
        frame = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;

      const delta = lastTime
        ? Math.min((now - lastTime) / 1000, 0.025)
        : 1 / 60;
      lastTime = now;

      if (reducedMotion.matches) {
        x = targetX = 0;
        y = targetY = 0;
      } else {
        const smoothing = 1 - Math.exp(-8 * delta);
        x += (targetX - x) * smoothing;
        y += (targetY - y) * smoothing;
      }

      host?.style.setProperty("--foil-x", x.toFixed(3));
      host?.style.setProperty("--foil-y", y.toFixed(3));
      renderer?.draw(x, y);

      if (Math.hypot(x - targetX, y - targetY) > 0.012) {
        requestDraw();
      } else {
        lastTime = 0;
      }
    }

    function follow(event: PointerEvent) {
      if (reducedMotion.matches || event.pointerType === "touch") return;

      const bounds = layer?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height) return;

      targetX = Math.min(
        1,
        Math.max(-1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1),
      );
      targetY = Math.min(
        1,
        Math.max(-1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1),
      );
      requestDraw();
    }

    function settle() {
      targetX = targetY = 0;
      requestDraw();
    }

    const resize = new ResizeObserver(requestDraw);
    resize.observe(layer);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestDraw();
    });
    visibility.observe(host);
    host.addEventListener("pointermove", follow);
    host.addEventListener("pointerleave", settle);
    window.addEventListener("blur", settle);
    document.addEventListener("visibilitychange", requestDraw);
    reducedMotion.addEventListener("change", settle);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      host.removeEventListener("pointermove", follow);
      host.removeEventListener("pointerleave", settle);
      window.removeEventListener("blur", settle);
      document.removeEventListener("visibilitychange", requestDraw);
      reducedMotion.removeEventListener("change", settle);
      renderer?.dispose();
      canvas.remove();
      host.style.removeProperty("--foil-x");
      host.style.removeProperty("--foil-y");
    };
  }, [canvasEnabled]);

  return (
    <div
      className={className ? `foil-surface ${className}` : "foil-surface"}
      ref={surface}
      aria-hidden="true"
    />
  );
}
