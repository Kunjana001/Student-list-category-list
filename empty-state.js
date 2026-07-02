/* ============================================================================
   empty-state.js — "no data" / "no search results" / "loading" messaging
   Fixed: never shows "No items found" while the loader overlay is visible.
   ============================================================================ */

(function () {

  function isLoaderVisible() {
    var el = document.getElementById('__loader__');
    if (el && el.style.display === 'flex') return true;
    // perf-skeleton.js shows an in-list skeleton instead of the full-screen
    // loader during initial load — treat that as "still loading" too.
    if (document.getElementById('perf_skeletons')) return true;
    return false;
  }

  function watch(containerId, opts) {
    opts = opts || {};
    var label = opts.label || 'items';
    var icon  = opts.icon  || '📋';

    var container = document.getElementById(containerId);
    if (!container) return;

    var msgEl       = null;
    var currentState = null; // null | "loading" | "empty" | "no-results" | "has-rows" | "error"
    var observer;
    var hadConnectionError = false;

    window.addEventListener('backend-connection-error', function () {
      hadConnectionError = true;
      currentState = null;
      update();
    });

    function withObserverPaused(fn) {
      observer.disconnect();
      fn();
      observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    }

    function ensureMsgEl() {
      if (msgEl) return msgEl;
      msgEl = document.createElement('div');
      msgEl.className = 'empty-state';
      container.appendChild(msgEl);
      return msgEl;
    }

    function removeMsgEl() {
      if (msgEl && msgEl.parentNode) msgEl.parentNode.removeChild(msgEl);
      msgEl = null;
    }

    function update() {
      // ── KEY FIX: while the loader is visible, data is still in flight.
      // Show a subtle "loading" skeleton instead of "no data".
      if (isLoaderVisible()) {
        var nextSt = 'loading';
        if (nextSt === currentState) return;
        currentState = nextSt;
        withObserverPaused(function () {
          var el = ensureMsgEl();
          el.innerHTML =
            '<div class="empty-state-icon" style="animation:pulse 1.2s ease-in-out infinite;opacity:.5">' + icon + '</div>' +
            '<p class="empty-state-text" style="color:#bbb;">Fetching ' + label + '…</p>';
        });
        return;
      }

      var rows    = container.getElementsByTagName('ul');
      var total   = rows.length;
      var visible = 0;
      for (var i = 0; i < total; i++) {
        if (rows[i].style.display !== 'none') visible++;
      }

      var nextState = (total === 0)
        ? (hadConnectionError ? 'error' : 'empty')
        : (visible === 0 ? 'no-results' : 'has-rows');

      if (nextState === 'has-rows' || nextState === 'no-results') hadConnectionError = false;
      if (nextState === currentState) return;
      currentState = nextState;

      withObserverPaused(function () {
        if (nextState === 'error') {
          var elErr = ensureMsgEl();
          elErr.innerHTML =
            '<div class="empty-state-icon">⚠️</div>' +
            '<p class="empty-state-text">Couldn\'t load ' + label + '.</p>' +
            '<p class="empty-state-hint">Check your connection and try again.</p>' +
            '<button type="button" class="empty-state-retry">Retry</button>';
          var retryBtn = elErr.querySelector('.empty-state-retry');
          if (retryBtn) retryBtn.addEventListener('click', function () {
            hadConnectionError = false; window.location.reload();
          });
        } else if (nextState === 'empty') {
          var el = ensureMsgEl();
          el.innerHTML =
            '<div class="empty-state-icon">' + icon + '</div>' +
            '<p class="empty-state-text">No ' + label + ' found.</p>' +
            '<p class="empty-state-hint">Tap the <strong>+</strong> button above to add the first entry.</p>';
        } else if (nextState === 'no-results') {
          var el2 = ensureMsgEl();
          el2.innerHTML =
            '<div class="empty-state-icon">🔍</div>' +
            '<p class="empty-state-text">No ' + label + ' match your search.</p>' +
            '<p class="empty-state-hint">Try a different search term or clear the filter.</p>';
        } else {
          removeMsgEl();
        }
      });
    }

    observer = new MutationObserver(update);
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });

    // Initial check deferred slightly so the auth redirect can fire first
    update();
    // Re-check after data likely arrived (covers async fetch timing)
    setTimeout(update, 800);
    setTimeout(update, 2000);
  }

  window.EmptyStateManager = { watch: watch };

})();
