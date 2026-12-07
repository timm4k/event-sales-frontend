import {
  passwordHint,
  registrationPasswordError,
} from "./registrationPassword";
import { maxEmailLength, validateEmail } from "./validateEmail";
import { ResendConfirmationForm } from "./ResendConfirmationForm";
import { useContext, useEffect, useRef, useState, type FormEvent } from "react";

import { AuthSessionContext } from "./AuthSessionContext";
import { authenticate } from "./authApi";
import type { AuthMode } from "./authLocation";
type Field = "username" | "email" | "password" | "confirmPassword";
type Errors = Partial<Record<Field, string>>;

function validateForm(form: HTMLFormElement, register: boolean): Errors {
  const emailInput = form.elements.namedItem("email") as HTMLInputElement;
  const data = new FormData(form);
  const password = String(data.get("password") ?? "");
  const errors: Errors = {};

  if (register && !String(data.get("username") ?? "").trim()) {
    errors.username = "Enter a username.";
  }

  const emailError = validateEmail(emailInput);
  if (emailError) errors.email = emailError;

  if (!password) {
    errors.password = "Enter your password.";
  } else if (register) {
    const error = registrationPasswordError(password);
    if (error) errors.password = error;
  }

  if (register) {
    const confirmation = form.elements.namedItem(
      "confirmPassword",
    ) as HTMLInputElement;

    if (!confirmation.value) {
      errors.confirmPassword = "Confirm your password.";
    } else if (confirmation.value !== password) {
      errors.confirmPassword = "Passwords must match.";
    }
  }

  return errors;
}

export function AuthForm({
  mode,
  onModeChange,
  onLoggedIn,
}: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onLoggedIn: () => void;
}) {
  const register = mode === "register";
  const title = register ? "Sign up" : "Log in";
  const [errors, setErrors] = useState<Errors>({});
  const [showPassword, setShowPassword] = useState(false);
  const { setAccessToken } = useContext(AuthSessionContext);
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState("");
  const [attemptedEmail, setAttemptedEmail] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  function checkField(field: Field, form: HTMLFormElement | null) {
    if (!form) return;
    const next = validateForm(form, register);
    setErrors((previous) => ({
      ...previous,
      [field]: next[field],
      ...(field === "password" && previous.confirmPassword
        ? { confirmPassword: next.confirmPassword }
        : {}),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    setAuthError("");
    const form = event.currentTarget;
    const next = validateForm(form, register);
    const firstError = Object.keys(next)[0];

    setErrors(next);

    if (firstError) {
      requestAnimationFrame(() =>
        (
          form.elements.namedItem(firstError) as HTMLInputElement | null
        )?.focus(),
      );
      return;
    }

    const data = new FormData(form);
    const controller = new AbortController();
    request.current = controller;
    setPending(true);

    try {
      const credentials = {
        email: String(data.get("email") ?? "").trim(),
        password: String(data.get("password") ?? ""),
      };
      setAttemptedEmail(credentials.email);
      const result = await authenticate(
        register
          ? {
              mode: "register",
              credentials: {
                ...credentials,
                username: String(data.get("username") ?? "").trim(),
              },
            }
          : { mode: "login", credentials },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if (result.status === "confirmation-required") {
        setConfirmation(credentials.email);
        return;
      }
      setAccessToken(result.accessToken, credentials.email);
      onLoggedIn();
    } catch (error) {
      if (!controller.signal.aborted) {
        setAuthError(
          error instanceof TypeError
            ? "Couldn’t reach Tiqora. Check your connection and try again."
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
        );
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  if (confirmation) {
    return (
      <div className="ticket-confirm-content">
        <h2 id="auth-title" className="display-heading">
          Check your email
        </h2>
        <p>Open the link sent to {confirmation} to finish signing up.</p>
        <ResendConfirmationForm email={confirmation} />
        <button
          type="button"
          className="workspace-secondary-button"
          onClick={() => onModeChange("login")}
        >
          Back to log in
        </button>
      </div>
    );
  }

  function fieldProps(field: Field) {
    return {
      id: field,
      name: field,
      required: true,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] ? `${field}-error` : undefined,
      onBlur:
        field === "email" || field === "username"
          ? undefined
          : (event: FormEvent<HTMLInputElement>) =>
              checkField(field, event.currentTarget.form),
      onChange: (event: FormEvent<HTMLInputElement>) => {
        setAuthError("");
        if (errors[field] || (field === "password" && errors.confirmPassword)) {
          checkField(field, event.currentTarget.form);
        }
      },
    };
  }

  return (
    <div className="auth-form-panel">
      <h2 id="auth-title" className="display-heading">
        {title}
      </h2>
      <p className="auth-switch">
        {register ? "Already have an account?" : "New to Tiqora?"}{" "}
        <button
          type="button"
          onClick={() => onModeChange(register ? "login" : "register")}
        >
          {register ? "Log in" : "Sign up"}
        </button>
      </p>

      <form
        className="auth-form"
        onSubmit={submit}
        noValidate
        aria-busy={pending}
      >
        {register && (
          <div className="auth-field">
            <label htmlFor="username">Username</label>
            <input
              {...fieldProps("username")}
              type="text"
              autoComplete="username"
            />
            {errors.username && (
              <p className="auth-error" id="username-error">
                {errors.username}
              </p>
            )}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            maxLength={maxEmailLength}
            placeholder="you@example.com"
          />
          {errors.email && (
            <p className="auth-error" id="email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <div className="auth-password">
            <input
              {...fieldProps("password")}
              aria-describedby={
                errors.password
                  ? "password-error"
                  : register
                    ? "password-hint"
                    : undefined
              }
              type={showPassword ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {showPassword ? (
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9 5.4A11 11 0 0112 5c5 0 9 4 10 7a13 13 0 01-3 3.7M6 6.5A15 15 0 002 12c1 3 5 7 10 7a11 11 0 004.1-.8" />
                ) : (
                  <>
                    <path d="M2 12c1-3 5-7 10-7s9 4 10 7c-1 3-5 7-10 7s-9-4-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
          {errors.password ? (
            <p className="auth-error" id="password-error">
              {errors.password}
            </p>
          ) : register ? (
            <p className="auth-hint" id="password-hint">
              {passwordHint}
            </p>
          ) : null}
        </div>

        {register && (
          <div className="auth-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              {...fieldProps("confirmPassword")}
              type="password"
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <p className="auth-error" id="confirmPassword-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>
        )}

        <button
          className="primary-link auth-submit"
          type="submit"
          disabled={pending}
        >
          {pending
            ? register
              ? "Sending confirmation…"
              : "Logging in…"
            : title}{" "}
          <span aria-hidden="true">↗</span>
        </button>

        {authError && (
          <p className="auth-error" role="alert">
            {authError}
          </p>
        )}
      </form>
      {!register && (
        <details className="auth-resend">
          <summary>Resend confirmation email</summary>
          <ResendConfirmationForm key={attemptedEmail} email={attemptedEmail} />
        </details>
      )}
    </div>
  );
}
