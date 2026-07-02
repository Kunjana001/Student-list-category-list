/* ============================================================================
   gas.backend.js — Google Apps Script / Google Sheets backend adapter
   ============================================================================
   Implements the BACKEND_INTERFACE (see backend.config.js) on top of a
   published Google Apps Script web app, which itself reads/writes a
   Google Sheet. This is the same logic that used to live inline inside
   globals.shim.js — moved here so it's a swappable, self-contained module.
   ========================================================================== */

(function () {

  var GAS_URL = "https://script.google.com/macros/s/AKfycbws5RamzurSLki5zXgyIL65r43XrmmSawoqbgo_x86gX9SQjAt3PqNzOW4qq_GEqzGD/exec";

  var TABLE_MAP = {
    "student":     "Student",
    "category":    "Category",
    "class":       "Class",
    "institution": "Institution"
  };

  function gasTableName(sqlName) {
    if (!sqlName) return sqlName;
    return TABLE_MAP[sqlName.toLowerCase()] || sqlName;
  }

  // Every request gets a hard timeout. Without this, a stalled or hung
  // request (e.g. a login/redirect page instead of JSON, a flaky network,
  // or a domain-restricted deployment requiring sign-in) can leave fetch()
  // pending forever — and since showLoader()/hideLoader() are paired around
  // these calls, a request that never settles means the loading spinner
  // never goes away. The timeout guarantees onError always fires.
  var REQUEST_TIMEOUT_MS = 12000;

  function gasRequest(params, onSuccess, onError) {
    var url = GAS_URL + "?" + Object.keys(params).map(function (k) {
      return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]);
    }).join("&");

    console.log("[GAS] →", url);

    var controller = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      if (controller) controller.abort();
    }, REQUEST_TIMEOUT_MS);

    fetch(url, controller ? { signal: controller.signal } : undefined)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        clearTimeout(timer);
        console.log("[GAS] ←", JSON.stringify(data).substring(0, 200));
        if (typeof onSuccess === "function") onSuccess(data);
      })
      .catch(function (err) {
        clearTimeout(timer);
        if (timedOut) {
          console.error("[GAS] TIMED OUT after " + REQUEST_TIMEOUT_MS + "ms:", url);
        } else {
          console.error("[GAS] FAILED:", err);
        }
        // Let the UI know this was a real connection failure, not just an
        // empty table — empty-state.js listens for this to show a
        // "couldn't connect, tap to retry" message instead of "no data".
        window.dispatchEvent(new CustomEvent("backend-connection-error", {
          detail: { timedOut: timedOut, url: url }
        }));
        if (typeof onError === "function") onError(err);
      });
  }

  function fakeResultSet(data) {
    if (!Array.isArray(data)) data = [];
    return {
      rows: {
        length: data.length,
        item: function (i) { return data[i]; }
      }
    };
  }

  function parseTableName(query) {
    var m = query.match(/FROM\s+([a-zA-Z_]+)/i) ||
            query.match(/INTO\s+([a-zA-Z_]+)/i) ||
            query.match(/UPDATE\s+([a-zA-Z_]+)/i) ||
            query.match(/CREATE TABLE IF NOT EXISTS\s+([a-zA-Z_]+)/i);
    return m ? m[1] : null;
  }
  function parseColumns(query) {
    var m = query.match(/\(([^()]+)\)\s*VALUES/i);
    if (!m) return [];
    return m[1].split(",").map(function (c) { return c.trim(); });
  }
  function parseSetColumns(query) {
    var m = query.match(/SET\s+(.+)\s+WHERE/i);
    if (!m) return [];
    return m[1].split(",").map(function (pair) { return pair.split("=")[0].trim(); });
  }
  function parseWhereIdValue(query) {
    var m = query.match(/WHERE\s+([a-zA-Z_]+)\s*=\s*['"]?([\w-]+)['"]?\s*$/i);
    return m ? { field: m[1], value: m[2] } : null;
  }
  function parseSimpleWhereId(query) {
    var m = query.match(/WHERE\s+([a-zA-Z_]+)\s*=\s*['"]?([\w-]+)['"]?/i);
    return m ? { field: m[1], value: m[2] } : null;
  }
  function parseMaxField(query) {
    var m = query.match(/MAX\(\s*([a-zA-Z_]+)\s*\)/i);
    return m ? m[1] : null;
  }

  /** SHA-256 — works on file://, http://, and https:// */
  function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      try {
        var encoded = new TextEncoder().encode(text);
        return window.crypto.subtle.digest("SHA-256", encoded).then(function (buf) {
          return Array.from(new Uint8Array(buf))
            .map(function (b) { return ("0" + b.toString(16)).slice(-2); })
            .join("");
        }).catch(function() { return Promise.resolve(sha256PureJS(text)); });
      } catch(e) { return Promise.resolve(sha256PureJS(text)); }
    }
    return Promise.resolve(sha256PureJS(text));
  }

  function sha256PureJS(str) {
    function rr(v,a){ return (v>>>a)|(v<<(32-a)); }
    var mp=Math.pow, mw=mp(2,32), res='', words=[], abl=str.length*8;
    var h=sha256PureJS.h||(sha256PureJS.h=[]), k=sha256PureJS.k||(sha256PureJS.k=[]);
    var pc=k.length, ic={};
    for(var c=2;pc<64;c++){if(!ic[c]){for(var x=0;x<313;x+=c)ic[x]=c;h[pc]=(mp(c,.5)*mw)|0;k[pc++]=(mp(c,1/3)*mw)|0;}}
    str+='\x80'; while(str.length%64-56)str+='\x00';
    for(var i=0;i<str.length;i++){var jj=str.charCodeAt(i);if(jj>>8)return'';words[i>>2]|=jj<<((3-i)%4*8);}
    words[words.length]=((abl/mw)|0); words[words.length]=abl;
    for(var j=0;j<words.length;){
      var w=words.slice(j,j+=16), oh=h.slice(0);
      for(i=0;i<64;i++){
        var w15=w[i-15],w2=w[i-2],a=oh[0],e=oh[4];
        var t1=oh[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&oh[5])^((~e)&oh[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
        var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&oh[1])^(a&oh[2])^(oh[1]&oh[2]));
        oh=[(t1+t2)|0].concat(oh); oh[4]=(oh[4]+t1)|0; oh.length=8;
      }
      h=h.map(function(x,i){return(x+oh[i])|0;});
    }
    for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(h[i]>>(j*8))&255;res+=((b<16)?'0':'')+b.toString(16);}
    return res;
  }

  var GasBackend = {

    name: "GAS",

    select: function (query, callback) {
      var table = gasTableName(parseTableName(query));
      var where = parseSimpleWhereId(query);
      console.log("[GAS-BACKEND] select table=" + table + (where ? " where=" + JSON.stringify(where) : ""));
      gasRequest(
        { action: "list", table: table },
        function (data) {
          var rows = Array.isArray(data) ? data : [];
          if (where) {
            rows = rows.filter(function (r) { return String(r[where.field]) === String(where.value); });
          }
          callback(fakeResultSet(rows));
        },
        function () { callback(fakeResultSet([])); }
      );
    },

    selectList: function (query, parseLocalData, onSuccess, callback) {
      var table = gasTableName(parseTableName(query));
      console.log("[GAS-BACKEND] selectList table=" + table);
      gasRequest(
        { action: "list", table: table },
        function (data) {
          var rows = Array.isArray(data) ? data : [];
          parseLocalData(fakeResultSet(rows), onSuccess, callback);
        },
        function () { parseLocalData(fakeResultSet([]), onSuccess, callback); }
      );
    },

    insert: function (query, dataArray, mode, callback) {
      var table = gasTableName(parseTableName(query));
      var columns = parseColumns(query);
      var row = {};
      columns.forEach(function (col, i) { row[col] = dataArray[i]; });
      console.log("[GAS-BACKEND] insert table=" + table, row);
      gasRequest(
        { action: "insert", table: table, data: JSON.stringify(row) },
        function (data) {
          if (typeof callback === "function") {
            callback({ id: (data && data.id) ? data.id : row[columns[0]] }, mode);
          }
        },
        function () {
          if (typeof callback === "function") callback({ id: row[columns[0]] }, mode);
        }
      );
    },

    update: function (query, dataArray, mode, callback) {
      var table = gasTableName(parseTableName(query));
      var columns = parseSetColumns(query);
      var where = parseWhereIdValue(query);
      var row = {};
      columns.forEach(function (col, i) { row[col] = dataArray[i]; });
      var params = { action: "update", table: table, data: JSON.stringify(row) };
      if (where) { params.idField = where.field; params.idValue = where.value; }
      console.log("[GAS-BACKEND] update table=" + table, params);
      gasRequest(
        params,
        function () { if (typeof callback === "function") callback({}, mode); },
        function () { if (typeof callback === "function") callback({}, mode); }
      );
    },

    removeItem: function (query, idsArray, callback) {
      var table = gasTableName(parseTableName(query));
      var field = null;
      var inMatch = query.match(/WHERE\s+([a-zA-Z_]+)\s+IN\s*\(/i);
      if (inMatch) {
        field = inMatch[1];
      } else {
        var where = parseSimpleWhereId(query);
        field = where ? where.field : null;
        if ((!idsArray || idsArray.length === 0) && where) idsArray = [where.value];
      }
      console.log("[GAS-BACKEND] removeItem table=" + table + " ids=" + idsArray);
      gasRequest(
        { action: "delete", table: table, idField: field, ids: idsArray.join(",") },
        function (data) {
          var count = (data && data.deletedCount != null) ? data.deletedCount : idsArray.length;
          if (typeof callback === "function") callback(count, 200, {});
        },
        function () {
          if (typeof callback === "function") callback(0, 500, {});
        }
      );
    },

    getMaxDbId: function (query, callback) {
      var table = gasTableName(parseTableName(query));
      var field = parseMaxField(query);
      console.log("[GAS-BACKEND] getMaxDbId table=" + table + " field=" + field);
      gasRequest(
        { action: "maxid", table: table, field: field },
        function (data) {
          var max = (data && data.maxId != null) ? parseInt(data.maxId, 10) : 0;
          if (isNaN(max)) max = 0;
          callback(max);
        },
        function () { callback(0); }
      );
    },

    // mode is window.CacheManagerScript.LOAD_MODE.CLASS_LIST / INSTITUTION_LIST
    loadLookupList: function (mode, callback) {
      var table = (mode === "CLASS_LIST") ? "Class" : "Institution";
      console.log("[GAS-BACKEND] loadLookupList mode=" + mode + " table=" + table);
      gasRequest(
        { action: "lookup", table: table },
        function (data) {
          var list = Array.isArray(data) ? data : [];
          sessionStorage.setItem(mode, JSON.stringify(list));
          if (typeof callback === "function") callback();
        },
        function () {
          sessionStorage.setItem(mode, JSON.stringify([]));
          if (typeof callback === "function") callback();
        }
      );
    },

    // ---- Auth (v1.0 — Advanced Session Management) ----
    // Passwords are SHA-256 hashed client-side; plain text never leaves the browser.

    /**
     * login — issues a full session record from the server.
     * callback(result) where result on success =
     *   { success: true, name, sessionId, sessionToken, loginAt, expiresAt, rememberMe }
     * and on failure = { success: false, message }
     */
    login: function (username, password, rememberMe, callback) {
      // Support old 3-arg call signature (no rememberMe)
      if (typeof rememberMe === "function") { callback = rememberMe; rememberMe = false; }
      console.log("[GAS-BACKEND] login username=" + username);
      sha256Hex(password).then(function (hash) {
        gasRequest(
          { action: "login", username: username, password: hash, rememberMe: rememberMe ? "1" : "0" },
          function (data) {
            callback(data && typeof data === "object"
              ? data
              : { success: false, message: "Unexpected server response" });
          },
          function () { callback({ success: false, message: "NETWORK_ERROR" }); }
        );
      });
    },

    /**
     * validateSession — authoritative server-side session check.
     * Called on page load for protected pages.
     * callback(result) where result = { valid: true } or { valid: false, reason }
     */
    validateSession: function (username, sessionId, sessionToken, callback) {
      console.log("[GAS-BACKEND] validateSession username=" + username);
      gasRequest(
        { action: "validateSession", username: username,
          sessionId: sessionId, sessionToken: sessionToken },
        function (data) {
          callback(data && typeof data === "object"
            ? data
            : { valid: false, reason: "BAD_RESPONSE" });
        },
        function () { callback({ valid: false, reason: "NETWORK_ERROR" }); }
      );
    },

    /**
     * touchSession — lightweight heartbeat; keeps lastActivityAt current on the server.
     * Called every ~5 min while the user is active (see globals.shim.js).
     * callback(result) where result = { success: true } or { success: false, reason }
     */
    touchSession: function (username, sessionId, sessionToken, callback) {
      gasRequest(
        { action: "touchSession", username: username,
          sessionId: sessionId, sessionToken: sessionToken },
        function (data) {
          callback(data && typeof data === "object"
            ? data
            : { success: false, reason: "BAD_RESPONSE" });
        },
        function () { callback({ success: false, reason: "NETWORK_ERROR" }); }
      );
    },

    /**
     * logout — clears the server-side session record for this sessionId.
     * Fire-and-forget; the client clears localStorage regardless.
     */
    logout: function (username, sessionId, callback) {
      console.log("[GAS-BACKEND] logout username=" + username);
      gasRequest(
        { action: "logout", username: username, sessionId: sessionId },
        function (data) {
          if (typeof callback === "function") callback(data);
        },
        function () { if (typeof callback === "function") callback({ success: false }); }
      );
    },


    /**
     * forgotPassword: sends reset token to GAS for storage (+ optional email).
     * callback(result) where result = { success: true } or { success: false, message }
     */
    forgotPassword: function (username, token, callback) {
      console.log("[GAS-BACKEND] forgotPassword username=" + username);
      gasRequest(
        { action: "forgotPassword", username: username, token: token },
        function (data) {
          callback(data && typeof data === "object"
            ? data
            : { success: false, message: "Unexpected server response" });
        },
        function () { callback({ success: false, message: "NETWORK_ERROR" }); }
      );
    },

    /**
     * changePassword: updates password hash; clears session + reset tokens.
     */
    changePassword: function (username, passwordHash, callback) {
      console.log("[GAS-BACKEND] changePassword username=" + username);
      gasRequest(
        { action: "changePassword", username: username, passwordHash: passwordHash },
        function (data) {
          callback(data && typeof data === "object"
            ? data
            : { success: false, message: "Unexpected server response" });
        },
        function () { callback({ success: false, message: "NETWORK_ERROR" }); }
      );
    },

    /**
     * applyResetToken: validates a reset token and sets the new password atomically.
     * callback(result) where result = { success: true, username } or { success: false, message }
     */
    applyResetToken: function (token, newPasswordHash, callback) {
      console.log("[GAS-BACKEND] applyResetToken");
      gasRequest(
        { action: "applyResetToken", token: token, passwordHash: newPasswordHash },
        function (data) {
          callback(data && typeof data === "object"
            ? data
            : { success: false, message: "Unexpected server response" });
        },
        function () { callback({ success: false, message: "NETWORK_ERROR" }); }
      );
    },

    /**
     * register: callback(result) = { success: true } or { success: false, message }
     */
    register: function (name, username, password, callback) {
      console.log("[GAS-BACKEND] register username=" + username);
      sha256Hex(password).then(function (hash) {
        gasRequest(
          { action: "register", name: name, username: username, password: hash },
          function (data) {
            callback(data && typeof data === "object"
              ? data
              : { success: false, message: "Unexpected server response" });
          },
          function () { callback({ success: false, message: "NETWORK_ERROR" }); }
        );
      });
    }
  };

  window.BACKEND_REGISTRY = window.BACKEND_REGISTRY || {};
  window.BACKEND_REGISTRY.GAS = GasBackend;

  console.log("[GAS-BACKEND] registered");

})();
