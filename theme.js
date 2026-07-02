/* ============================================================================
   theme.js — per-user theme preference
   ============================================================================
   - A handful of named theme presets, each just a couple of CSS variables
     (app.css and login.css already read --app-theme-color; --app-bg is new
     and falls back gracefully if a stylesheet doesn't use it).
   - The chosen theme is saved per signed-in user (key: pwa_theme_<username>)
     so different people see different themes on the same device/browser.
     Signed-out visitors get a separate "guest" slot so their browsing
     doesn't affect — or get affected by — any account's saved theme.
   - Call applyStoredTheme() as early as possible on every page (it's safe
     to call before DOMContentLoaded since it only sets CSS variables on
     <html>, which doesn't need the body to exist yet).
   ========================================================================== */

(function () {

  var THEMES = {
    default: { label: "Default Purple", color: "#2B2640", bg: "#F4F1EA" },
    ocean:   { label: "Ocean Blue",      color: "#1565C0", bg: "#EAF2FB" },
    forest:  { label: "Forest Green",    color: "#2E7D32", bg: "#EFF6EE" },
    sunset:  { label: "Sunset Orange",   color: "#D84315", bg: "#FFF3EC" },
    dark:    { label: "Midnight Dark",   color: "#7C4DFF", bg: "#1E1B2E" },
    light:   { label: "Light",           color: "#37474F", bg: "#FFFFFF" }
  };

  // "auto" isn't a real theme entry — it resolves to "light" or "dark"
  // based on the OS/browser color-scheme preference, and re-resolves live
  // if the user flips system dark mode while the app is open.
  function resolveAuto() {
    var prefersDark = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  }

  function themeStorageKey() {
    // Mirrors how globals.shim.js tracks the session (SESSION_KEY = "pwa_session").
    var user = null;
    try { user = localStorage.getItem("pwa_session"); } catch (e) {}
    return "pwa_theme_" + (user || "guest");
  }

  function getStoredThemeName() {
    var name;
    try { name = localStorage.getItem(themeStorageKey()); } catch (e) {}
    // If no per-user theme, fall back to the guest theme (set before login)
    if (!name || (name !== "auto" && !THEMES[name])) {
      try { name = localStorage.getItem("pwa_theme_guest"); } catch (e) {}
    }
    if (name === "auto") return "auto";
    return (name && THEMES[name]) ? name : "default";
  }

  function applyTheme(name) {
    var resolved = (name === "auto") ? resolveAuto() : name;
    var theme = THEMES[resolved] || THEMES.default;
    var root = document.documentElement;
    root.style.setProperty("--app-theme-color", theme.color);
    root.style.setProperty("--app-bg", theme.bg);
    // login.css uses its own variable names (--brand / --bg) — drive those
    // too so the login/register page matches the chosen theme.
    root.style.setProperty("--brand", theme.color);
    root.style.setProperty("--bg", theme.bg);
    var metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) metaThemeColor.setAttribute("content", theme.color);
  }

  function applyStoredTheme() {
    applyTheme(getStoredThemeName());
  }

  function setTheme(name) {
    if (name !== "auto" && !THEMES[name]) return;
    try { localStorage.setItem(themeStorageKey(), name); } catch (e) {}
    applyTheme(name);
  }

  // If the user has "auto" selected, follow live OS theme-switches
  // (e.g. system flips to dark mode at night) without needing a reload.
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (getStoredThemeName() === "auto") applyTheme("auto");
    });
  }

  window.ThemeManager = {
    THEMES: THEMES,
    getStoredThemeName: getStoredThemeName,
    applyTheme: applyTheme,
    applyStoredTheme: applyStoredTheme,
    setTheme: setTheme
  };

  // Apply immediately on every page that includes this script.
  applyStoredTheme();

})();
