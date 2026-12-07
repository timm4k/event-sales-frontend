import { apiErrorMessage } from "../../api/apiResponse";
import { maxEmailLength, validateEmail } from "./validateEmail";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { resendConfirmation } from "./authApi";

export function ResendConfirmationForm({ email = "" }: { email?: string }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [invalidEmail, setInvalidEmail] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const input = event.currentTarget.elements.namedItem(
      "email",
    ) as HTMLInputElement;
    setStatus("");
    const invalidAddress = validateEmail(input);
    setInvalidEmail(Boolean(invalidAddress));
    if (invalidAddress) {
      setError(invalidAddress);
      input.focus();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      await resendConfirmation(input.value.trim(), controller.signal);
      if (!controller.signal.aborted)
        setStatus(
          "If your account needs confirmation, a new link has been sent.",
        );
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          apiErrorMessage(
            failure,
            "Unable to resend the link. Check your connection and try again.",
          ),
        );
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={submit}>
      <label className="auth-field">
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          defaultValue={email}
          maxLength={maxEmailLength}
          aria-invalid={invalidEmail}
          onChange={() => {
            setInvalidEmail(false);
            setError("");
          }}
        />
      </label>
      <button
        className="primary-link auth-submit"
        type="submit"
        disabled={pending}
      >
        {pending ? "Sending…" : "Send confirmation link"}
      </button>
      {status && <p role="status">{status}</p>}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
