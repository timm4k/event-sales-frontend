import { FoilSurface } from "../../effects/FoilSurface";
import { useLayoutEffect, useRef } from "react";
import { AuthForm } from "./AuthForm";
import type { AuthMode } from "./authLocation";

type AuthDialogProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
};

export function AuthDialog({ mode, onModeChange, onClose }: AuthDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();

    return () => {
      dialog.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    ref.current
      ?.querySelector<HTMLInputElement>(mode === "register" ? "#username" : "#email")
      ?.focus({ preventScroll: true });
  }, [mode]);

  return (
    <dialog
      ref={ref}
      className="auth-dialog"
      aria-labelledby="auth-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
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
        >
          ×
        </button>
        <AuthForm key={mode} mode={mode} onModeChange={onModeChange} onLoggedIn={onClose} />
        <div className="auth-stub" aria-hidden="true">
          <span className="auth-stub-label brand-script">Tiqora</span>
          <span className="auth-barcode" />
        </div>
      </div>
    </dialog>
  );
}
