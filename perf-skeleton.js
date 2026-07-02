/* ============================================================================
   perf-skeleton.js — Instant skeleton placeholders + search debounce
   ----------------------------------------------------------------------------
   - Injects skeleton cards into #list_id immediately on DOMContentLoaded so
     the user never sees a blank screen.
   - Removes skeletons as soon as the real list has rendered (MutationObserver)
     or on 'perf-cache-hit'.
   - Debounces #search keyup events (250ms) using event delegation.
   ========================================================================== */
(function () {
  var isStudent  = /student\.html/i.test(location.pathname);
  var isCategory = /category\.html/i.test(location.pathname);
  if (!isStudent && !isCategory) return;

  var SKELETON_COUNT = 8;

  function buildSkeletons() {
    var wrap = document.createElement('div');
    wrap.id = 'perf_skeletons';
    wrap.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < SKELETON_COUNT; i++) {
      html += '<div class="perf-skel-card">'
           +   '<div class="perf-skel-avatar"></div>'
           +   '<div class="perf-skel-lines">'
           +     '<div class="perf-skel-line perf-skel-line-lg"></div>'
           +     '<div class="perf-skel-line perf-skel-line-md"></div>'
           +   '</div>'
           + '</div>';
    }
    wrap.innerHTML = html;
    return wrap;
  }

  function mountSkeletons() {
    var list = document.getElementById('list_id');
    if (!list) return false;
    if (document.getElementById('perf_skeletons')) return true;
    if (list.children && list.children.length > 0) return false; // real content already there
    list.appendChild(buildSkeletons());
    return true;
  }

  function removeSkeletons() {
    var s = document.getElementById('perf_skeletons');
    if (s && s.parentNode) s.parentNode.removeChild(s);
  }

  // Try as early as possible
  function tryEarlyMount() {
    if (mountSkeletons()) return;
    // #list_id may not exist yet — observe body
    var bodyObs = new MutationObserver(function () {
      if (mountSkeletons()) bodyObs.disconnect();
    });
    bodyObs.observe(document.documentElement, { childList: true, subtree: true });
    // safety stop
    setTimeout(function () { bodyObs.disconnect(); }, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryEarlyMount);
  } else {
    tryEarlyMount();
  }

  // Remove skeletons when the real list renders.
  function watchForRealContent() {
    var list = document.getElementById('list_id');
    if (!list) { setTimeout(watchForRealContent, 50); return; }
    var obs = new MutationObserver(function () {
      // If list has children other than our skeleton wrapper, remove skeletons.
      var kids = list.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].id !== 'perf_skeletons') {
          removeSkeletons();
          obs.disconnect();
          return;
        }
      }
    });
    obs.observe(list, { childList: true });
    // safety: drop skeletons after 8s no matter what
    setTimeout(function () { removeSkeletons(); obs.disconnect(); }, 8000);
  }
  watchForRealContent();

  window.addEventListener('perf-cache-hit', function () {
    // cached render is about to happen — skeletons will be removed by observer
  });

  // -------------------- Suppress full-screen loader during initial load --------------------
  // onListDocumentReady() (Student.script.js / Category.script.js) calls
  // showLoader("Please wait…","Fetching data…") on every page load, which paints
  // a full-screen spinner ON TOP of the skeleton above, hiding it from the user.
  // We suppress only the FIRST showLoader→hideLoader cycle (the initial list
  // fetch); every later call (save, delete, refresh) gets the real overlay back.
  function patchInitialLoader() {
    if (typeof window.showLoader !== 'function' || typeof window.hideLoader !== 'function') return false;
    if (window.__perfLoaderPatched) return true;
    window.__perfLoaderPatched = true;

    var origShowLoader = window.showLoader;
    var origHideLoader = window.hideLoader;
    var initialDone = false;

    window.showLoader = function (msg, secondMsg) {
      if (!initialDone) return; // skeleton already communicates this — don't cover it
      return origShowLoader.apply(this, arguments);
    };
    window.hideLoader = function () {
      initialDone = true;
      return origHideLoader.apply(this, arguments);
    };
    return true;
  }
  if (!patchInitialLoader()) {
    var loaderTries = 0;
    var loaderIv = setInterval(function () {
      loaderTries++;
      if (patchInitialLoader() || loaderTries > 60) clearInterval(loaderIv);
    }, 50);
  }

  // -------------------- Debounced search (event delegation) --------------------
  var debounceTimer = null;
  function debounceSearch(e) {
    var t = e.target;
    if (!t || t.id !== 'search') return;
    // Stop the native handler from running on every keystroke.
    // We let it run, but coalesce by replaying the last event after a pause.
    if (t.__perfDebouncing) return;
    e.stopImmediatePropagation();
    clearTimeout(debounceTimer);
    var val = t.value;
    debounceTimer = setTimeout(function () {
      t.__perfDebouncing = true;
      var ev = new Event('keyup', { bubbles: true });
      t.dispatchEvent(ev);
      t.__perfDebouncing = false;
    }, 250);
  }
  // Capture phase so we run before existing listeners.
  document.addEventListener('keyup', debounceSearch, true);
})();
