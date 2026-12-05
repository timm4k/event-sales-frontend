import { GnomonBackground } from "../effects/GnomonBackground";
import { AuthDialog } from "../features/auth/AuthDialog";
import type { AuthMode } from "../features/auth/AuthForm";
import { useEffect } from "react";
import { Outlet, useLocation, useSearchParams } from "react-router";
import { SiteNavigation } from "../components/navigation/SiteNavigation";

export function SiteLayout() {
  const { pathname } = useLocation();
  const homePage = pathname === "/";
  const catalogPage = pathname === "/events" || pathname === "/events/";
  const [params, setParams] = useSearchParams();
  const mode = params.get("auth");

  function updateAuth(nextMode?: AuthMode) {
    const next = new URLSearchParams(params);
    if (nextMode) next.set("auth", nextMode);
    else next.delete("auth");
    setParams(next, { replace: true });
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
      {!homePage && <SiteNavigation />}
      <main
        className={
          homePage ? undefined : catalogPage ? "catalog-main" : "container"
        }
        id="main-content"
        tabIndex={-1}
      >
        <Outlet />
      </main>
      {(mode === "login" || mode === "register") && (
        <AuthDialog
          mode={mode}
          onModeChange={updateAuth}
          onClose={() => updateAuth()}
        />
      )}
    </>
  );
}
