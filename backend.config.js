/* ============================================================================
   backend.config.js — single switch point for the data backend
   ============================================================================
   HOW TO SWITCH BACKENDS:
     Change BACKEND_CONFIG.ACTIVE below to one of the keys registered in
     window.BACKEND_REGISTRY (set up by the backend files loaded after this
     one, e.g. js/backends/gas.backend.js, js/backends/java.backend.js).

   HOW TO ADD A NEW BACKEND (e.g. when the Java REST API is ready):
     1. Create js/backends/java.backend.js implementing the same interface
        as js/backends/gas.backend.js (see BACKEND_INTERFACE below).
     2. Register it: window.BACKEND_REGISTRY.JAVA = JavaBackend;
     3. Include the new <script> tag in every HTML page, after this file.
     4. Set BACKEND_CONFIG.ACTIVE = "JAVA" (or make it user/settings driven).
     No other file needs to change — globals.shim.js always calls through
     the active backend, never a backend directly.
   ========================================================================== */

(function () {

  window.BACKEND_CONFIG = {
    // Only "GAS" (Google Apps Script / Google Sheets) is implemented today.
    // Kept as a named switch so adding "JAVA" later is a one-line change.
    // Can be overridden at runtime (without editing this file) via
    // localStorage key "pwa_backend_override" — that's what the Settings
    // screen (settings.html) writes to when the user picks a backend.
    ACTIVE: (function () {
      var override = null;
      try { override = localStorage.getItem("pwa_backend_override"); } catch (e) {}
      return override || "GAS";
    })(),

    AVAILABLE: ["GAS"] // append "JAVA" here once that backend is registered
  };

  // Every backend module must implement this shape. This object is purely
  // documentation (the real backend objects are plain JS objects with the
  // same method names) — it doubles as a runtime check in getActiveBackend().
  window.BACKEND_INTERFACE = [
    "select",            // (query, callback)
    "selectList",        // (query, parseLocalData, onSuccess, callback)
    "insert",            // (query, dataArray, mode, callback)
    "update",            // (query, dataArray, mode, callback)
    "removeItem",        // (query, idsArray, callback)
    "getMaxDbId",        // (query, callback)
    "loadLookupList",    // (mode, callback) — Class / Institution dropdowns
    "login",             // (username, password, callback({success, name|message}))
    "register"           // (name, username, password, callback({success, message?}))
  ];

  window.getActiveBackend = function () {
    var name = window.BACKEND_CONFIG.ACTIVE;
    var backend = window.BACKEND_REGISTRY && window.BACKEND_REGISTRY[name];
    if (!backend) {
      console.error("[BACKEND] '" + name + "' is not registered. Available: " +
        Object.keys(window.BACKEND_REGISTRY || {}).join(", "));
      return null;
    }
    return backend;
  };

  // Used by settings.html — persists the choice and updates the in-memory
  // switch immediately (a page refresh is still recommended afterwards so
  // every page's data reloads from the newly active backend).
  window.setActiveBackend = function (name) {
    try { localStorage.setItem("pwa_backend_override", name); } catch (e) {}
    window.BACKEND_CONFIG.ACTIVE = name;
  };

  window.BACKEND_REGISTRY = window.BACKEND_REGISTRY || {};

  console.log("[BACKEND] config loaded, active backend will be: " + window.BACKEND_CONFIG.ACTIVE);

})();
