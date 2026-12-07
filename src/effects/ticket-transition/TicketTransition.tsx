import {
  useCallback,
  useLayoutEffect,
  useRef,
  type CSSProperties,
} from "react";
import { ticketTransitionMs } from "./ticketMotion";
import { createTicketTransitionRenderer } from "./ticketTransitionRenderer";

const fallbackTickets = [
  "transition-ticket--main",
  "transition-ticket--upper-left",
  "transition-ticket--upper-right",
  "transition-ticket--lower-left",
  "transition-ticket--lower-right",
];

export function TicketTransition({ onFinish }: { onFinish: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const complete = useRef(false);

  const finish = useCallback(() => {
    if (complete.current) return;
    complete.current = true;
    onFinish();
  }, [onFinish]);

  useLayoutEffect(() => {
    const stage = dialog.current;
    const canvas = surface.current;
    if (!stage || !canvas) return;

    stage.dataset.renderer = "css";
    stage.showModal();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof createTicketTransitionRenderer> = null;
    const start = performance.now();
    let frame = 0;
    let cursorX = 0;
    let cursorY = 0;
    let x = 0;
    let y = 0;

    function follow(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      cursorX = (event.clientX / window.innerWidth) * 2 - 1;
      cursorY = 1 - (event.clientY / window.innerHeight) * 2;
    }

    const draw = (now: number) => {
      if (complete.current) return;
      const progress = Math.min(1, (now - start) / ticketTransitionMs);
      x += (cursorX - x) * 0.12;
      y += (cursorY - y) * 0.12;

      if (renderer) {
        if (renderer.draw(progress, x, y)) {
          if (stage.dataset.renderer !== "webgl")
            stage.dataset.renderer = "webgl";
        } else {
          renderer.dispose();
          renderer = null;
          stage.dataset.renderer = "css";
        }
      }
      if (progress < 1 && renderer) frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame((now) => {
      if (complete.current || motion.matches) return;
      try {
        renderer = createTicketTransitionRenderer(canvas);
      } catch {
        stage.dataset.renderer = "css";
      }
      draw(now);
    });

    const timer = window.setTimeout(finish, ticketTransitionMs);
    window.addEventListener("pointermove", follow, { passive: true });
    motion.addEventListener("change", finish);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      renderer?.dispose();
      window.removeEventListener("pointermove", follow);
      motion.removeEventListener("change", finish);
      stage.close();
    };
  }, [finish]);

  return (
    <dialog
      ref={dialog}
      className="ticket-transition"
      aria-label="Opening events"
      style={
        {
          "--ticket-transition-duration": `${ticketTransitionMs}ms`,
        } as CSSProperties
      }
      onCancel={(event) => {
        event.preventDefault();
        finish();
      }}
    >
      <canvas
        ref={surface}
        className="ticket-transition-canvas"
        aria-hidden="true"
      />
      <div className="ticket-transition-fallback" aria-hidden="true">
        {fallbackTickets.map((className, index) => (
          <div className={`transition-ticket ${className}`} key={className}>
            <div className="transition-ticket-body">
              {index === 0 && <span className="brand-script">Tiqora</span>}
            </div>
            <div className="transition-ticket-stub" />
          </div>
        ))}
      </div>
    </dialog>
  );
}
