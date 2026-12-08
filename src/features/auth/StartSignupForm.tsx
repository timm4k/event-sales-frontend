import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiErrorMessage } from "../../api/apiResponse";
import { startSignup } from "./authApi";
import { maxEmailLength, validateEmail } from "./validateEmail";

export function StartSignupForm({ onLogIn }: { onLogIn: () => void }) {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const input = event.currentTarget.elements.namedItem(
      "email",
    ) as HTMLInputElement;
    const invalid = validateEmail(input);
    setError(invalid ?? "");
    setSent(false);
    if (invalid) {
      input.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      await startSignup(input.value.trim(), controller.signal);
      if (!controller.signal.aborted) setSent(true);
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          apiErrorMessage(
            failure,
            "Unable to send the signup link. Please try again.",
          ),
        );
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="auth-form-panel">
      <h2 id="auth-title" className="display-heading">
        Sign up
      </h2>
      <p className="auth-switch">
        Already have an account?{" "}
        <button type="button" onClick={onLogIn}>
          Log in
        </button>
      </p>
      <form className="auth-form" noValidate onSubmit={submit}>
        <label className="auth-field" htmlFor="email">
          Email address
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={maxEmailLength}
            disabled={busy}
            onChange={() => {
              setError("");
              setSent(false);
            }}
          />
        </label>
        <button
          className="primary-link auth-submit"
          type="submit"
          disabled={busy}
        >
          {busy
            ? "Sending…"
            : sent
              ? "Send another link"
              : "Send confirmation link"}
        </button>
        {sent && (
          <p role="status">
            Check your inbox for a confirmation link. If you don’t see it, check
            your spam folder.
          </p>
        )}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
