/* global document, localStorage, matchMedia */
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "milifix-burger-appearance";
  const themed = document.querySelectorAll("[data-theme-media]");
  let preference;
  try {
    preference = localStorage.getItem(key);
  } catch {}

  function apply() {
    const explicit = preference === "light" || preference === "dark";
    const mode = explicit ? preference : system.matches ? "dark" : "light";
    if (explicit) document.documentElement.dataset.theme = mode;
    else delete document.documentElement.dataset.theme;
    for (const element of themed) {
      const theme = element.dataset.themeMedia;
      element.media = explicit
        ? theme === mode
          ? "all"
          : "not all"
        : "(prefers-color-scheme: " + theme + ")";
    }
    document.getElementById("themeToggle")?.setAttribute("aria-pressed", String(mode === "dark"));
  }

  apply();
  system.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    const toggle = document.getElementById("themeToggle");
    toggle.addEventListener("click", () => {
      preference = toggle.getAttribute("aria-pressed") === "true" ? "light" : "dark";
      try {
        localStorage.setItem(key, preference);
      } catch {}
      apply();
    });
  });
})();
