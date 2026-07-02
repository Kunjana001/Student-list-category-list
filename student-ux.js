/* ============================================================================
   student-ux.js — Student Management UX polish (additive, non-breaking)
   - Custom delete confirmation modal: "Student List / Do you want to delete
     this student record?" with [Delete] [Cancel] buttons
   - Single-student inline delete (trash icon on card) with immediate UI update
   - Empty state: "No Students Found" + "Add Student" CTA
   - Renames the Add/Edit modal Close button to "Cancel"
   ============================================================================ */
(function () {
  if (!/student\.html/i.test(location.pathname)) return;

  // ---------- Custom confirmation modal ----------
  function ensureConfirmModal() {
    if (document.getElementById('ux_confirm_modal')) return;
    var html = ''
      + '<div class="modal fade" id="ux_confirm_modal" tabindex="-1" role="dialog" aria-hidden="true">'
      +   '<div class="modal-dialog modal-dialog-centered" role="document">'
      +     '<div class="modal-content" style="border-radius:12px;border:none;">'
      +       '<div class="modal-header" style="border-bottom:1px solid #eee;">'
      +         '<h5 class="modal-title" id="ux_confirm_title" style="color:#222;font-weight:700;">Student List</h5>'
      +         '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
      +       '</div>'
      +       '<div class="modal-body" style="padding:20px 20px 8px;">'
      +         '<p id="ux_confirm_message" style="margin:0;color:#333;font-size:15px;">Do you want to delete this student record?</p>'
      +       '</div>'
      +       '<div class="modal-footer" style="border-top:none;padding:10px 16px 16px;">'
      +         '<button type="button" class="btn btn-secondary" id="ux_confirm_cancel" data-dismiss="modal" style="min-width:96px;">Cancel</button>'
      +         '<button type="button" class="btn btn-danger" id="ux_confirm_ok" style="min-width:96px;">Delete</button>'
      +       '</div>'
      +     '</div>'
      +   '</div>'
      + '</div>';
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    document.body.appendChild(wrap.firstChild);
  }

  function showDeleteConfirm(message, onConfirm) {
    ensureConfirmModal();
    document.getElementById('ux_confirm_message').textContent =
      message || 'Do you want to delete this student record?';
    var $modal = window.jQuery ? jQuery('#ux_confirm_modal') : null;
    var okBtn = document.getElementById('ux_confirm_ok');
    var newBtn = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newBtn, okBtn);
    newBtn.addEventListener('click', function () {
      if ($modal) $modal.modal('hide');
      try { onConfirm(); } catch (e) { console.error(e); }
    });
    if ($modal) $modal.modal('show');
  }

  // ---------- Intercept showConfirmationAlert for delete prompts ----------
  var _origConfirm = window.showConfirmationAlert;
  window.showConfirmationAlert = function (message, callback, title, labels) {
    var msg = String(message || '');
    if (/delete/i.test(msg) && /student|row/i.test(msg)) {
      showDeleteConfirm(
        'Do you want to delete this student record?',
        function () { if (typeof callback === 'function') callback(BUTTON_CONFIRM); }
      );
      return;
    }
    return _origConfirm.apply(this, arguments);
  };

  // ---------- Inline single-record delete (trash icon on each card) ----------
  window.StudentUX = window.StudentUX || {};
  window.StudentUX.confirmDelete = function (index) {
    showDeleteConfirm(
      'Do you want to delete this student record?',
      function () {
        try {
          var script = StudentScript.getInstance();
          var list = script.getStorageData
            ? script.getStorageData('STUDENT_SUMMARY_DATA')
            : JSON.parse(sessionStorage.getItem('STUDENT_SUMMARY_DATA') || '[]');
          if (!list || !list[index]) return;
          var SI = StudentScript.SUMMARY_INDEX;
          var id = list[index][SI.STUDENT_ID];
          sessionStorage.setItem('STUDENT_ID', id);
          if (typeof script.onClickDelete === 'function') {
            // route through the script's normal delete pipeline (handles
            // backend + storage cleanup + parseListFromStorage re-render)
            script.onClickDelete();
          }
        } catch (e) { console.error('[StudentUX] delete failed', e); }
      }
    );
  };

  // ---------- Rename modal "Close" → "Cancel" ----------
  document.addEventListener('DOMContentLoaded', function () {
    var close = document.getElementById('add_edit_footer_close');
    if (close) close.textContent = 'Cancel';
  });

  // ---------- Empty-state customisation ----------
  function upgradeEmptyState() {
    var container = document.getElementById('list_id');
    if (!container) return;
    var empty = container.querySelector('.empty-state');
    if (!empty) return;
    var txt = empty.querySelector('.empty-state-text');
    if (!txt || /Fetching/i.test(txt.textContent)) return;
    if (empty.dataset.studentUx === '1') return;
    if (/No items? found|No students? found/i.test(txt.textContent)) {
      empty.dataset.studentUx = '1';
      empty.innerHTML =
        '<div class="empty-state-icon">🎓</div>' +
        '<p class="empty-state-text" style="font-weight:600;">No Students Found</p>' +
        '<p class="empty-state-hint">Get started by adding your first student.</p>' +
        '<button type="button" id="ux_empty_add" class="btn" ' +
          'style="margin-top:12px;background:var(--app-theme-color,#2B2640);color:#fff;font-weight:600;padding:8px 22px;border-radius:6px;">' +
          '<i class="fa fa-plus"></i> Add Student</button>';
      var btn = document.getElementById('ux_empty_add');
      if (btn) btn.addEventListener('click', function () {
        var add = document.querySelector('#btn_add a');
        if (add) add.click();
      });
    }
  }

  var obs = new MutationObserver(upgradeEmptyState);
  document.addEventListener('DOMContentLoaded', function () {
    var c = document.getElementById('list_id');
    if (c) obs.observe(c, { childList: true, subtree: true });
    setTimeout(upgradeEmptyState, 1500);
    setTimeout(upgradeEmptyState, 3000);
  });
})();
