import { useEffect, useRef, useState, type FormEvent } from "react";
import { resendConfirmation } from "./authApi";

export function ResendConfirmationForm({ email = "" }: { email?: string }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const address = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setStatus("");
    setError("");
    try {
      await resendConfirmation(address, controller.signal);
      if (!controller.signal.aborted) setStatus("If your account needs confirmation, a new link has been sent.");
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to resend the link.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <label className="auth-field">
        Email address
        <input type="email" name="email" autoComplete="email" required defaultValue={email} />
      </label>
      <button className="primary-link auth-submit" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send confirmation link"}
      </button>
      {status && <p role="status">{status}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </form>
  );
}
