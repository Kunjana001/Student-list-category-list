/* ============================================================================
   csv-utils.js — shared CSV helpers
   Extracted during the v1.0 release audit: csvEscape()/downloadCsv() were
   independently duplicated in export-csv.js and bulk-operations.js. Each
   file keeps its own rowsToCsv() (they build different column sets), but
   both now share the escaping/download primitives below.
   ========================================================================== */
(function () {
  function csvEscape(value) {
    if (value == null) return "";
    var str = String(value);
    if (/["\n\r]/.test(str)) str = '"' + str.replace(/"/g, '""') + '"';
    return str;
  }

  function downloadCsv(filename, csvText) {
    var blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  window.CsvUtils = { csvEscape: csvEscape, downloadCsv: downloadCsv };
})();
