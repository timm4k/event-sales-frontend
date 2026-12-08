import { useState, type InputHTMLAttributes } from "react";
import { passwordRules } from "./registrationPassword";

export function PasswordInput(
  props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-password">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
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
          {visible ? (
            <>
              <path d="M2 12c1-3 5-7 10-7s9 4 10 7c-1 3-5 7-10 7s-9-4-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          ) : (
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9 5.4A11 11 0 0112 5c5 0 9 4 10 7a13 13 0 01-3 3.7M6 6.5A15 15 0 002 12c1 3 5 7 10 7a11 11 0 004.1-.8" />
          )}
        </svg>
      </button>
    </div>
  );
}

export function PasswordRequirements({
  password,
  id,
}: {
  password: string;
  id?: string;
}) {
  return (
    <ul id={id} className="password-rules" aria-label="Password requirements">
      {passwordRules.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.id} data-met={met ? "" : undefined}>
            <span className="password-rule-mark" aria-hidden="true">
              {met ? "✓" : "•"}
            </span>
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
