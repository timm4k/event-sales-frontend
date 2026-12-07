import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { TicketDialog } from "../components/controls/TicketDialog";
import { confirmEmail } from "../features/auth/authApi";
import { ResendConfirmationForm } from "../features/auth/ResendConfirmationForm";

export function ConfirmEmailPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const userId = params.get("userId") ?? "";
  const token = params.get("token") ?? "";
  const [error, setError] = useState("");
  const request = useRef<{ userId: string; token: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    if (!userId || !token) return;
    if (request.current?.userId !== userId || request.current?.token !== token) {
      request.current = { userId, token, promise: confirmEmail(userId, token) };
    }
    let active = true;
    void request.current.promise.then(
      () => { if (active) navigate("/confirm-email", { replace: true, state: { confirmed: true } }); },
      (failure) => { if (active) setError(failure instanceof Error ? failure.message : "Unable to confirm your email."); },
    );
    return () => { active = false; };
  }, [userId, token, navigate]);

  const confirmed = state?.confirmed === true && !token;
  const failure = error || (!token || !userId ? "Open the link from your confirmation email, or request a new one." : "");
  return (
    <TicketDialog compact titleId="confirm-email-title" onClose={() => navigate("/", { replace: true })}>
      <div className="ticket-confirm-content">
        <h1 id="confirm-email-title" className="display-heading">{confirmed ? "Email confirmed" : "Confirm your email"}</h1>
        {confirmed ? <>
          <p>Your email is verified. You can log in to Tiqora now.</p>
          <Link className="primary-link auth-submit" to="/?auth=login" replace>Log in</Link>
        </> : failure ? <>
          <p className="auth-error" role="alert">{failure}</p>
          <ResendConfirmationForm />
        </> : <p role="status">Confirming your email…</p>}
      </div>
    </TicketDialog>
  );
}
