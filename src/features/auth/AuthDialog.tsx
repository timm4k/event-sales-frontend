import { emailFirstSignup } from "./authApi";
import { StartSignupForm } from "./StartSignupForm";
import { TicketDialog } from "../../components/controls/TicketDialog";
import { AuthForm } from "./AuthForm";
import type { AuthMode } from "./authLocation";

type AuthDialogProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
};

export function AuthDialog({ mode, onModeChange, onClose }: AuthDialogProps) {
  const startSignup = mode === "register" && emailFirstSignup;
  return (
    <TicketDialog
      titleId="auth-title"
      onClose={onClose}
      focusTarget={mode === "register" && !startSignup ? "#username" : "#email"}
    >
      {startSignup ? (
        <StartSignupForm onLogIn={() => onModeChange("login")} />
      ) : (
        <AuthForm
          key={mode}
          mode={mode}
          onModeChange={onModeChange}
          onLoggedIn={onClose}
        />
      )}
    </TicketDialog>
  );
}
