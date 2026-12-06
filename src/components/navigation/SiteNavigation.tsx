import { useContext } from "react";
import { Link, NavLink, useSearchParams } from "react-router";
import { authSearchParams } from "../../features/auth/authLocation";
import { AuthenticatedContext } from "../../features/auth/AuthSessionContext";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

function NavigationLinks() {
  const isAuthenticated = useContext(AuthenticatedContext);
  const [params] = useSearchParams();

  return (
    <nav aria-label="Main navigation">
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
