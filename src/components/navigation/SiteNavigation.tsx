import { useContext } from "react";
import { Link, NavLink, useSearchParams } from "react-router";
import { authSearchParams } from "../../features/auth/authLocation";
import { AuthenticatedContext } from "../../features/auth/AuthSessionContext";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

export function NavigationLinks({
  themeFirst = false,
}: {
  themeFirst?: boolean;
}) {
  const isAuthenticated = useContext(AuthenticatedContext);
  const [params] = useSearchParams();

  return (
    <nav aria-label="Main navigation">
      {themeFirst && <ThemeToggle />}
      <NavLink to="/events">Events</NavLink>
      <Link to={{ search: authSearchParams(params, "login").toString() }}>
        Log in
      </Link>
      {!isAuthenticated && (
        <Link
          className="nav-signup"
          to={{ search: authSearchParams(params, "register").toString() }}
        >
          Sign up
        </Link>
      )}
      {!themeFirst && <ThemeToggle />}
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
