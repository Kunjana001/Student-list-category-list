/* ============================================================================
   java.backend.js — STUB for the Java REST API backend (not yet implemented)
   ============================================================================
   This file exists so the switch in backend.config.js is real today, not
   just theoretical: BACKEND_CONFIG.ACTIVE can already be set to "JAVA" and
   nothing will crash — it will just clearly log "not implemented yet" and
   fail gracefully, instead of throwing or silently doing nothing.

   TO WIRE THIS UP FOR REAL, once you have the Java endpoint docs:
     1. Replace JAVA_BASE_URL below with the real API base URL.
     2. Implement each method the same way gas.backend.js does, but call
        your Java REST endpoints with fetch() instead of building GAS
        query-string URLs. Keep the exact same method signatures — that's
        what makes it a drop-in swap for the rest of the app.
     3. Decide on auth: if the Java API uses a session/token, store it
        (e.g. in sessionStorage) after login and attach it to every request
        (Authorization header is the usual approach).
     4. Set BACKEND_CONFIG.ACTIVE = "JAVA" in backend.config.js (or expose a
        UI toggle that flips it) once you've tested it end-to-end.
   ========================================================================== */

(function () {

  var JAVA_BASE_URL = ""; // e.g. "https://server.technomediasoft.com/SchuleAI"

  function notImplemented(methodName, callback, fallbackValue) {
    console.warn("[JAVA-BACKEND] '" + methodName + "' called, but the Java backend " +
      "is not implemented yet. Set JAVA_BASE_URL and fill in this method in " +
      "js/backends/java.backend.js. Falling back to an empty/zero result so the " +
      "UI doesn't crash.");
    if (typeof callback === "function") callback(fallbackValue);
  }

  function emptyResultSet() {
    return { rows: { length: 0, item: function () { return {}; } } };
  }

  var JavaBackend = {

    name: "JAVA",

    select: function (query, callback) {
      notImplemented("select", callback, emptyResultSet());
    },

    selectList: function (query, parseLocalData, onSuccess, callback) {
      notImplemented("selectList", null, null);
      parseLocalData(emptyResultSet(), onSuccess, callback);
    },

    insert: function (query, dataArray, mode, callback) {
      notImplemented("insert", function () {
        if (typeof callback === "function") callback({ id: 0 }, mode);
      }, null);
    },

    update: function (query, dataArray, mode, callback) {
      notImplemented("update", function () {
        if (typeof callback === "function") callback({}, mode);
      }, null);
    },

    removeItem: function (query, idsArray, callback) {
      notImplemented("removeItem", function () {
        if (typeof callback === "function") callback(0, 501, {});
      }, null);
    },

    getMaxDbId: function (query, callback) {
      notImplemented("getMaxDbId", callback, 0);
    },

    loadLookupList: function (mode, callback) {
      notImplemented("loadLookupList", function () {
        sessionStorage.setItem(mode, JSON.stringify([]));
        if (typeof callback === "function") callback();
      }, null);
    },

    login: function (username, password, callback) {
      notImplemented("login", callback, { success: false, message: "Java backend not implemented yet" });
    },

    register: function (name, username, password, callback) {
      notImplemented("register", callback, { success: false, message: "Java backend not implemented yet" });
    }
  };

  window.BACKEND_REGISTRY = window.BACKEND_REGISTRY || {};
  window.BACKEND_REGISTRY.JAVA = JavaBackend;

  console.log("[JAVA-BACKEND] stub registered (not implemented yet)");

})();
