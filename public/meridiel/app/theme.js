// Respect the site setting first and migrate the previous standalone choice.
export function loadTheme() {
  try {
    const theme = localStorage.getItem("portfolio-theme") || localStorage.getItem("fa-theme");
    if (theme === "light" || theme === "dark") return theme;
  } catch { /* Storage can be disabled. */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
