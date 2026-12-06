import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const themeChange = "tiqora-theme-change";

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

  useEffect(() => {
    function syncTheme() {
      setTheme(initialTheme());
    }

    window.addEventListener(themeChange, syncTheme);
    return () => window.removeEventListener(themeChange, syncTheme);
  }, []);

  function changeTheme() {
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem("live-theme", nextTheme);
    } catch {
      // current tab can still switch themes
    }
    window.dispatchEvent(new Event(themeChange));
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
