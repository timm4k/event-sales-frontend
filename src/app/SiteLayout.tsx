import { GnomonBackground } from "../effects/GnomonBackground";
import { AuthDialog } from "../features/auth/AuthDialog";
import {
  authSearchParams,
  readAuthMode,
  type AuthMode,
} from "../features/auth/authLocation";
import { usePageScroll } from "./usePageScroll";
import { Outlet, useLocation, useSearchParams } from "react-router";
import { CatalogDock } from "../features/events/components/CatalogDock";
import { BackToTop } from "../components/navigation/BackToTop";
import { SiteNavigation } from "../components/navigation/SiteNavigation";

export function SiteLayout() {
  const { pathname } = useLocation();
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
      {mode && (
        <AuthDialog
          mode={mode}
          onModeChange={updateAuth}
          onClose={() => updateAuth()}
        />
      )}
    </>
  );
}
