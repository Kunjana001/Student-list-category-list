/* ============================================================================
   globals.shim.js — Cordova-SQLite-style API shim, routed through whichever
   backend is active (see backend.config.js + js/backends/*.backend.js).

   This file no longer talks to Google Apps Script directly. Every DB-style
   call (select/insert/update/removeItem/getMaxDbId/lookup loading) is
   forwarded to window.getActiveBackend(), so switching backends is just
   changing BACKEND_CONFIG.ACTIVE in backend.config.js — nothing here needs
   to change when a new backend (e.g. the Java REST API) is added.
   ========================================================================== */

(function () {

  // ---- Constants ----
  window.MODE_LOCAL_DB = 1;
  window.MODE_NETWORK_DB = 2;
  window.MODE_CORDOVA_APP = 2;
  window.MODE_WEBAPP = 1;
  window.INSERT_DATA = 1;
  window.UPDATE_DATA = 2;
  window.BUTTON_CANCEL = 0;
  window.BUTTON_CONFIRM = 1;
  window.buttonLabels = ["Cancel", "OK"];
  window.buttonStr = ["OK"];
  window.MODE_SEARCH_ON_KEYUP = 1;
  window.MODE_SEARCH_ON_ICON_CLICK = 2;
  window.TYPE_UPLOAD_IMAGE = 1;
  window.TYPE_UPLOAD_FILES = 2;
  window.APP_NAME = "Student Register";
  window.ROOT_URL = "";
  window.FEATURE_ENABLED = 1;
  window.FEATURE_DISABLED = 0;
  window.SettingsScript = {
    FEATURE: {
      ADD_EDIT_CLOSE_CONFIRMATION: 0,
      ADD_EDIT_CONFIRMATION_MESSAGE: 0,
      DOUBLE_BACK_PRESS: 0
    }
  };
  window.FormValidation = {
    checkEmpty: function () { return true; },
    checkEmptySelect: function () { return true; },
    checkEmail: function () { return true; },
    validateMobileNo: function () { return true; }
  };
  window.G_ERROR = {
    MSG: {
      empty_error: "This field is required: ",
      empty_error_selectbox: "Please select: ",
      invalid_mobile_no: "Invalid mobile number",
      invalid_emailid_error: "Invalid email address"
    },
    CODE: { DELETE_OPERATION_DEPENDENT_EXISTS: 409 }
  };
  window.DEFAULT_LIST_ITEM_COLOR = "#FFFFFF";
  window.SELECT_LIST_ITEM_COLOR = "#FFFFFF";
  window.MULTI_SELECT_LIST_ITEM_COLOR = "#FFE0B2";
  window.mUploadedImage = [];
  window.mUploadedFiles = [];
  window.mFileList = [];
  window.SOFTWARE_FEATURE_CONST = new Proxy({}, { get: () => true });
  window.checkRolePermission = function () { return true; };

  // =========================================================================
  // =========================================================================
  // Auth / Session Management  (v1.0 — Advanced Session Management)
  //
  // Storage keys
  //   pwa_session        → JSON session object (see SessionManager.create)
  //   pwa_users          → { [username]: { name, password } }  (local fallback only)
  //
  // Session object shape (mirrors server record)
  //   { username, sessionId, sessionToken, loginAt, lastActivity, expiresAt, rememberMe }
  //
  //   sessionId    — unique per login event; used to detect session replacement
  //   sessionToken — opaque token; server invalidates old value on new login
  //   loginAt      — timestamp (ms) of login
  //   lastActivity — timestamp (ms) of last meaningful user action
  //   expiresAt    — hard expiry (ms)
  //   rememberMe   — if true, inactivity timeout is suspended
  //
  // Config (matches server-side constants in appscript_backend.gs)
  //   SESSION_TIMEOUT_MS  — inactivity auto-logout  (default 30 min)
  //   SESSION_EXPIRE_MS   — hard session expiry      (default 8 h)
  //   REMEMBER_ME_DAYS    — expiry when Remember Me  (default 30 d)
  // =========================================================================

  var SESSION_CONFIG = {
    REMEMBER_ME_DAYS:   30,
    SESSION_TIMEOUT_MS: 30 * 60 * 1000,
    SESSION_EXPIRE_MS:  8  * 60 * 60 * 1000
  };

  // How often (ms) the client sends a touchSession heartbeat to the server.
  // Keeps lastActivityAt current server-side without a page reload.
  var SERVER_TOUCH_INTERVAL_MS = 5 * 60 * 1000; // every 5 min while active

  window.SESSION_KEY       = "pwa_session";
  window.SESSION_CONFIG    = SESSION_CONFIG;
  window.REMEMBER_PREF_KEY = "pwa_remember_pref";
  window.REMEMBER_USER_KEY = "pwa_remember_user";

  // ── Low-level session storage ──
  function _readSession()    { try { return JSON.parse(localStorage.getItem(window.SESSION_KEY) || "null"); } catch(e) { return null; } }
  function _writeSession(o)  { try { localStorage.setItem(window.SESSION_KEY, JSON.stringify(o)); } catch(e) {} }
  function _clearSession()   { try { localStorage.removeItem(window.SESSION_KEY); } catch(e) {} }

  // ── SessionManager ──
  window.SessionManager = {

    /**
     * create — called after a successful login response from the server.
     * Accepts the server-issued session fields directly so every value
     * originates from the authoritative source.
     *
     * @param {string} username
     * @param {object} serverSession  { sessionId, sessionToken, loginAt, expiresAt, rememberMe }
     */
    create: function(username, serverSession) {
      var now  = Date.now();
      var rememberMe = !!(serverSession && serverSession.rememberMe);
      var session = {
        username:     username,
        sessionId:    (serverSession && serverSession.sessionId)    || ("local-" + now.toString(36)),
        sessionToken: (serverSession && serverSession.sessionToken) || ("local-" + Math.random().toString(36).slice(2)),
        loginAt:      (serverSession && serverSession.loginAt)
                        ? new Date(serverSession.loginAt).getTime()
                        : now,
        lastActivity: now,
        expiresAt:    (serverSession && serverSession.expiresAt)
                        ? new Date(serverSession.expiresAt).getTime()
                        : now + (rememberMe
                            ? SESSION_CONFIG.REMEMBER_ME_DAYS * 86400000
                            : SESSION_CONFIG.SESSION_EXPIRE_MS),
        rememberMe:   rememberMe
      };
      _writeSession(session);

      // Persist Remember Me preference
      try {
        localStorage.setItem(window.REMEMBER_PREF_KEY, rememberMe ? "1" : "0");
        if (rememberMe) localStorage.setItem(window.REMEMBER_USER_KEY, username);
        else            localStorage.removeItem(window.REMEMBER_USER_KEY);
      } catch(e) {}

      return session;
    },

    /**
     * get — returns the current session if locally valid, otherwise null.
     * This is a fast synchronous check (no network).
     * Use validateWithServer() for the authoritative check on sensitive pages.
     */
    get: function() {
      var s   = _readSession();
      if (!s || !s.username) return null;
      var now = Date.now();

      // Hard expiry
      if (s.expiresAt && now > s.expiresAt) { _clearSession(); return null; }

      // Inactivity timeout (skip for Remember Me sessions)
      if (!s.rememberMe && s.lastActivity && (now - s.lastActivity) > SESSION_CONFIG.SESSION_TIMEOUT_MS) {
        _clearSession(); return null;
      }

      return s;
    },

    /**
     * touch — update lastActivity locally (called on user interaction).
     */
    touch: function() {
      var s = _readSession();
      if (!s) return;
      s.lastActivity = Date.now();
      _writeSession(s);
    },

    /**
     * destroy — clear local session and notify server (fire-and-forget).
     */
    destroy: function(username, clearRemember) {
      var s = _readSession();
      var sid = s ? s.sessionId : null;

      // Tell the server to clear the session record
      if (username && sid) {
        var backend = window.getActiveBackend && window.getActiveBackend();
        if (backend && typeof backend.logout === "function") {
          backend.logout(username, sid, function() {}); // fire-and-forget
        }
      }

      if (clearRemember) {
        try {
          localStorage.removeItem(window.REMEMBER_PREF_KEY);
          localStorage.removeItem(window.REMEMBER_USER_KEY);
        } catch(e) {}
      }
      _clearSession();
    },

    /**
     * validateWithServer — async authoritative validation.
     * Calls GAS action=validateSession; on failure redirects to login
     * with the supplied reason query param.
     *
     * @param {function} onValid   called with the session object if valid
     * @param {function} [onInvalid]  optional; called with reason string before redirect
     */
    validateWithServer: function(onValid, onInvalid) {
      var s = SessionManager.get();
      if (!s) {
        if (typeof onInvalid === "function") onInvalid("NO_LOCAL_SESSION");
        try { sessionStorage.setItem("pwa_return_url", window.location.href); } catch(e) {}
        window.location.href = "./login.html?reason=session";
        return;
      }

      var backend = window.getActiveBackend && window.getActiveBackend();
      if (!backend || typeof backend.validateSession !== "function") {
        // No backend or file:// — trust local session
        if (typeof onValid === "function") onValid(s);
        return;
      }

      backend.validateSession(s.username, s.sessionId, s.sessionToken, function(result) {
        if (result && result.valid) {
          // Refresh local lastActivity timestamp
          SessionManager.touch();
          if (typeof onValid === "function") onValid(s);
        } else {
          var reason = (result && result.reason) || "INVALID";
          console.warn("[SESSION] Server rejected session:", reason);
          _clearSession();
          if (typeof onInvalid === "function") onInvalid(reason);
          try { sessionStorage.setItem("pwa_return_url", window.location.href); } catch(e) {}
          window.location.href = "./login.html?reason=" + encodeURIComponent(reason);
        }
      });
    },

    // Display-friendly session info for Settings page
    info: function() {
      var s = _readSession();
      if (!s) return null;
      return {
        sessionId:    s.sessionId,
        loginAt:      s.loginAt      ? new Date(s.loginAt).toLocaleString()      : "—",
        lastActivity: s.lastActivity ? new Date(s.lastActivity).toLocaleString() : "—",
        expiresAt:    s.expiresAt    ? new Date(s.expiresAt).toLocaleString()    : "—",
        rememberMe:   s.rememberMe,
        username:     s.username
      };
    }
  };

  // ── Auth helpers ──
  window.isLoggedIn = function () { return !!SessionManager.get(); };

  window.requireLogin = function () {
    if (isLoggedIn()) { SessionManager.touch(); return true; }
    try { sessionStorage.setItem("pwa_return_url", window.location.href); } catch(e) {}
    window.location.href = "./login.html";
    return false;
  };

  window.currentUserName = function () {
    var s = SessionManager.get();
    if (!s) return null;
    var users = {};
    try { users = JSON.parse(localStorage.getItem("pwa_users") || "{}"); } catch(e) {}
    return (users[s.username] && users[s.username].name) ? users[s.username].name : s.username;
  };

  window.signOut = function () {
    var s = _readSession();
    SessionManager.destroy(s ? s.username : null, true /* clearRemember */);
    window.location.href = "./login.html";
  };

  // ── Inactivity watcher + server heartbeat ──
  (function startInactivityWatcher() {
    var POLL_MS           = 60 * 1000;  // local idle check every 60 s
    var _lastServerTouch  = Date.now();

    function checkIdle() {
      var s = _readSession();
      if (!s) return;

      var now  = Date.now();
      var idle = now - (s.lastActivity || 0);

      // Local idle check (quick, no network)
      if (!s.rememberMe && idle > SESSION_CONFIG.SESSION_TIMEOUT_MS) {
        console.warn("[SESSION] Idle timeout — signing out");
        SessionManager.destroy(s.username);
        window.location.href = "./login.html?reason=idle";
        return;
      }

      // Hard expiry check
      if (s.expiresAt && now > s.expiresAt) {
        console.warn("[SESSION] Hard expiry — signing out");
        SessionManager.destroy(s.username);
        window.location.href = "./login.html?reason=expired";
        return;
      }

      // Server heartbeat: send touchSession every SERVER_TOUCH_INTERVAL_MS
      if (now - _lastServerTouch >= SERVER_TOUCH_INTERVAL_MS) {
        _lastServerTouch = now;
        var backend = window.getActiveBackend && window.getActiveBackend();
        if (backend && typeof backend.touchSession === "function") {
          backend.touchSession(s.username, s.sessionId, s.sessionToken, function(result) {
            if (result && !result.success && result.reason === "SESSION_REPLACED") {
              // Another login has invalidated this session
              console.warn("[SESSION] Session replaced on server — signing out");
              _clearSession();
              window.location.href = "./login.html?reason=SESSION_REPLACED";
            }
          });
        }
      }
    }

    // Touch local session on meaningful interactions
    var TOUCH_EVENTS  = ["click", "keydown", "touchstart", "mousemove", "scroll"];
    var _touchThrottle = 0;
    function onUserActivity() {
      var now = Date.now();
      if (now - _touchThrottle > 30000) { // throttle to once per 30 s
        _touchThrottle = now;
        SessionManager.touch();
      }
    }
    TOUCH_EVENTS.forEach(function(ev) {
      document.addEventListener(ev, onUserActivity, { passive: true });
    });

    setInterval(checkIdle, POLL_MS);
  })();

  // ── SHA-256 helpers — exported as window.sha256Local for use on any page ──
  // Uses SubtleCrypto when available (https), falls back to pure-JS on file://
  // or older browsers.  login.html, settings.html etc. all call window.sha256Local.
  function _sha256PureJS(str) {
    function rightRotate(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mathPow = Math.pow, maxWord = mathPow(2, 32), result = '', words = [];
    var asciiBitLength = str.length * 8;
    var hash = _sha256PureJS.h = _sha256PureJS.h || [];
    var k    = _sha256PureJS.k = _sha256PureJS.k || [];
    var primeCounter = k.length, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var ii = 0; ii < 313; ii += candidate) isComposite[ii] = candidate;
        hash[primeCounter] = (mathPow(candidate, .5)   * maxWord) | 0;
        k[primeCounter++]  = (mathPow(candidate, 1/3) * maxWord) | 0;
      }
    }
    str += '\x80';
    while (str.length % 64 - 56) str += '\x00';
    for (var i = 0; i < str.length; i++) {
      var j = str.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4 * 8);
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = asciiBitLength;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16);
      var oldHash = hash.slice(0);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = oldHash[0], e = oldHash[4];
        var temp1 = oldHash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & oldHash[5]) ^ ((~e) & oldHash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
              w[i - 16]
              + (rightRotate(w15, 7)  ^ rightRotate(w15, 18) ^ (w15 >>> 3))
              + w[i - 7]
              + (rightRotate(w2, 17) ^ rightRotate(w2, 19)  ^ (w2  >>> 10))
            ) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & oldHash[1]) ^ (a & oldHash[2]) ^ (oldHash[1] & oldHash[2]));
        oldHash = [(temp1 + temp2) | 0].concat(oldHash);
        oldHash[4] = (oldHash[4] + temp1) | 0;
        oldHash.length = 8;
      }
      hash = hash.map(function(x, idx) { return (x + oldHash[idx]) | 0; });
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  window.sha256Local = function(text) {
    if (window.crypto && window.crypto.subtle) {
      try {
        var encoded = new TextEncoder().encode(text);
        return window.crypto.subtle.digest('SHA-256', encoded).then(function(buf) {
          return Array.from(new Uint8Array(buf))
            .map(function(b) { return ('0' + b.toString(16)).slice(-2); })
            .join('');
        }).catch(function() { return Promise.resolve(_sha256PureJS(text)); });
      } catch(e) {}
    }
    return Promise.resolve(_sha256PureJS(text));
  };

  // ── Password Reset token helpers (local fallback) ──
  window.ResetTokens = {
    RESET_KEY: "pwa_reset_tokens",
    EXPIRE_MS: 15 * 60 * 1000, // 15 minutes

    create: function(username) {
      var token = genId() + genId(); // longer token
      var store = {};
      try { store = JSON.parse(localStorage.getItem(this.RESET_KEY) || "{}"); } catch(e) {}
      // Purge expired
      var now = Date.now();
      Object.keys(store).forEach(function(k) { if (store[k].expires < now) delete store[k]; });
      store[token] = { username: username, expires: now + ResetTokens.EXPIRE_MS };
      try { localStorage.setItem(this.RESET_KEY, JSON.stringify(store)); } catch(e) {}
      return token;
    },

    validate: function(token) {
      var store = {};
      try { store = JSON.parse(localStorage.getItem(this.RESET_KEY) || "{}"); } catch(e) {}
      var rec = store[token];
      if (!rec) return null;
      if (Date.now() > rec.expires) {
        delete store[token];
        try { localStorage.setItem(this.RESET_KEY, JSON.stringify(store)); } catch(e) {}
        return null;
      }
      return rec.username;
    },

    consume: function(token) {
      var username = this.validate(token);
      if (!username) return null;
      var store = {};
      try { store = JSON.parse(localStorage.getItem(this.RESET_KEY) || "{}"); } catch(e) {}
      delete store[token];
      try { localStorage.setItem(this.RESET_KEY, JSON.stringify(store)); } catch(e) {}
      return username;
    }
  };

  // ---- UI helpers ----
  window.setErrorHandler = function () {};
  window.showLoader = function (msg, secondMsg) {
    var el = document.getElementById("__loader__");
    if (!el) return;
    var span = el.querySelector("span");
    span.textContent = msg || "Please wait…";
    el.style.display = "flex";
    // After 600ms show a more descriptive second message so users know what's happening
    clearTimeout(window.__loaderPhase2__);
    if (secondMsg !== false) {
      window.__loaderPhase2__ = setTimeout(function () {
        if (el.style.display === "flex") {
          span.textContent = secondMsg || "Fetching data…";
        }
      }, 600);
    }
    // Watchdog: force hide after 15s
    clearTimeout(window.__loaderWatchdog__);
    window.__loaderWatchdog__ = setTimeout(function () {
      console.warn("[SHIM] Loader watchdog: force-hiding after 15s");
      el.style.display = "none";
    }, 15000);
  };
  // Delay hiding the loader a little. The page tends to "settle" twice
  // (first paint, then data/lookup population) — hiding too early makes the
  // loader flash off and the UI looks like it stalls right after. Pushing
  // hideLoader out by ~700ms smooths that over.
  window.HIDE_LOADER_DELAY_MS = 300;
  window.hideLoader = function () {
    clearTimeout(window.__loaderPhase2__);
    clearTimeout(window.__hideLoaderTimer__);
    window.__hideLoaderTimer__ = setTimeout(function () {
      var el = document.getElementById("__loader__");
      if (el) el.style.display = "none";
      clearTimeout(window.__loaderWatchdog__);
    }, window.HIDE_LOADER_DELAY_MS);
  };
  window.showConfirmationAlert = function (message, callback, title, labels) {
    var ok = window.confirm((title ? title + "\n\n" : "") + message);
    if (typeof callback === "function") callback(ok ? BUTTON_CONFIRM : BUTTON_CANCEL);
  };
  window.showAlertDialog = function (message) { window.alert(message); };
  window.showOperationMessage = function (message, type, callback) {
    var el = document.getElementById("__toast__");
    if (el) {
      el.textContent = message;
      el.style.display = "block";
      // Force reflow so the transition fires
      void el.offsetWidth;
      el.classList.add("show");
      clearTimeout(window.__toastTimer__);
      window.__toastTimer__ = setTimeout(function () {
        el.classList.remove("show");
        setTimeout(function () { el.style.display = "none"; }, 280);
      }, 2400);
    }
    if (typeof callback === "function") callback();
  };
  window.showShortBottomToast = function (message) {
    window.showOperationMessage(message, "Info", null);
  };
  window.setListToView = function (html) {
    var el = document.getElementById("list_id");
    if (el) el.innerHTML = html;
  };
  window.gotoHome = function () { window.location.href = "./index.html"; };
  window.gotoLogin = function () { window.location.href = "./login.html"; };

  // ---- Android back-press: double-tap to exit ----
  // Shows a toast on first back press; second press within 2s closes the app.
  window._backPressedOnce = false;
  window._backPressTimer  = null;
  window.handleBackPress = function () {
    if (window._backPressedOnce) {
      clearTimeout(window._backPressTimer);
      // Close app (works in Cordova / TWA / Android WebView)
      if (typeof navigator !== "undefined" && navigator.app && navigator.app.exitApp) {
        navigator.app.exitApp();
      } else {
        window.history.back();
      }
      return;
    }
    window._backPressedOnce = true;
    showShortBottomToast("Press back again to exit");
    window._backPressTimer = setTimeout(function () {
      window._backPressedOnce = false;
    }, 2000);
  };
  window.rgb2hex = function (rgb) {
    if (!rgb) return DEFAULT_LIST_ITEM_COLOR;
    var match = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/i);
    if (!match) return rgb.startsWith("#") ? rgb : DEFAULT_LIST_ITEM_COLOR;
    if (match[4] !== undefined && parseFloat(match[4]) === 0) return DEFAULT_LIST_ITEM_COLOR;
    function hex(n) { return ("0" + parseInt(n, 10).toString(16)).slice(-2); }
    return "#" + hex(match[1]) + hex(match[2]) + hex(match[3]);
  };
  window.clearSessionStorage = function (key) { sessionStorage.removeItem(key); };
  window.getUriFileName = function (uri) {
    if (!uri) return "";
    var parts = String(uri).split(/[\\\/]/);
    return parts[parts.length - 1];
  };
  window.getOrgCountryCode = function () { return "+91"; };
  window.getOrgNoOfDigits = function () { return 10; };
  window.getServerUrl = function () { return ""; };
  window.getSessionId = function () { return "local"; };
  window.getOrganizationId = function () { return "local"; };
  window.chooser = { getFile: function () { return Promise.resolve({ name: "", uri: "", mediaType: "" }); } };
  window.openGallery = function () { window.alert("Photo upload isn't available in the browser."); };
  window.openCamera = function () { window.alert("Camera capture isn't available in the browser."); };
  window.uploadFile = function (name, type, uri, onSuccess) { if (onSuccess) onSuccess(); };
  window.invokeMail = function (subject, body) {
    window.location.href = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  };
  window.shareOnWhatsApp = function (text) {
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  };
  window.FilePath = {
    resolveNativePath: function (uri, onSuccess) { if (onSuccess) onSuccess(uri); }
  };

  // ---- DB layer ----
  // Every call below just forwards to whichever backend is active
  // (window.getActiveBackend(), defined in backend.config.js). The SQL-style
  // query strings are passed through unchanged — each backend module is
  // responsible for parsing what it needs out of them.
  window.openDatabase = function () {};

  window.executeQuery = function (query, callback) {
    if (typeof callback === "function") callback(true);
  };

  window.getMaxDbId = function (query, callback) {
    var backend = getActiveBackend();
    if (!backend) { callback(0); return; }
    backend.getMaxDbId(query, callback);
  };

  window.select = function (query, callback) {
    var backend = getActiveBackend();
    if (!backend) { callback({ rows: { length: 0, item: function () { return {}; } } }); return; }
    backend.select(query, callback);
  };

  window.selectList = function (query, parseLocalData, onSuccess, callback) {
    var backend = getActiveBackend();
    if (!backend) {
      parseLocalData({ rows: { length: 0, item: function () { return {}; } } }, onSuccess, callback);
      return;
    }
    backend.selectList(query, parseLocalData, onSuccess, callback);
  };

  window.insert = function (query, dataArray, mode, callback) {
    var backend = getActiveBackend();
    if (!backend) { if (typeof callback === "function") callback({ id: 0 }, mode); return; }
    backend.insert(query, dataArray, mode, callback);
  };

  window.update = function (query, dataArray, mode, callback) {
    var backend = getActiveBackend();
    if (!backend) { if (typeof callback === "function") callback({}, mode); return; }
    backend.update(query, dataArray, mode, callback);
  };

  window.removeItem = function (query, idsArray, callback) {
    var backend = getActiveBackend();
    if (!backend) { if (typeof callback === "function") callback(0, 500, {}); return; }
    backend.removeItem(query, idsArray, callback);
  };

  // ---- ErrorHandlerScript ----
  window.ErrorHandlerScript = {
    DB_FIELD: { JSON_DATA: "json_data" },
    getInstance: function () {
      return {
        getAutoFillErrorData: function (name, callback) {
          callback({ rows: { length: 0, item: function () { return {}; } } });
        },
        saveErrorData: function () {},
        syncServerErrorData: function () {},
        deleteErrorData: function () {}
      };
    }
  };

  // ---- CacheManagerScript ----
  // IMPORTANT: Do NOT cache to sessionStorage across reloads — always fetch
  // fresh from the active backend so Class/Institution dropdowns reflect
  // the latest data.
  window.CacheManagerScript = (function () {
    var LOAD_MODE = { CLASS_LIST: "CLASS_LIST", INSTITUTION_LIST: "INSTITUTION_LIST" };
    return {
      LOAD_MODE: LOAD_MODE,
      getInstance: function () {
        return {
          loadCacheMangerList: function (mode, callback) {
            console.log("[SHIM] loadCacheMangerList mode=" + mode);
            var backend = getActiveBackend();
            if (!backend) {
              sessionStorage.setItem(mode, JSON.stringify([]));
              if (typeof callback === "function") callback();
              return;
            }
            backend.loadLookupList(mode, callback);
          }
        };
      }
    };
  })();

  // ---- ClassScript / InstitutionScript ----
  function makeLookupScript(label) {
    var INDEX = { ID: 0, NAME: 1 };
    return {
      INDEX: INDEX,
      getInstance: function () {
        return {
          populateSelection: function (listData, formField, selectedValueId) {
            if (listData == null) listData = [];
            var $field = $(formField);
            $field.empty();
            var isFilter = String(formField).indexOf("filter_") !== -1;
            $field.append($('<option value="0">' + (isFilter ? "Select All" : "Select " + label) + "</option>"));
            listData.forEach(function (row) {
              var id = row[INDEX.ID];
              var name = row[INDEX.NAME];
              var option = document.createElement("option");
              option.value = id;
              option.text = name;
              $field.append(option);
              if (id == selectedValueId && id != 0) {
                $field.val(id).change();
              }
            });
          }
        };
      }
    };
  }
  window.ClassScript = makeLookupScript("Class");
  window.InstitutionScript = makeLookupScript("Institution");

  console.log("[SHIM] globals.shim.js loaded — DB calls will route through the active backend");

})();

// Safety net: if loader is still showing after 5 seconds, force hide it
window.addEventListener("load", function() {
  setTimeout(function() {
    var el = document.getElementById("__loader__");
    if (el && el.style.display !== "none") {
      console.warn("[SHIM] Safety net: force hiding loader after 5s timeout");
      el.style.display = "none";
    }
  }, 5000);
});
