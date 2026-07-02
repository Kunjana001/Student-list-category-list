/* ============================================================================
   bulk-operations.js  —  Bulk Operations for Student PWA v16
   ============================================================================
   Provides: Multi-Select, Select All, Bulk Delete, Bulk Export, Bulk Category Assignment.
   Designed to integrate cleanly with the existing StudentScript multi-select
   infrastructure (mMultiSelectedList, mSearchList, getMultiSelectData, etc.)
   without altering the core data structure.

   Public surface:  window.BulkOps
   ========================================================================== */

(function () {
  'use strict';

  // ── Helpers ────────────────────────────────────────────────────────────────

  function esc(v) {
    return (v == null ? '' : String(v)).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getScript() {
    return (typeof StudentScript !== 'undefined') ? StudentScript.getInstance() : null;
  }

  // Returns the selected rows from whatever the current StudentScript exposes.
  // Uses the public accessor or falls back to the internal reference.
  function getSelected() {
    var s = getScript();
    if (s && typeof s.getMultiSelectData === 'function') return s.getMultiSelectData();
    return [];
  }

  // SUMMARY_INDEX mirrors the one in Student.script.js (positional array layout).
  var SI = {
    STUDENT_ID:    0,
    CLASS_ID:      1,
    NAME:          2,
    ROLL_NUMBER:   3,
    MOBILE:        4,
    EMAIL:         5,
    PARENT_MOBILE: 6,
    TELEGRAM:      7,
    PARENT_EMAIL:  8,
    INSTITUTION_ID:9
  };

  var LABEL = {
    STUDENT_ID:     'Student ID',
    CLASS_ID:       'Class ID',
    NAME:           'Name',
    ROLL_NUMBER:    'Roll Number',
    MOBILE:         'Mobile',
    EMAIL:          'Email',
    PARENT_MOBILE:  'Parent Mobile',
    TELEGRAM:       'Telegram',
    PARENT_EMAIL:   'Parent Email',
    INSTITUTION_ID: 'Institution ID'
  };

  // ── CSV Export ─────────────────────────────────────────────────────────────

  // csvEscape/downloadCsv now live in js/csv-utils.js (deduped during the
  // v1.0 release audit). rowsToCsv stays here since it builds this file's
  // own labeled column set (LABEL/SI), unlike export-csv.js's generic one.
  function csvEscape(v) {
    if (window.CsvUtils && window.CsvUtils.csvEscape) return window.CsvUtils.csvEscape(v);
    if (v == null) return '';
    var s = String(v);
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function rowsToCsv(rows) {
    var keys = Object.keys(LABEL);
    var header = keys.map(function (k) { return csvEscape(LABEL[k]); }).join(',');
    var lines = [header];
    rows.forEach(function (row) {
      lines.push(keys.map(function (k) { return csvEscape(row[SI[k]]); }).join(','));
    });
    return lines.join('\r\n');
  }

  function downloadCsv(filename, csvText) {
    if (window.CsvUtils && window.CsvUtils.downloadCsv) return window.CsvUtils.downloadCsv(filename, csvText);
    var blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function bulkExport() {
    var rows = getSelected();
    if (!rows || rows.length === 0) {
      showToast('No students selected for export.', 'warning');
      return;
    }
    var csv = rowsToCsv(rows);
    var stamp = new Date().toISOString().slice(0, 10);
    downloadCsv('students_bulk_' + stamp + '.csv', csv);
    closeBulkMenu();
    showToast('Exported ' + rows.length + ' student(s).', 'success');
  }

  // ── Bulk Delete ────────────────────────────────────────────────────────────

  function bulkDelete() {
    var rows = getSelected();
    if (!rows || rows.length === 0) {
      showToast('No students selected.', 'warning');
      return;
    }
    closeBulkMenu();

    showConfirmDialog(
      'Delete ' + rows.length + ' student(s)?',
      'This action cannot be undone.',
      'Delete', 'danger',
      function () {
        var ids = rows.map(function (r) { return r[SI.STUDENT_ID]; });
        showLoader('Deleting…', 'Please wait');

        var query = 'DELETE FROM student WHERE student_id IN (' + ids.join(',') + ')';
        removeItem(query, ids, function (count, statusCode) {
          hideLoader();

          // Patch in-memory storage to keep UI consistent (mirrors parseDeleteResponse)
          var studentList = getStorageData(SESSION_OBJECT.STUDENT_SUMMARY_DATA) || [];
          ids.forEach(function (id) {
            for (var j = studentList.length - 1; j >= 0; j--) {
              if (studentList[j][SI.STUDENT_ID] == id) { studentList.splice(j, 1); break; }
            }
          });
          setStorageData(studentList, SESSION_OBJECT.STUDENT_SUMMARY_DATA);

          var s = getScript();
          if (s && typeof s.resetMultiSelection === 'function') s.resetMultiSelection();

          // Re-render list
          if (typeof doFilterStudentList === 'function') doFilterStudentList();
          else if (s && typeof s.parseListFromStorage === 'function') s.parseListFromStorage();

          showToast(count + ' student(s) deleted.', 'success');
        });
      }
    );
  }

  // ── Bulk Category Assignment ───────────────────────────────────────────────

  function bulkAssignCategory() {
    var rows = getSelected();
    if (!rows || rows.length === 0) {
      showToast('No students selected.', 'warning');
      return;
    }
    closeBulkMenu();
    openCategoryModal(rows);
  }

  function openCategoryModal(rows) {
    removeBulkCategoryModal();

    var classList = (typeof getStorageData === 'function')
      ? (getStorageData(SESSION_OBJECT.CLASS_LIST) || [])
      : [];

    var optionsHtml = '<option value="0">— Select a class —</option>';
    classList.forEach(function (cls) {
      optionsHtml += '<option value="' + esc(cls[0]) + '">' + esc(cls[1]) + '</option>';
    });

    var modalHtml =
      '<div class="modal fade" id="bulk_category_modal" tabindex="-1" role="dialog">' +
        '<div class="modal-dialog modal-dialog-centered" role="document">' +
          '<div class="modal-content">' +
            '<div class="modal-header" style="border-bottom:1px solid #dee2e6;">' +
              '<h5 class="modal-title" style="color:var(--app-theme-color);">' +
                '<i class="fas fa-layer-group"></i> Assign Class / Category' +
              '</h5>' +
              '<button type="button" class="close" data-dismiss="modal" aria-label="Close">' +
                '<span aria-hidden="true" style="font-size:1.5rem;">&times;</span>' +
              '</button>' +
            '</div>' +
            '<div class="modal-body">' +
              '<p style="font-size:14px;color:#555;">' +
                'Assigning to <strong>' + rows.length + '</strong> selected student(s).' +
              '</p>' +
              '<div class="form-group">' +
                '<label style="font-weight:600;">Select Class</label>' +
                '<select id="bulk_category_select" class="form-control">' + optionsHtml + '</select>' +
              '</div>' +
            '</div>' +
            '<div class="modal-footer" style="justify-content:flex-end;">' +
              '<button class="btn btn-secondary btn-sm" data-dismiss="modal">Cancel</button>' +
              '<button id="bulk_category_confirm_btn" class="btn btn-primary btn-sm ml-2">' +
                '<i class="fas fa-check"></i> Assign' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    $('body').append(modalHtml);

    $('#bulk_category_confirm_btn').off().on('click', function () {
      var newClassId = parseInt($('#bulk_category_select').val(), 10);
      if (!newClassId || newClassId === 0) {
        showToast('Please select a class.', 'warning');
        return;
      }
      $('#bulk_category_modal').modal('hide');
      confirmCategoryAssign(rows, newClassId);
    });

    $('#bulk_category_modal').on('hidden.bs.modal', removeBulkCategoryModal);
    $('#bulk_category_modal').modal('show');
  }

  function removeBulkCategoryModal() {
    var el = document.getElementById('bulk_category_modal');
    if (el) el.parentNode.removeChild(el);
  }

  function confirmCategoryAssign(rows, newClassId) {
    var classList = (typeof getStorageData === 'function')
      ? (getStorageData(SESSION_OBJECT.CLASS_LIST) || [])
      : [];
    var className = '—';
    classList.forEach(function (cls) {
      if (cls[0] == newClassId) className = cls[1];
    });

    showConfirmDialog(
      'Assign ' + rows.length + ' student(s) to "' + className + '"?',
      'This will update the class for all selected students.',
      'Assign', 'primary',
      function () { executeCategoryAssign(rows, newClassId); }
    );
  }

  function executeCategoryAssign(rows, newClassId) {
    showLoader('Updating…', 'Please wait');

    var pending = rows.length;
    var failed  = 0;

    function onDone() {
      pending--;
      if (pending > 0) return;
      hideLoader();

      // Patch in-memory storage
      var studentList = getStorageData(SESSION_OBJECT.STUDENT_SUMMARY_DATA) || [];
      var updatedIds  = rows.map(function (r) { return r[SI.STUDENT_ID]; });
      studentList.forEach(function (s) {
        if (updatedIds.indexOf(s[SI.STUDENT_ID]) !== -1) s[SI.CLASS_ID] = newClassId;
      });
      setStorageData(studentList, SESSION_OBJECT.STUDENT_SUMMARY_DATA);

      var s = getScript();
      if (s && typeof s.resetMultiSelection === 'function') s.resetMultiSelection();
      if (typeof doFilterStudentList === 'function') doFilterStudentList();
      else if (s && typeof s.parseListFromStorage === 'function') s.parseListFromStorage();

      var msg = (rows.length - failed) + ' student(s) updated.';
      if (failed > 0) msg += ' ' + failed + ' failed.';
      showToast(msg, failed ? 'warning' : 'success');
    }

    rows.forEach(function (row) {
      var studentId = row[SI.STUDENT_ID];
      // Build an update array that preserves all existing fields, only changing CLASS_ID
      var dataArr = row.slice(); // clone
      dataArr[SI.CLASS_ID] = newClassId;

      var query = 'UPDATE student SET ' +
        'student_id=?, class_id=?, name=?, roll_number=?, mobile=?, email=?, ' +
        'parent_mobile=?, telegram=?, parent_email=?, institution_id=? ' +
        'WHERE student_id=' + studentId;

      update(query, dataArr, UPDATE_DATA, function () { onDone(); });
    });
  }

  // ── Select All ─────────────────────────────────────────────────────────────

  // Delegates to the existing StudentScript.onClickSelectAll() if available,
  // otherwise replicates the logic locally.
  function selectAll() {
    var s = getScript();
    if (s && typeof s.onClickSelectAll === 'function') {
      s.onClickSelectAll();
    } else {
      // Fallback: highlight every card and rebuild mMultiSelectedList.
      $('#list_id ul').css('backgroundColor', window.MULTI_SELECT_LIST_ITEM_COLOR || '#FFE0B2');
      if (s && typeof s.selectAllFromSearch === 'function') s.selectAllFromSearch();
    }
    updateBulkCountBadge();
  }

  // ── UI — Toast ─────────────────────────────────────────────────────────────

  function showToast(msg, type) {
    var existing = document.getElementById('bulk_toast');
    if (existing) existing.parentNode.removeChild(existing);

    var colors = { success: '#28a745', warning: '#f0ad4e', danger: '#dc3545', info: '#17a2b8' };
    var bg = colors[type] || '#333';

    var toast = document.createElement('div');
    toast.id = 'bulk_toast';
    toast.innerHTML = msg;
    Object.assign(toast.style, {
      position:     'fixed',
      bottom:       '72px',
      left:         '50%',
      transform:    'translateX(-50%)',
      background:   bg,
      color:        '#fff',
      padding:      '10px 20px',
      borderRadius: '24px',
      fontSize:     '14px',
      fontWeight:   '600',
      zIndex:       '9999',
      boxShadow:    '0 4px 12px rgba(0,0,0,0.25)',
      maxWidth:     '85vw',
      textAlign:    'center',
      transition:   'opacity 0.4s',
      pointerEvents:'none'
    });
    document.body.appendChild(toast);
    setTimeout(function () { toast.style.opacity = '0'; }, 2200);
    setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 2700);
  }

  // ── UI — Confirm Dialog ────────────────────────────────────────────────────

  function showConfirmDialog(title, body, confirmLabel, variant, onConfirm) {
    var old = document.getElementById('bulk_confirm_modal');
    if (old) old.parentNode.removeChild(old);

    var btnClass = 'btn-' + (variant || 'primary');
    var html =
      '<div class="modal fade" id="bulk_confirm_modal" tabindex="-1" role="dialog">' +
        '<div class="modal-dialog modal-dialog-centered modal-sm" role="document">' +
          '<div class="modal-content">' +
            '<div class="modal-header py-2" style="border-bottom:1px solid #dee2e6;">' +
              '<h6 class="modal-title font-weight-bold">' + esc(title) + '</h6>' +
              '<button type="button" class="close" data-dismiss="modal"><span>&times;</span></button>' +
            '</div>' +
            (body ? '<div class="modal-body py-2" style="font-size:13px;color:#666;">' + esc(body) + '</div>' : '') +
            '<div class="modal-footer py-2" style="justify-content:flex-end;">' +
              '<button class="btn btn-secondary btn-sm" data-dismiss="modal">Cancel</button>' +
              '<button id="bulk_confirm_ok" class="btn ' + btnClass + ' btn-sm ml-2">' +
                confirmLabel +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    $('body').append(html);

    $('#bulk_confirm_ok').one('click', function () {
      $('#bulk_confirm_modal').modal('hide');
      if (typeof onConfirm === 'function') onConfirm();
    });

    $('#bulk_confirm_modal').on('hidden.bs.modal', function () {
      var el = document.getElementById('bulk_confirm_modal');
      if (el) el.parentNode.removeChild(el);
    });

    $('#bulk_confirm_modal').modal('show');
  }

  // ── UI — Bulk Action Bar ───────────────────────────────────────────────────
  // A fixed bottom bar that appears when any items are selected.
  // Replaces / supplements the existing floating modal-sheet approach.

  var BAR_ID = 'bulk_action_bar';

  function renderBulkBar() {
    if (document.getElementById(BAR_ID)) return; // already rendered

    var bar = document.createElement('div');
    bar.id  = BAR_ID;
    bar.innerHTML =
      '<div id="bulk_bar_inner">' +
        '<span id="bulk_bar_count" style="font-weight:700;font-size:14px;min-width:60px;"></span>' +
        '<div id="bulk_bar_actions">' +
          '<button id="bulk_btn_select_all" class="bulk-bar-btn" title="Select All">' +
            '<i class="fas fa-check-double"></i><span class="bulk-btn-lbl">All</span>' +
          '</button>' +
          '<button id="bulk_btn_export" class="bulk-bar-btn" title="Export CSV">' +
            '<i class="fas fa-file-csv"></i><span class="bulk-btn-lbl">Export</span>' +
          '</button>' +
          '<button id="bulk_btn_category" class="bulk-bar-btn" title="Assign Class">' +
            '<i class="fas fa-layer-group"></i><span class="bulk-btn-lbl">Class</span>' +
          '</button>' +
          '<button id="bulk_btn_delete" class="bulk-bar-btn bulk-bar-btn--danger" title="Delete Selected">' +
            '<i class="fas fa-trash-alt"></i><span class="bulk-btn-lbl">Delete</span>' +
          '</button>' +
          '<button id="bulk_btn_cancel" class="bulk-bar-btn bulk-bar-btn--muted" title="Cancel">' +
            '<i class="fas fa-times"></i><span class="bulk-btn-lbl">Cancel</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(bar);

    document.getElementById('bulk_btn_select_all').addEventListener('click', selectAll);
    document.getElementById('bulk_btn_export').addEventListener('click', bulkExport);
    document.getElementById('bulk_btn_category').addEventListener('click', bulkAssignCategory);
    document.getElementById('bulk_btn_delete').addEventListener('click', bulkDelete);
    document.getElementById('bulk_btn_cancel').addEventListener('click', cancelBulk);
  }

  function showBulkBar(count) {
    renderBulkBar();
    var bar = document.getElementById(BAR_ID);
    if (bar) {
      bar.classList.add('bulk-bar--visible');
      updateBulkCountBadge(count);
    }
  }

  function hideBulkBar() {
    var bar = document.getElementById(BAR_ID);
    if (bar) bar.classList.remove('bulk-bar--visible');
  }

  function updateBulkCountBadge(count) {
    var el = document.getElementById('bulk_bar_count');
    if (!el) return;
    var n = (count != null) ? count : getSelected().length;
    el.textContent = n + ' selected';
  }

  function cancelBulk() {
    var s = getScript();
    if (s && typeof s.resetMultiSelection === 'function') s.resetMultiSelection();
    hideBulkBar();
  }

  function closeBulkMenu() {
    // Close the existing StudentScript floating modal if it's open.
    if (typeof $ !== 'undefined') {
      var $m = $('#modal_multiselect');
      if ($m.length && $m.hasClass('show')) $m.modal('hide');
    }
  }

  // ── Hook into StudentScript multi-select lifecycle ──────────────────────────
  // We monkey-patch the key state-change functions after the page loads so we
  // can show/hide the bulk bar without touching Student.script.js directly.

  function patchStudentScript() {
    var s = getScript();
    if (!s) return;

    // Patch: setMultiSelectStatus
    var origSetStatus = s.setMultiSelectStatus;
    if (origSetStatus && !origSetStatus.__bulkPatched) {
      s.setMultiSelectStatus = function (isActive) {
        origSetStatus.call(s, isActive);
        if (!isActive) hideBulkBar();
      };
      s.setMultiSelectStatus.__bulkPatched = true;
    }

    // Patch: setMultiSelectData  (called each time an item is added to selection)
    var origSetData = s.setMultiSelectData;
    if (origSetData && !origSetData.__bulkPatched) {
      s.setMultiSelectData = function (index) {
        origSetData.call(s, index);
        showBulkBar();
        updateBulkCountBadge();
      };
      s.setMultiSelectData.__bulkPatched = true;
    }

    // Patch: removeItemFromMultiSelectData
    var origRemove = s.removeItemFromMultiSelectData;
    if (origRemove && !origRemove.__bulkPatched) {
      s.removeItemFromMultiSelectData = function (index) {
        origRemove.call(s, index);
        var n = getSelected().length;
        if (n === 0) hideBulkBar();
        else updateBulkCountBadge(n);
      };
      s.removeItemFromMultiSelectData.__bulkPatched = true;
    }

    // Patch: resetMultiSelection  (called on cancel / after delete)
    var origReset = s.resetMultiSelection;
    if (origReset && !origReset.__bulkPatched) {
      s.resetMultiSelection = function () {
        origReset.call(s);
        hideBulkBar();
      };
      s.resetMultiSelection.__bulkPatched = true;
    }

    // Patch: onClickSelectAll  — show bar after all are selected
    var origSelectAll = s.onClickSelectAll;
    if (origSelectAll && !origSelectAll.__bulkPatched) {
      s.onClickSelectAll = function () {
        origSelectAll.call(s);
        showBulkBar();
        updateBulkCountBadge();
      };
      s.onClickSelectAll.__bulkPatched = true;
    }
  }

  // ── Also wire the existing multiselect modal options ────────────────────────
  // The original modal now delegates to BulkOps actions.

  function wireMultiSelectModal() {
    // multi_delete is already wired to onClickMultiRowDelete in StudentScript.
    // We add the two new options (export, category) to the modal as well.
    // This runs after the modal is injected into the DOM.

    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.id === 'modal_multiselect' || (node.querySelector && node.querySelector('#modal_multiselect'))) {
            injectModalOptions();
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // In case the modal is already in the DOM:
    if (document.getElementById('modal_multiselect')) injectModalOptions();
  }

  function injectModalOptions() {
    var ul = document.querySelector('#modal_multiselect .modal-body ul');
    if (!ul || ul.dataset.bulkWired) return;
    ul.dataset.bulkWired = '1';

    // Export option
    if (!document.getElementById('multi_bulk_export')) {
      var liExport = document.createElement('li');
      liExport.className = 'nav-item';
      liExport.id = 'multi_bulk_export';
      liExport.innerHTML = '<a class="nav-link" style="cursor:pointer;"><i class="fas fa-file-csv text-info"></i> Export Selected (CSV)</a>';
      liExport.addEventListener('click', function () { bulkExport(); });
      ul.appendChild(liExport);
    }

    // Category assignment option
    if (!document.getElementById('multi_bulk_category')) {
      var liCat = document.createElement('li');
      liCat.className = 'nav-item';
      liCat.id = 'multi_bulk_category';
      liCat.innerHTML = '<a class="nav-link" style="cursor:pointer;"><i class="fas fa-layer-group text-success"></i> Assign Class / Category</a>';
      liCat.addEventListener('click', function () { bulkAssignCategory(); });
      ul.appendChild(liCat);
    }
  }

  // ── CSS injection ──────────────────────────────────────────────────────────

  function injectStyles() {
    if (document.getElementById('bulk-ops-styles')) return;
    var style = document.createElement('style');
    style.id = 'bulk-ops-styles';
    style.textContent = [

      /* ── Bulk action bar ── */
      '#' + BAR_ID + '{',
        'position:fixed;bottom:0;left:0;right:0;',
        'background:#fff;',
        'border-top:2px solid var(--app-theme-color,#1976d2);',
        'box-shadow:0 -3px 16px rgba(0,0,0,0.15);',
        'z-index:1050;',
        'transform:translateY(100%);',
        'transition:transform 0.28s cubic-bezier(.4,0,.2,1);',
        'padding:0;',
        'padding-bottom:env(safe-area-inset-bottom,0);',
      '}',

      '#' + BAR_ID + '.bulk-bar--visible{transform:translateY(0);}',

      '#bulk_bar_inner{',
        'display:flex;align-items:center;justify-content:space-between;',
        'padding:10px 14px;',
        'gap:6px;',
      '}',

      '#bulk_bar_count{',
        'color:var(--app-theme-color,#1976d2);',
        'white-space:nowrap;',
        'flex-shrink:0;',
      '}',

      '#bulk_bar_actions{',
        'display:flex;gap:4px;flex-wrap:nowrap;overflow-x:auto;',
        '-webkit-overflow-scrolling:touch;',
        'scrollbar-width:none;',
        'flex-shrink:1;',
      '}',

      '#bulk_bar_actions::-webkit-scrollbar{display:none;}',

      '.bulk-bar-btn{',
        'display:inline-flex;flex-direction:column;align-items:center;justify-content:center;',
        'border:none;background:transparent;',
        'color:var(--app-theme-color,#1976d2);',
        'font-size:11px;',
        'padding:6px 10px;',
        'border-radius:8px;',
        'cursor:pointer;',
        'white-space:nowrap;',
        'min-width:50px;',
        'transition:background 0.15s;',
        '-webkit-tap-highlight-color:transparent;',
      '}',

      '.bulk-bar-btn i{font-size:18px;margin-bottom:2px;}',

      '.bulk-bar-btn:hover,.bulk-bar-btn:active{background:rgba(25,118,210,0.08);}',

      '.bulk-bar-btn--danger{color:#dc3545;}',
      '.bulk-bar-btn--danger:hover,.bulk-bar-btn--danger:active{background:rgba(220,53,69,0.08);}',

      '.bulk-bar-btn--muted{color:#888;}',
      '.bulk-bar-btn--muted:hover{background:rgba(0,0,0,0.05);}',

      /* Lift the list so it's not covered by the bar when visible */
      '.bulk-bar--visible ~ * #list_id,',
      'body.bulk-active #list_id{padding-bottom:90px;}',

      /* Checkboxes on cards when multi-select is active */
      '.student-card.bulk-selected{',
        'border-left:4px solid var(--app-theme-color,#1976d2) !important;',
        'background:#e8f0fe !important;',
      '}',

      /* Responsive: tighter on very small screens */
      '@media(max-width:360px){',
        '.bulk-bar-btn{min-width:42px;padding:6px 6px;font-size:10px;}',
        '.bulk-bar-btn i{font-size:16px;}',
        '.bulk-btn-lbl{display:none;}',
      '}',

    ].join('');
    document.head.appendChild(style);
  }

  // ── Init ───────────────────────────────────────────────────────────────────

  function init() {
    injectStyles();
    renderBulkBar();
    patchStudentScript();
    wireMultiSelectModal();
  }

  // Run after DOM + all scripts are ready.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  } else {
    setTimeout(init, 0);
  }

  // Re-patch after a turbo / SPA navigation (StudentScript may re-instantiate)
  document.addEventListener('pageLoaded', function () { setTimeout(patchStudentScript, 0); });

  // ── Public API ─────────────────────────────────────────────────────────────

  window.BulkOps = {
    bulkDelete:         bulkDelete,
    bulkExport:         bulkExport,
    bulkAssignCategory: bulkAssignCategory,
    selectAll:          selectAll,
    cancelBulk:         cancelBulk,
    showBulkBar:        showBulkBar,
    hideBulkBar:        hideBulkBar,
    showToast:          showToast
  };

})();
