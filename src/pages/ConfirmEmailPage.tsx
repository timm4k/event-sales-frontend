import { apiErrorMessage } from "../api/apiResponse";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { TicketDialog } from "../components/controls/TicketDialog";
import { confirmEmail } from "../features/auth/authApi";
import { completePendingEmail } from "../features/auth/pendingEmailConfirmation";
import { ResendConfirmationForm } from "../features/auth/ResendConfirmationForm";

export function ConfirmEmailPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const userId = params.get("userId") ?? "";
  const token = params.get("token") ?? "";
  const [error, setError] = useState("");
  const request = useRef<{
    userId: string;
    token: string;
    promise: Promise<void>;
  } | null>(null);

  useEffect(() => {
    if (!userId || !token) return;
    if (
      request.current?.userId !== userId ||
      request.current?.token !== token
    ) {
      request.current = { userId, token, promise: confirmEmail(userId, token) };
    }
    let active = true;
    void request.current.promise.then(
      () => {
        if (!active) return;
        completePendingEmail(userId);
        navigate("/events", { replace: true, state: { confirmedEmail: true } });
      },
      (failure) => {
        if (active)
          setError(
            apiErrorMessage(
              failure,
              "Unable to confirm your email. Try opening the link again.",
            ),
          );
      },
    );
    return () => {
      active = false;
    };
  }, [userId, token, navigate]);

  const failure =
    error ||
    (!token || !userId
      ? "Open the link from your confirmation email, or request a new one."
      : "");
  return (
    <TicketDialog
      compact
      titleId="confirm-email-title"
      onClose={() => navigate("/", { replace: true })}
    >
      <div className="ticket-confirm-content">
        <h1 id="confirm-email-title" className="display-heading">
          Confirm your email
        </h1>
        {failure ? (
          <>
            <p className="auth-error" role="alert">
              {failure}
            </p>
            <ResendConfirmationForm />
          </>
        ) : (
          <p role="status">Confirming your email…</p>
        )}
      </div>
    </TicketDialog>
  );
}
