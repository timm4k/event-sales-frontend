import { useContext, useEffect, useRef, useState, type FormEvent } from "react";
import { AuthSessionContext } from "./AuthSessionContext";
import { logIn } from "./authApi";
import { PasswordInput } from "./PasswordControls";
import { maxEmailLength, validateEmail } from "./validateEmail";

type Field = "email" | "password";
type Errors = Partial<Record<Field, string>>;

function validateForm(form: HTMLFormElement): Errors {
  const emailInput = form.elements.namedItem("email") as HTMLInputElement;
  const data = new FormData(form);
  const password = String(data.get("password") ?? "");
  const errors: Errors = {};

  const emailError = validateEmail(emailInput);
  if (emailError) errors.email = emailError;

  if (!password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

export function AuthForm({
  onSignUp,
  onLoggedIn,
}: {
  onSignUp: () => void;
  onLoggedIn: () => void;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const { setAccessToken } = useContext(AuthSessionContext);
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => () => request.current?.abort(), []);

  function checkField(field: Field, form: HTMLFormElement | null) {
    if (!form) return;
    const next = validateForm(form);
    setErrors((previous) => ({ ...previous, [field]: next[field] }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    setAuthError("");
    const form = event.currentTarget;
    const next = validateForm(form);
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
      const accessToken = await logIn(credentials, controller.signal);
      if (controller.signal.aborted) return;
      setAccessToken(accessToken, credentials.email);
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

  function fieldProps(field: Field) {
    return {
      id: field,
      name: field,
      required: true,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] ? `${field}-error` : undefined,
      onBlur:
        field === "email"
          ? undefined
          : (event: FormEvent<HTMLInputElement>) =>
              checkField(field, event.currentTarget.form),
      onChange: (event: FormEvent<HTMLInputElement>) => {
        setAuthError("");
        if (errors[field]) {
          checkField(field, event.currentTarget.form);
        }
      },
    };
  }

  return (
    <div className="auth-form-panel">
      <h2 id="auth-title" className="display-heading">
        Log in
      </h2>
      <p className="auth-switch">
        New to Tiqora?{" "}
        <button type="button" onClick={onSignUp}>
          Sign up
        </button>
      </p>

      <form
        className="auth-form"
        onSubmit={submit}
        noValidate
        aria-busy={pending}
      >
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
          <PasswordInput
            {...fieldProps("password")}
            autoComplete="current-password"
          />
          {errors.password && (
            <p className="auth-error" id="password-error">
              {errors.password}
            </p>
          )}
        </div>

        <button
          className="primary-link auth-submit"
          type="submit"
          disabled={pending}
        >
          {pending ? "Logging in…" : "Log in"} <span aria-hidden="true">↗</span>
        </button>

        {authError && (
          <p className="auth-error" role="alert">
            {authError}
          </p>
        )}
      </form>
    </div>
  );
}
