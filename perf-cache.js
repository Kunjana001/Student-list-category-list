/* ============================================================================
   perf-cache.js — Additive caching + request dedupe for the GAS backend
   ----------------------------------------------------------------------------
   - Wraps GasBackend.selectList / select so action=list responses are cached
     in-memory + sessionStorage (SWR pattern).
   - Dedupes concurrent identical requests (one network call, many callbacks).
   - Fires a tiny window event 'perf-cache-hit' so UIs can hide skeletons.

   No architecture change: only monkey-patches existing methods if present.
   ========================================================================== */
(function () {
  if (!window || window.__perfCacheInstalled) return;
  window.__perfCacheInstalled = true;

  var TTL_MS = {
    Student:     60 * 1000,           // 60s
    Category:    5  * 60 * 1000,      // 5 min
    Class:       5  * 60 * 1000,
    Institution: 10 * 60 * 1000
  };
  var DEFAULT_TTL = 60 * 1000;

  var mem = {};        // table -> { ts, rows }
  var inflight = {};   // table -> Promise

  function ttlFor(table) { return TTL_MS[table] || DEFAULT_TTL; }

  function ssKey(table) { return 'perfcache:' + table; }

  function readSS(table) {
    try {
      var raw = sessionStorage.getItem(ssKey(table));
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.ts || !Array.isArray(obj.rows)) return null;
      return obj;
    } catch (e) { return null; }
  }
  function writeSS(table, rows) {
    try {
      sessionStorage.setItem(ssKey(table), JSON.stringify({ ts: Date.now(), rows: rows }));
    } catch (e) {}
  }
  function getCached(table) {
    var m = mem[table];
    if (m) return m;
    var ss = readSS(table);
    if (ss) { mem[table] = ss; return ss; }
    return null;
  }
  function fresh(entry, table) {
    return entry && (Date.now() - entry.ts) < ttlFor(table);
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
    var m = (query || '').match(/FROM\s+([a-zA-Z_]+)/i);
    return m ? m[1] : null;
  }
  // Mirror gas.backend.js TABLE_MAP
  var TABLE_MAP = { student: "Student", category: "Category", class: "Class", institution: "Institution" };
  function norm(t) { return t ? (TABLE_MAP[t.toLowerCase()] || t) : t; }

  function install() {
    if (!window.GasBackend || window.GasBackend.__perfWrapped) {
      // try again shortly — gas.backend.js may load after us
      return false;
    }
    var B = window.GasBackend;
    B.__perfWrapped = true;

    var origSelectList = B.selectList;
    var origSelect     = B.select;

    function fetchListThroughOriginal(query, cb) {
      // Call the original selectList with a passthrough parser so we get raw rows.
      origSelectList.call(B, query, function passthrough(rs, onSuccess, callback) {
        var rows = [];
        if (rs && rs.rows) {
          for (var i = 0; i < rs.rows.length; i++) rows.push(rs.rows.item(i));
        }
        cb(rows);
        // Don't call onSuccess/callback here — the real caller invokes us
        // with its OWN parser; we handle that in the wrapper below.
      }, null, null);
    }

    B.selectList = function (query, parseLocalData, onSuccess, callback) {
      var table = norm(parseTableName(query));
      if (!table) return origSelectList.apply(B, arguments);

      var entry = getCached(table);

      // 1) Serve cached immediately if present (even if stale → SWR)
      if (entry) {
        try { parseLocalData(fakeResultSet(entry.rows), onSuccess, callback); } catch (e) { console.error(e); }
        window.dispatchEvent(new CustomEvent('perf-cache-hit', { detail: { table: table, fresh: fresh(entry, table) } }));
        if (fresh(entry, table)) return; // fresh enough, skip network
      }

      // 2) Dedupe in-flight
      if (inflight[table]) {
        inflight[table].then(function (rows) {
          if (!entry) { // first-time caller still waiting
            try { parseLocalData(fakeResultSet(rows), onSuccess, callback); } catch (e) { console.error(e); }
          }
        });
        return;
      }

      // 3) Refresh
      inflight[table] = new Promise(function (resolve) {
        fetchListThroughOriginal(query, function (rows) {
          mem[table] = { ts: Date.now(), rows: rows };
          writeSS(table, rows);
          inflight[table] = null;
          if (!entry) {
            // No cached version was shown — render now
            try { parseLocalData(fakeResultSet(rows), onSuccess, callback); } catch (e) { console.error(e); }
          } else {
            // Stale-while-revalidate: notify UI it may want to re-render
            window.dispatchEvent(new CustomEvent('perf-cache-refresh', { detail: { table: table } }));
          }
          resolve(rows);
        });
      });
    };

    // Invalidate cache on mutations so next read refetches.
    function invalidate(table) {
      if (!table) return;
      delete mem[table];
      try { sessionStorage.removeItem(ssKey(table)); } catch (e) {}
    }

    ['insert', 'update', 'removeItem'].forEach(function (fn) {
      var orig = B[fn];
      if (typeof orig !== 'function') return;
      B[fn] = function (query) {
        var table = norm(parseTableName(query) || (query || '').match(/INTO\s+([a-zA-Z_]+)/i)?.[1] || (query || '').match(/UPDATE\s+([a-zA-Z_]+)/i)?.[1]);
        invalidate(table);
        return orig.apply(B, arguments);
      };
    });

    console.log('[perf-cache] installed');
    return true;
  }

  // Try now; if GasBackend isn't ready, poll briefly.
  if (!install()) {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (install() || tries > 40) clearInterval(iv);
    }, 50);
  }
})();
