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

    let canvas: HTMLCanvasElement | undefined;
    let renderer: ReturnType<typeof createFoilRenderer> = null;
    let resize: ResizeObserver | undefined;
    let initializeCanvas = canvasEnabled;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let visible = false;
    let frame = 0;
    let lastTime = 0;
    let pointer: { x: number; y: number } | null = null;
    let renderedX = "0.000";
    let renderedY = "0.000";

    function requestDraw() {
      if (visible && !frame && !document.hidden)
        frame = requestAnimationFrame(draw);
    }

    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) return;

      if (initializeCanvas) {
        initializeCanvas = false;
        const layerCanvas = document.createElement("canvas");
        layerCanvas.className = "foil-light";
        renderer = createFoilRenderer(layerCanvas);
        if (renderer) {
          canvas = layerCanvas;
          layer.appendChild(canvas);
          resize = new ResizeObserver(requestDraw);
          resize.observe(layer);
        }
      }

      if (pointer) {
        const bounds = layer.getBoundingClientRect();
        if (bounds.width && bounds.height) {
          targetX = Math.min(
            1,
            Math.max(-1, ((pointer.x - bounds.left) / bounds.width) * 2 - 1),
          );
          targetY = Math.min(
            1,
            Math.max(-1, ((pointer.y - bounds.top) / bounds.height) * 2 - 1),
          );
        }
        pointer = null;
      }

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

      const nextX = x.toFixed(3);
      const nextY = y.toFixed(3);
      if (nextX !== renderedX || nextY !== renderedY) {
        host.style.setProperty("--foil-x", nextX);
        host.style.setProperty("--foil-y", nextY);
        renderedX = nextX;
        renderedY = nextY;
      }
      renderer?.draw(x, y);

      if (Math.hypot(x - targetX, y - targetY) > 0.012) {
        requestDraw();
      } else {
        lastTime = 0;
      }
    };

    function follow(event: PointerEvent) {
      if (reducedMotion.matches || event.pointerType === "touch") return;

      pointer = { x: event.clientX, y: event.clientY };
      requestDraw();
    }

    function settle() {
      pointer = null;
      targetX = targetY = 0;
      requestDraw();
    }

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
      resize?.disconnect();
      visibility.disconnect();
      host.removeEventListener("pointermove", follow);
      host.removeEventListener("pointerleave", settle);
      window.removeEventListener("blur", settle);
      document.removeEventListener("visibilitychange", requestDraw);
      reducedMotion.removeEventListener("change", settle);
      renderer?.dispose();
      canvas?.remove();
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
