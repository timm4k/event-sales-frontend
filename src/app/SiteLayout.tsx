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
  const showAccountCreated =
    pathname === "/events" && state?.accountCreated === true;

  function closeAccountCreated() {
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
      {showAccountCreated ? (
        <TicketDialog
          compact
          titleId="email-success-title"
          onClose={closeAccountCreated}
          focusTarget="#browse-confirmed-events"
        >
          <div className="ticket-confirm-content">
            <h2 id="email-success-title" className="display-heading">
              Account created
            </h2>
            <p>Your email is verified. You can now log in.</p>
            <button
              id="browse-confirmed-events"
              type="button"
              className="primary-link auth-submit"
              onClick={closeAccountCreated}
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
