/* ============================================================================
   export-csv.js — "Export to CSV" for the Student / Category lists
   ============================================================================
   Deliberately does NOT read the legacy script's internal data array (it's
   not exposed, and reaching into it would be fragile). Instead it re-queries
   the active backend directly — select() already returns each row as a
   plain object — and turns whatever columns exist into a CSV. This makes it
   work the same way regardless of which backend is active.

   UX layer (confirm dialog, progress, success/error notifications) is purely
   additive on top of the same select()/CSV/download workflow below — the
   core export logic and backend call are unchanged.
   ========================================================================== */

(function () {

  // csvEscape/downloadCsv now live in js/csv-utils.js (deduped during the
  // v1.0 release audit — were independently copy-pasted in bulk-operations.js
  // too). Falls back to a local copy if csv-utils.js failed to load.
  var csvEscape = (window.CsvUtils && window.CsvUtils.csvEscape) || function (value) {
    if (value == null) return "";
    var str = String(value);
    if (/[",\n]/.test(str)) str = '"' + str.replace(/"/g, '""') + '"';
    return str;
  };
  var downloadCsv = (window.CsvUtils && window.CsvUtils.downloadCsv) || function (filename, csvText) {
    var blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  function rowsToCsv(rows) {
    if (!rows.length) return "";
    var columns = Object.keys(rows[0]);
    var lines = [columns.map(csvEscape).join(",")];
    rows.forEach(function (row) {
      lines.push(columns.map(function (col) { return csvEscape(row[col]); }).join(","));
    });
    return lines.join("\r\n");
  }

  /* ── Notifications (success / error / info) ──────────────────────────────
     Reuses BulkOps' colored toast when available (already loaded on the
     Student page) so success/error look consistent with the rest of the
     app; falls back to the existing showOperationMessage/alert shim. */
  function notify(message, kind) {
    if (window.BulkOps && typeof window.BulkOps.showToast === "function") {
      window.BulkOps.showToast(message, kind);
      return;
    }
    if (typeof showOperationMessage === "function") {
      var label = kind === "danger" ? "Error" : kind === "warning" ? "Warning" : kind === "success" ? "Success" : "Info";
      showOperationMessage(message, label, null);
      return;
    }
    alert(message);
  }

  /* ── Inject styles once (button, confirm dialog, progress panel) ───────── */
  function ensureStyles() {
    if (document.getElementById("export_csv_styles")) return;
    var style = document.createElement("style");
    style.id = "export_csv_styles";
    style.textContent = [
      ".export-btn-lg{display:inline-flex;align-items:center;gap:8px;",
      "background:var(--app-theme-color,#2B2640);color:#fff;border:none;",
      "padding:11px 20px;border-radius:999px;font-size:14.5px;font-weight:600;",
      "cursor:pointer;text-decoration:none;line-height:1;white-space:nowrap;",
      "box-shadow:0 3px 10px rgba(0,0,0,.18);transition:transform .15s ease,box-shadow .15s ease,opacity .15s ease;",
      "min-height:44px;touch-action:manipulation;}",
      ".export-btn-lg i{font-size:16px;}",
      ".export-btn-lg:hover,.export-btn-lg:focus{opacity:.92;transform:translateY(-1px);color:#fff;box-shadow:0 5px 14px rgba(0,0,0,.24);}",
      ".export-btn-lg:active{transform:translateY(0);}",
      ".export-btn-lg[disabled]{opacity:.6;cursor:not-allowed;transform:none;}",
      "@media (max-width:640px){",
      "  .export-btn-lg{width:100%;justify-content:center;padding:13px 16px;font-size:15px;margin-left:0 !important;margin-top:8px;}",
      "}",
      ".export-modal-overlay{position:fixed;inset:0;background:rgba(20,18,30,.45);",
      "display:flex;align-items:center;justify-content:center;z-index:3000;padding:16px;}",
      ".export-modal-overlay[hidden]{display:none;}",
      ".export-modal{background:#fff;border-radius:14px;max-width:340px;width:100%;",
      "padding:22px 22px 18px;box-shadow:0 16px 40px rgba(0,0,0,.28);text-align:center;",
      "animation:exportModalIn .16s ease;}",
      "@keyframes exportModalIn{from{transform:scale(.95);opacity:0;}to{transform:scale(1);opacity:1;}}",
      ".export-modal-icon{font-size:30px;color:var(--app-theme-color,#2B2640);margin-bottom:10px;}",
      ".export-modal h3{margin:0 0 6px;font-size:16.5px;color:#222;}",
      ".export-modal p{margin:0 0 18px;font-size:13.5px;color:#555;line-height:1.4;}",
      ".export-modal-actions{display:flex;gap:10px;}",
      ".export-modal-actions button{flex:1;border-radius:999px;padding:11px 14px;font-size:14px;",
      "font-weight:600;border:none;cursor:pointer;min-height:44px;touch-action:manipulation;}",
      ".export-modal-btn-cancel{background:#f1f0f4;color:#444;}",
      ".export-modal-btn-cancel:hover{background:#e6e4ea;}",
      ".export-modal-btn-download{background:var(--app-theme-color,#2B2640);color:#fff;}",
      ".export-modal-btn-download:hover{opacity:.92;}",
      ".export-progress-panel{background:#fff;border-radius:14px;max-width:300px;width:100%;",
      "padding:26px 22px;box-shadow:0 16px 40px rgba(0,0,0,.28);text-align:center;}",
      ".export-progress-spinner{width:34px;height:34px;border-radius:50%;margin:0 auto 14px;",
      "border:3px solid #e6e4ea;border-top-color:var(--app-theme-color,#2B2640);animation:exportSpin .7s linear infinite;}",
      "@keyframes exportSpin{to{transform:rotate(360deg);}}",
      ".export-progress-text{font-size:14px;color:#333;font-weight:600;margin-bottom:10px;}",
      ".export-progress-track{height:6px;border-radius:6px;background:#eee;overflow:hidden;}",
      ".export-progress-fill{height:100%;width:40%;border-radius:6px;background:var(--app-theme-color,#2B2640);",
      "animation:exportIndeterminate 1.1s ease-in-out infinite;}",
      "@keyframes exportIndeterminate{0%{transform:translateX(-100%);}100%{transform:translateX(250%);}}",
      "@media (prefers-reduced-motion: reduce){.export-modal{animation:none;}.export-progress-spinner{animation:none;}.export-progress-fill{animation:none;width:100%;}}"
    ].join("");
    document.head.appendChild(style);
  }

  /* ── Confirmation dialog: "Do you want to download <label>?" ────────────── */
  function showConfirm(label, onConfirm) {
    ensureStyles();
    var overlay = document.getElementById("export_confirm_overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "export_confirm_overlay";
      overlay.className = "export-modal-overlay";
      overlay.hidden = true;
      overlay.innerHTML =
        '<div class="export-modal" role="dialog" aria-modal="true" aria-labelledby="export_confirm_title">' +
          '<div class="export-modal-icon"><i class="fas fa-file-csv"></i></div>' +
          '<h3 id="export_confirm_title">Export to CSV</h3>' +
          '<p id="export_confirm_text"></p>' +
          '<div class="export-modal-actions">' +
            '<button type="button" class="export-modal-btn-cancel" id="export_confirm_cancel">Cancel</button>' +
            '<button type="button" class="export-modal-btn-download" id="export_confirm_download">Download</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closeConfirm();
      });
    }
    document.getElementById("export_confirm_text").textContent =
      "Do you want to download " + label + "?";
    overlay.hidden = false;

    var cancelBtn = document.getElementById("export_confirm_cancel");
    var downloadBtn = document.getElementById("export_confirm_download");

    function closeConfirm() { overlay.hidden = true; cleanup(); }
    function onDownloadClick() { overlay.hidden = true; cleanup(); onConfirm(); }
    function onKeydown(e) { if (e.key === "Escape") closeConfirm(); }
    function cleanup() {
      cancelBtn.removeEventListener("click", closeConfirm);
      downloadBtn.removeEventListener("click", onDownloadClick);
      document.removeEventListener("keydown", onKeydown);
    }

    cancelBtn.addEventListener("click", closeConfirm);
    downloadBtn.addEventListener("click", onDownloadClick);
    document.addEventListener("keydown", onKeydown);
  }

  /* ── Export progress panel (separate from the global app loader so the
     user gets export-specific feedback while data is fetched/converted) ── */
  function showProgress(text) {
    ensureStyles();
    var overlay = document.getElementById("export_progress_overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "export_progress_overlay";
      overlay.className = "export-modal-overlay";
      overlay.innerHTML =
        '<div class="export-progress-panel">' +
          '<div class="export-progress-spinner"></div>' +
          '<div class="export-progress-text" id="export_progress_text"></div>' +
          '<div class="export-progress-track"><div class="export-progress-fill"></div></div>' +
        '</div>';
      document.body.appendChild(overlay);
    }
    document.getElementById("export_progress_text").textContent = text;
    overlay.hidden = false;
  }

  function updateProgress(text) {
    var el = document.getElementById("export_progress_text");
    if (el) el.textContent = text;
  }

  function hideProgress() {
    var overlay = document.getElementById("export_progress_overlay");
    if (overlay) overlay.hidden = true;
  }

  // tableName matches what the active backend's select() expects to parse
  // out of a "SELECT * FROM <table>" style query (see gas.backend.js).
  // Behavior/workflow is unchanged from the original implementation: same
  // query, same CSV building, same download mechanism. Progress feedback
  // and success/error notifications are layered on top.
  function exportTable(tableName, filenamePrefix) {
    ensureStyles();
    showProgress("Preparing export…");

    // Gives the user a sense of progress while the (single, non-chunked)
    // backend request is in flight.
    var stageTimer = setTimeout(function () {
      updateProgress("Fetching " + filenamePrefix + " data…");
    }, 500);

    // Safety net: if the backend never calls back (e.g. dropped network
    // request), surface an error instead of leaving the user staring at a
    // spinner forever.
    var settled = false;
    var watchdog = setTimeout(function () {
      if (settled) return;
      settled = true;
      clearTimeout(stageTimer);
      hideProgress();
      notify("Export failed. Please check your connection and try again.", "danger");
    }, 20000);

    try {
      select("SELECT * FROM " + tableName, function (resultSet) {
        if (settled) return; // watchdog already fired
        settled = true;
        clearTimeout(stageTimer);
        clearTimeout(watchdog);

        try {
          var rows = [];
          for (var i = 0; i < resultSet.rows.length; i++) rows.push(resultSet.rows.item(i));

          if (rows.length === 0) {
            hideProgress();
            notify("Nothing to export yet.", "info");
            return;
          }

          updateProgress("Generating file…");
          var csv = rowsToCsv(rows);
          var stamp = new Date().toISOString().slice(0, 10);
          downloadCsv(filenamePrefix + "_" + stamp + ".csv", csv);

          hideProgress();
          notify("Exported " + rows.length + " " + filenamePrefix + " record(s) successfully.", "success");
        } catch (innerErr) {
          console.error("[ExportCsv] Failed while building/downloading CSV:", innerErr);
          hideProgress();
          notify("Export failed while generating the file. Please try again.", "danger");
        }
      });
    } catch (err) {
      if (!settled) {
        settled = true;
        clearTimeout(stageTimer);
        clearTimeout(watchdog);
      }
      console.error("[ExportCsv] Export request failed:", err);
      hideProgress();
      notify("Export failed. Please try again.", "danger");
    }
  }

  // New: confirmation-gated export ("Do you want to download <label>?" →
  // Download / Cancel) wrapping the unchanged exportTable() workflow above.
  function exportWithConfirm(tableName, filenamePrefix, label) {
    showConfirm(label || (filenamePrefix + " data"), function () {
      exportTable(tableName, filenamePrefix);
    });
  }

  window.ExportCsv = {
    exportTable: exportTable,           // unchanged signature/behavior, kept for compatibility
    exportWithConfirm: exportWithConfirm
  };

})();
