import { useContext } from "react";
import { Link, NavLink, useSearchParams } from "react-router";
import { authSearchParams } from "../../features/auth/authLocation";
import { AuthSessionContext } from "../../features/auth/AuthSessionContext";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

function NavigationLinks() {
  const { accessToken, restoring, setAccessToken } =
    useContext(AuthSessionContext);
  const [params] = useSearchParams();

  return (
    <nav aria-label="Main navigation">
      <NavLink to="/events">Events</NavLink>
      {restoring ? null : accessToken ? (
        <button
          className="theme-toggle"
          type="button"
          onClick={() => setAccessToken(null)}
        >
          Log out
        </button>
      ) : (
        <Link to={{ search: authSearchParams(params, "login").toString() }}>
          Log in
        </Link>
      )}
      {!restoring && !accessToken && (
        <Link
          className="nav-signup"
          to={{ search: authSearchParams(params, "register").toString() }}
        >
          Sign up
        </Link>
      )}
      <ThemeToggle />
    </nav>
  );
}

export function SiteNavigation() {
  return (
    <header className="site-header header-content">
      <Wordmark />
      <NavigationLinks />
    </header>
  );
}
