import { GnomonBackground } from "../effects/GnomonBackground";
import { AuthDialog } from "../features/auth/AuthDialog";
import {
  authSearchParams,
  readAuthMode,
  type AuthMode,
} from "../features/auth/authLocation";
import { useEffect } from "react";
import { Outlet, useLocation, useSearchParams } from "react-router";
import { CatalogDock } from "../features/events/components/CatalogDock";
import { BackToTop } from "../components/navigation/BackToTop";
import { SiteNavigation } from "../components/navigation/SiteNavigation";

export function SiteLayout() {
  const { pathname } = useLocation();
  const homePage = pathname === "/";
  const catalogPage = [
    "/events",
    "/events/new",
    "/events/my",
    "/my-tickets",
    "/profile",
    "/events/expired",
  ].includes(pathname.replace(/\/$/, ""));
  const [params, setParams] = useSearchParams();
  const mode = readAuthMode(params);

  function updateAuth(nextMode?: AuthMode) {
    setParams(authSearchParams(params, nextMode), { replace: true });
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <GnomonBackground />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <SiteNavigation />
      <main
        className={
          homePage ? undefined : catalogPage ? "catalog-main" : "container"
        }
        id="main-content"
        tabIndex={-1}
      >
        {catalogPage && <CatalogDock />}
        <Outlet />
      </main>
      <BackToTop />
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
