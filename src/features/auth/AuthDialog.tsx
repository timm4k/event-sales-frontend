import { TicketDialog } from "../../components/controls/TicketDialog";
import { AuthForm } from "./AuthForm";
import type { AuthMode } from "./authLocation";

type AuthDialogProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
};

export function AuthDialog({ mode, onModeChange, onClose }: AuthDialogProps) {
  return (
    <TicketDialog
      titleId="auth-title"
      onClose={onClose}
      focusTarget={mode === "register" ? "#username" : "#email"}
    >
      <AuthForm
        key={mode}
        mode={mode}
        onModeChange={onModeChange}
        onLoggedIn={onClose}
      />
    </TicketDialog>
  );
}
