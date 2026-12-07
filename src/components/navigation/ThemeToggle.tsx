import { useState } from "react";

type Theme = "light" | "dark";

function initialTheme(): Theme {
  const active = document.documentElement.dataset.theme;
  if (active === "light" || active === "dark") return active;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(initialTheme);
  const nextTheme = theme === "dark" ? "light" : "dark";

  function changeTheme() {
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem("live-theme", nextTheme);
    } catch {
      // current tab can still switch themes
    }
    setTheme(nextTheme);
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={nextTheme === "light" ? "Light mode" : "Dark mode"}
      onClick={changeTheme}
    >
      <span aria-hidden="true">{theme === "dark" ? "☼" : "☾"}</span>
      <span className="theme-label">
        {nextTheme === "light" ? "Light" : "Dark"} mode
      </span>
    </button>
  );
}
