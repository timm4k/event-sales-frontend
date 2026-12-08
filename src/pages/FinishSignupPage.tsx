import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { apiErrorMessage } from "../api/apiResponse";
import { TicketDialog } from "../components/controls/TicketDialog";
import { completeSignup, verifySignup } from "../features/auth/authApi";
import {
  PasswordInput,
  PasswordRequirements,
} from "../features/auth/PasswordControls";
import { registrationPasswordError } from "../features/auth/registrationPassword";

export function FinishSignupPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  return <FinishSignup key={token} token={token} />;
}

function FinishSignup({ token }: { token: string }) {
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submission = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    void verifySignup(token, controller.signal).then(
      () => {
        if (!controller.signal.aborted) setVerified(true);
      },
      (failure) => {
        if (!controller.signal.aborted)
          setLinkError(
            apiErrorMessage(
              failure,
              "Unable to verify the signup link. Try again or request a new link.",
            ),
          );
      },
    );
    return () => {
      controller.abort();
      submission.current?.abort();
    };
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verified || submission.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const username = String(data.get("username") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const passwordError = registrationPasswordError(password);
    const invalid = !username
      ? ["username", "Enter a username."]
      : passwordError
        ? ["password", passwordError]
        : password !== data.get("confirmPassword")
          ? ["confirmPassword", "Passwords must match."]
          : undefined;
    if (invalid) {
      const [field, message] = invalid;
      setError(message);
      const input = form.elements.namedItem(field);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    const controller = new AbortController();
    submission.current = controller;
    setBusy(true);
    setError("");
    try {
      await completeSignup(token, username, password, controller.signal);
      if (!controller.signal.aborted)
        navigate("/events", { replace: true, state: { accountCreated: true } });
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          apiErrorMessage(
            failure,
            "Unable to finish signing up. Please try again.",
          ),
        );
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const invalidLink = !token
    ? "Open the confirmation link from your email."
    : linkError;
  return (
    <TicketDialog
      compact
      titleId="finish-signup-title"
      busy={busy}
      focusTarget={verified ? "#finish-username" : undefined}
      onClose={() => navigate("/events", { replace: true })}
    >
      <div className="ticket-confirm-content">
        <h1 id="finish-signup-title" className="display-heading">
          Finish signing up
        </h1>
        {invalidLink ? (
          <>
            <p className="auth-error" role="alert">
              {invalidLink}
            </p>
            <Link
              className="primary-link auth-submit"
              replace
              to="/events?auth=register"
            >
              Request a new link
            </Link>
          </>
        ) : !verified ? (
          <p role="status">Checking your confirmation link…</p>
        ) : (
          <>
            <p>
              Email verified. Choose a username and password for your account.
            </p>
            <form
              className="auth-form"
              noValidate
              onSubmit={submit}
              onChange={() => setError("")}
            >
              <label className="auth-field">
                Username
                <input
                  id="finish-username"
                  name="username"
                  autoComplete="username"
                  required
                  disabled={busy}
                />
              </label>
              <label className="auth-field">
                Password
                <PasswordInput
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  disabled={busy}
                  aria-describedby="finish-password-hint"
                />
                <PasswordRequirements
                  id="finish-password-hint"
                  password={password}
                />
              </label>
              <label className="auth-field">
                Confirm password
                <PasswordInput
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  disabled={busy}
                />
              </label>
              <button
                className="primary-link auth-submit"
                type="submit"
                disabled={busy}
              >
                {busy ? "Creating account…" : "Create account"}
              </button>
              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </TicketDialog>
  );
}
