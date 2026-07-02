/* ============================================================================
   app-polish.js — app-wide UX polish layer
   ----------------------------------------------------------------------------
   Purely additive: wires into existing hooks (showLoader/hideLoader,
   showOperationMessage, #btn_add, #btn_refresh, #list_id) instead of
   rewriting Student.script.js / Category.script.js. Safe to drop onto any
   page; every feature checks for the elements/ids it needs before acting.

   Provides:
   - Colored/iconed toast notifications (patches showOperationMessage)
   - Anti-flicker page reveal (no FOUC / blank screen)
   - Floating Add button (mobile) proxying #btn_add
   - Pull-to-refresh proxying #btn_refresh
   - Scroll position restore per page (sessionStorage)
   - Unsaved-changes warning on edit forms (dirty tracking + beforeunload)
   - Sticky header/search shadow-on-scroll
   ========================================================================== */
(function () {

  /* ───────────────────────── Anti-flicker page reveal ───────────────────────
     html.app-prep keeps body invisible (CSS, already painted with the right
     background/skeletons in place) until we explicitly mark it ready, which
     avoids the half-built-DOM flash on slower devices/connections. */
  document.documentElement.classList.add("app-prep");
  function revealApp() {
    document.documentElement.classList.remove("app-prep");
    document.documentElement.classList.add("app-ready");
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    requestAnimationFrame(revealApp);
  } else {
    document.addEventListener("DOMContentLoaded", function () { requestAnimationFrame(revealApp); });
  }
  // Absolute safety net — never leave the page invisible.
  setTimeout(revealApp, 2500);

  /* ───────────────────────────── Toast notifications ─────────────────────────
     Patches the existing showOperationMessage shim to add a color/icon
     based on type, instead of introducing a second toast system. */
  function patchToasts() {
    if (typeof window.showOperationMessage !== "function" || window.__apToastPatched) return false;
    window.__apToastPatched = true;
    var original = window.showOperationMessage;

    var ICONS = {
      success: '<i class="fas fa-check-circle toast-ico"></i>',
      danger:  '<i class="fas fa-exclamation-circle toast-ico"></i>',
      warning: '<i class="fas fa-exclamation-triangle toast-ico"></i>',
      info:    '<i class="fas fa-info-circle toast-ico"></i>'
    };

    function classify(type) {
      var t = String(type || "").toLowerCase();
      if (t.indexOf("success") > -1) return "success";
      if (t.indexOf("error") > -1 || t.indexOf("danger") > -1 || t.indexOf("fail") > -1) return "danger";
      if (t.indexOf("warn") > -1) return "warning";
      return "info";
    }

    window.showOperationMessage = function (message, type, callback) {
      var el = document.getElementById("__toast__");
      if (el) {
        var kind = classify(type);
        el.classList.remove("toast-success", "toast-danger", "toast-warning", "toast-info");
        el.classList.add("toast-" + kind);
        el.innerHTML = (ICONS[kind] || "") + '<span>' + message + '</span>';
        el.style.display = "block";
        void el.offsetWidth;
        el.classList.add("show");
        clearTimeout(window.__toastTimer__);
        window.__toastTimer__ = setTimeout(function () {
          el.classList.remove("show");
          setTimeout(function () { el.style.display = "none"; }, 280);
        }, 2600);
        if (typeof callback === "function") callback();
        return;
      }
      return original.apply(this, arguments);
    };
    return true;
  }
  if (!patchToasts()) {
    var toastTries = 0;
    var toastIv = setInterval(function () {
      toastTries++;
      if (patchToasts() || toastTries > 60) clearInterval(toastIv);
    }, 50);
  }

  /* ───────────────────────────── Loading states ──────────────────────────────
     Gives the button the user just pressed (Save, Delete, Refresh, etc.) a
     visible busy state for the duration of the existing showLoader/hideLoader
     cycle, instead of leaving it looking inert while work happens. */
  (function () {
    var lastBtn = null;
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("button, a.btn, .form-control#save_data, [id^='btn_']") : null;
      if (btn) lastBtn = btn;
    }, true);

    function patchLoaderForButtons() {
      if (typeof window.showLoader !== "function" || typeof window.hideLoader !== "function" || window.__apLoaderBtnPatched) return false;
      window.__apLoaderBtnPatched = true;
      var origShow = window.showLoader;
      var origHide = window.hideLoader;
      var busyBtn = null;

      window.showLoader = function () {
        if (lastBtn && document.body.contains(lastBtn)) {
          busyBtn = lastBtn;
          busyBtn.classList.add("ap-btn-busy");
          busyBtn.setAttribute("aria-busy", "true");
        }
        return origShow.apply(this, arguments);
      };
      window.hideLoader = function () {
        if (busyBtn) {
          busyBtn.classList.remove("ap-btn-busy");
          busyBtn.removeAttribute("aria-busy");
          busyBtn = null;
        }
        return origHide.apply(this, arguments);
      };
      return true;
    }
    if (!patchLoaderForButtons()) {
      var liv = setInterval(function () { if (patchLoaderForButtons()) clearInterval(liv); }, 50);
      setTimeout(function () { clearInterval(liv); }, 8000);
    }
  })();

  /* ───────────────────────────── Accessibility pass ──────────────────────────
     The header icon buttons (back/add/refresh/multiselect/check/uncheck/
     filter) are icon-only with no text and no aria-label, so screen readers
     announce them as a bare "link" — label them once they exist in the DOM. */
  (function () {
    var LABELS = {
      btn_add: "Add new",
      btn_refresh: "Refresh list",
      btn_multiselect_option: "Multi-select options",
      btn_check_mark: "Select all",
      btn_un_check_mark: "Deselect all",
      filter_icon: "Filter list"
    };
    function applyLabels() {
      var any = false;
      Object.keys(LABELS).forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var target = el.tagName === "A" ? el : (el.querySelector("a") || el);
        if (!target.hasAttribute("aria-label")) target.setAttribute("aria-label", LABELS[id]);
        any = true;
      });
      var backLink = document.querySelector('a[onclick*="onBackKeyDown"]');
      if (backLink && !backLink.hasAttribute("aria-label")) backLink.setAttribute("aria-label", "Back");
      return any;
    }
    if (!applyLabels()) {
      var aIv = setInterval(function () { applyLabels(); }, 150);
      setTimeout(function () { clearInterval(aIv); }, 6000);
    }
  })();

  /* ─────────────────────── Sticky header shadow-on-scroll ───────────────────── */
  var lastScrollFlag = false;
  function onScrollShadow() {
    var scrolled = (window.scrollY || document.documentElement.scrollTop || 0) > 4;
    if (scrolled !== lastScrollFlag) {
      lastScrollFlag = scrolled;
      document.documentElement.classList.toggle("app-scrolled", scrolled);
    }
  }
  window.addEventListener("scroll", onScrollShadow, { passive: true });

  /* ───────────────────────────── List pages only ─────────────────────────────
     Floating Add button, pull-to-refresh, and scroll-position restore only
     make sense on the Student / Category list pages (#list_id present). */
  var isListPage = /\/(student|category)\.html$/i.test(location.pathname) || document.getElementById("list_id");

  if (isListPage) {

    /* ── Floating Add button (mobile) — proxies the existing #btn_add ── */
    function mountFab() {
      if (document.getElementById("ap_fab_add")) return true;
      var realAdd = document.getElementById("btn_add");
      if (!realAdd) return false;
      var fab = document.createElement("button");
      fab.id = "ap_fab_add";
      fab.type = "button";
      fab.className = "fab-add-btn";
      fab.setAttribute("aria-label", "Add new");
      fab.innerHTML = '<i class="fas fa-plus"></i>';
      fab.addEventListener("click", function () {
        var link = realAdd.querySelector("a") || realAdd;
        link.click();
      });
      document.body.appendChild(fab);

      // Hide the FAB while the user is scrolling down fast, show again on
      // scroll-up — avoids covering content while reading.
      var lastY = window.scrollY || 0;
      window.addEventListener("scroll", function () {
        var y = window.scrollY || 0;
        if (Math.abs(y - lastY) > 4) {
          fab.classList.toggle("fab-hide", y > lastY);
          lastY = y;
        }
      }, { passive: true });
      return true;
    }
    if (!mountFab()) {
      var fabIv = setInterval(function () { if (mountFab()) clearInterval(fabIv); }, 80);
      setTimeout(function () { clearInterval(fabIv); }, 8000);
    }

    /* ── Better empty states: make the "+" hint in the empty card clickable ── */
    document.addEventListener("click", function (e) {
      var hint = e.target.closest ? e.target.closest(".empty-state-hint") : null;
      if (!hint || hint.textContent.indexOf("Tap the") === -1) return;
      var addBtn = document.getElementById("btn_add") || document.getElementById("ap_fab_add");
      if (!addBtn) return;
      var link = addBtn.querySelector ? (addBtn.querySelector("a") || addBtn) : addBtn;
      link.click();
    });

    /* ── Pull-to-refresh — proxies the existing #btn_refresh ── */
    (function () {
      var THRESHOLD = 70;
      var startY = null, pulling = false, triggered = false;
      var indicator = null;

      function ensureIndicator() {
        if (indicator) return indicator;
        indicator = document.createElement("div");
        indicator.id = "ptr_indicator";
        indicator.innerHTML = '<div class="ptr-spinner"></div>';
        document.body.appendChild(indicator);
        return indicator;
      }

      function atTop() { return (window.scrollY || document.documentElement.scrollTop || 0) <= 0; }

      window.addEventListener("touchstart", function (e) {
        if (!atTop() || e.touches.length !== 1) { startY = null; return; }
        startY = e.touches[0].clientY;
        pulling = true;
        triggered = false;
      }, { passive: true });

      window.addEventListener("touchmove", function (e) {
        if (!pulling || startY == null) return;
        var dy = e.touches[0].clientY - startY;
        if (dy <= 0) return;
        var ind = ensureIndicator();
        var height = Math.min(dy * 0.6, 64);
        ind.style.height = height + "px";
        ind.classList.toggle("ptr-spin", height >= THRESHOLD);
        triggered = height >= THRESHOLD;
      }, { passive: true });

      window.addEventListener("touchend", function () {
        if (!pulling) return;
        pulling = false;
        var ind = indicator;
        if (triggered && ind) {
          ind.style.height = "44px";
          ind.classList.add("ptr-spin");
          var refreshBtn = document.getElementById("btn_refresh");
          if (refreshBtn) {
            var link = refreshBtn.querySelector("a") || refreshBtn;
            link.click();
          }
          setTimeout(function () {
            if (ind) ind.style.height = "0px";
          }, 900);
        } else if (ind) {
          ind.style.height = "0px";
        }
        startY = null;
        triggered = false;
      }, { passive: true });
    })();

    /* ── Scroll position restore ── */
    (function () {
      var KEY = "ap_scroll_" + location.pathname;
      var restored = false;
      var saveTimer = null;

      function save() {
        try { sessionStorage.setItem(KEY, String(window.scrollY || 0)); } catch (e) {}
      }
      window.addEventListener("scroll", function () {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(save, 150);
      }, { passive: true });
      window.addEventListener("pagehide", save);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") save();
      });

      function tryRestore() {
        if (restored) return;
        var list = document.getElementById("list_id");
        if (!list || list.children.length === 0) return;
        if (document.getElementById("perf_skeletons")) return; // wait for real content
        var saved = null;
        try { saved = sessionStorage.getItem(KEY); } catch (e) {}
        if (saved != null) {
          restored = true;
          // Defer a tick so layout has settled after the list painted.
          requestAnimationFrame(function () {
            window.scrollTo(0, parseInt(saved, 10) || 0);
          });
        } else {
          restored = true;
        }
      }
      var restoreIv = setInterval(function () {
        tryRestore();
        if (restored) clearInterval(restoreIv);
      }, 100);
      setTimeout(function () { clearInterval(restoreIv); }, 6000);
    })();
  }

  /* ───────────────────────── Unsaved-changes warning ─────────────────────────
     Applies to any page with a recognizable add/edit form: the
     ".popup_container" (Student/Category inline forms) or the standalone
     student-edit.html form (".detail-page-wrap"). Tracks real field changes
     (not just "Close" clicks) so the user is only interrupted when they'd
     actually lose something. */
  (function () {
    var formScope = document.querySelector(".popup_container") || document.querySelector(".detail-page-wrap");
    if (!formScope) return;

    var dirty = false;
    var armed = false;
    // Give the form a moment to finish programmatic population (edit mode
    // filling fields) before we start treating changes as "real" edits.
    setTimeout(function () { armed = true; }, 900);

    function markDirty() { if (armed) dirty = true; }
    formScope.addEventListener("input", markDirty, true);
    formScope.addEventListener("change", markDirty, true);

    function clearDirty() { dirty = false; }
    // A successful save clears dirty state; watch for the Save button click
    // as the simplest reliable signal (the actual save may be async, but
    // there's nothing left to "lose" once the user has asked to save).
    document.addEventListener("click", function (e) {
      if (e.target && e.target.id === "save_data") clearDirty();
    }, true);

    // If the form container becomes hidden (category's inline modal closes),
    // reset — the next time it opens it starts clean.
    var mo = new MutationObserver(function () {
      if (formScope.offsetParent === null) { dirty = false; armed = false; setTimeout(function () { armed = true; }, 900); }
    });
    mo.observe(formScope, { attributes: true, attributeFilter: ["style", "class"] });

    function ensureModal() {
      var overlay = document.getElementById("ap_unsaved_overlay");
      if (overlay) return overlay;
      overlay = document.createElement("div");
      overlay.id = "ap_unsaved_overlay";
      overlay.className = "ap-modal-overlay";
      overlay.hidden = true;
      overlay.innerHTML =
        '<div class="ap-modal" role="dialog" aria-modal="true">' +
          '<div class="unsaved-modal-icon"><i class="fas fa-triangle-exclamation"></i></div>' +
          '<h3>Discard changes?</h3>' +
          '<p>You have unsaved changes. If you leave now, they will be lost.</p>' +
          '<div class="ap-modal-actions">' +
            '<button type="button" class="ap-modal-btn-secondary" id="ap_unsaved_keep">Keep Editing</button>' +
            '<button type="button" class="ap-modal-btn-danger" id="ap_unsaved_discard">Discard</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.addEventListener("click", function (e) { if (e.target === overlay) overlay.hidden = true; });
      return overlay;
    }

    function confirmDiscard(onDiscard) {
      var overlay = ensureModal();
      overlay.hidden = false;
      var keepBtn = document.getElementById("ap_unsaved_keep");
      var discardBtn = document.getElementById("ap_unsaved_discard");
      function cleanup() {
        keepBtn.removeEventListener("click", onKeep);
        discardBtn.removeEventListener("click", onDiscardClick);
      }
      function onKeep() { overlay.hidden = true; cleanup(); }
      function onDiscardClick() { overlay.hidden = true; cleanup(); dirty = false; onDiscard(); }
      keepBtn.addEventListener("click", onKeep);
      discardBtn.addEventListener("click", onDiscardClick);
    }

    // Intercept the Close / Back controls in the capture phase so we get a
    // chance to confirm before the legacy handler navigates/closes the form.
    ["add_edit_footer_close", "btn_back"].forEach(function (id) {
      document.addEventListener("click", function (e) {
        var el = e.target.closest ? e.target.closest("#" + id) : null;
        if (!el || !dirty) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        confirmDiscard(function () {
          el.click(); // re-dispatch now that the user confirmed discarding
        });
      }, true);
    });

    // Catches browser-level navigation away (refresh, tab close, URL bar nav)
    // that our click interceptor above can't see.
    window.addEventListener("beforeunload", function (e) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
      return "";
    });
  })();

})();
