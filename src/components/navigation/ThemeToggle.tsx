import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const themeChange = "tiqora-theme-change";

function initialTheme(): Theme {
  const saved = localStorage.getItem("live-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(initialTheme);
  const nextTheme = theme === "dark" ? "light" : "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("live-theme", theme);
  }, [theme]);

  useEffect(() => {
    function syncTheme() {
      setTheme(initialTheme());
    }

    window.addEventListener(themeChange, syncTheme);
    return () => window.removeEventListener(themeChange, syncTheme);
  }, []);

  function changeTheme() {
    localStorage.setItem("live-theme", nextTheme);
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
