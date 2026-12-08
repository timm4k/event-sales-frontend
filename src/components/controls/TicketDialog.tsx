import { useLayoutEffect, useRef, type ReactNode } from "react";
import { FoilSurface } from "../../effects/FoilSurface";

export function TicketDialog({
  titleId,
  onClose,
  focusTarget,
  compact,
  busy,
  children,
}: {
  titleId: string;
  onClose: () => void;
  focusTarget?: string;
  compact?: boolean;
  busy?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    if (focusTarget)
      ref.current
        ?.querySelector<HTMLElement>(focusTarget)
        ?.focus({ preventScroll: true });
  }, [focusTarget]);

  return (
    <dialog
      ref={ref}
      className={compact ? "auth-dialog ticket-dialog--compact" : "auth-dialog"}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose();
      }}
    >
      <div className="auth-ticket">
        <div className="auth-stock auth-rim" aria-hidden="true" />
        <div
          className="auth-stock auth-rim auth-rim-upper"
          aria-hidden="true"
        />
        <FoilSurface className="auth-stock" />
        <button
          type="button"
          className="auth-close"
          aria-label="Close"
          onClick={onClose}
          disabled={busy}
        >
          ×
        </button>
        {children}
        <div className="auth-stub" aria-hidden="true">
          <span className="auth-stub-label brand-script">Tiqora</span>
          <span className="auth-barcode" />
        </div>
      </div>
    </dialog>
  );
}
