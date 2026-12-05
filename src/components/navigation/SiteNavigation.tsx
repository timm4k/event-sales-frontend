import { Link, NavLink, useSearchParams } from "react-router";
import { ThemeToggle } from "./ThemeToggle";

export function NavigationLinks({
  themeFirst = false,
}: {
  themeFirst?: boolean;
}) {
  const [params] = useSearchParams();
  const authSearch = (mode: "login" | "register") => {
    const next = new URLSearchParams(params);
    next.set("auth", mode);
    return "?" + next.toString();
  };

  return (
    <nav aria-label="Main navigation">
      {themeFirst && <ThemeToggle />}
      <NavLink to="/events">Events</NavLink>
      <Link to={authSearch("login")}>Log in</Link>
      <Link to={authSearch("register")}>Sign up</Link>
      {!themeFirst && <ThemeToggle />}
    </nav>
  );
}

export function SiteNavigation() {
  return (
    <header className="site-header header-content">
      <Link className="wordmark" to="/">
        Tiqora
      </Link>
      <NavigationLinks />
    </header>
  );
}
