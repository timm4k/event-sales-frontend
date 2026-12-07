import { TicketDialog } from "../components/controls/TicketDialog";
import { GnomonBackground } from "../effects/GnomonBackground";
import { AuthDialog } from "../features/auth/AuthDialog";
import {
  authSearchParams,
  readAuthMode,
  type AuthMode,
} from "../features/auth/authLocation";
import { usePageScroll } from "./usePageScroll";
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { CatalogDock } from "../features/events/components/CatalogDock";
import { BackToTop } from "../components/navigation/BackToTop";
import { SiteNavigation } from "../components/navigation/SiteNavigation";

export function SiteLayout() {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const accountCreated = state?.accountCreated === true;
  const showEmailSuccess =
    pathname === "/events" &&
    (accountCreated || state?.confirmedEmail === true);

  function closeEmailSuccess() {
    navigate({ pathname, search, hash }, { replace: true });
  }
  const route = pathname.replace(/\/$/, "");
  const homePage = pathname === "/";
  const showBackToTop = [
    "/events",
    "/events/my",
    "/my-tickets",
    "/events/expired",
  ].includes(route);
  const catalogPage =
    showBackToTop ||
    /^\/events\/[^/]+\/edit$/.test(route) ||
    route === "/events/new" ||
    route === "/profile";
  const [params, setParams] = useSearchParams();
  const mode = readAuthMode(params);

  function updateAuth(nextMode?: AuthMode) {
    setParams(authSearchParams(params, nextMode), { replace: true });
  }

  usePageScroll(pathname);

  return (
    <>
      <GnomonBackground />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <SiteNavigation />
      <main
        className={
          homePage ? "home-main" : catalogPage ? "catalog-main" : "container"
        }
        id="main-content"
        tabIndex={-1}
      >
        {catalogPage && <CatalogDock />}
        <Outlet />
      </main>
      {showBackToTop && <BackToTop />}
      {showEmailSuccess ? (
        <TicketDialog
          compact
          titleId="email-success-title"
          onClose={closeEmailSuccess}
          focusTarget="#browse-confirmed-events"
        >
          <div className="ticket-confirm-content">
            <h2 id="email-success-title" className="display-heading">
              {accountCreated ? "Account created" : "Email confirmed"}
            </h2>
            <p>
              {accountCreated
                ? "Your email is verified. You can now log in."
                : "Your email has been verified successfully."}
            </p>
            <button
              id="browse-confirmed-events"
              type="button"
              className="primary-link auth-submit"
              onClick={closeEmailSuccess}
            >
              Browse events
            </button>
          </div>
        </TicketDialog>
      ) : (
        mode && (
          <AuthDialog
            mode={mode}
            onModeChange={updateAuth}
            onClose={() => updateAuth()}
          />
        )
      )}
    </>
  );
}
