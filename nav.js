/* ============================================================================
   nav.js — Shared navigation + auth-guard + Change Password modal.

   Included on every protected page AFTER globals.shim.js.
   Responsibilities:
     1. Entry-point auth guard  → if not logged in, redirect to login.html
        (skip when <body data-auth="public"> is set, e.g. login.html).
     2. Hamburger sidebar toggle (id="menu_btn" + id="sidebar" + id="sidebar_overlay").
     3. Sidebar greeting + Sign Out button wiring.
     4. Marks the active <a class="nav-item"> based on the current pathname.
     5. Injects a Change Password modal once per page and exposes
        window.openChangePw() / window.closeChangePw().
   ========================================================================== */
(function () {

  // ---------- 1. Auth guard (runs ASAP) ----------
  function isPublicPage() {
    var b = document.body;
    return b && b.getAttribute('data-auth') === 'public';
  }
  if (!isPublicPage() && typeof window.requireLogin === 'function') {
    if (!window.requireLogin()) return; // redirect issued; stop wiring
  }

  // ---------- 2. DOM wiring ----------
  document.addEventListener('DOMContentLoaded', function () {

    // Hamburger toggle (works only if both elements exist on the page)
    var menuBtn = document.getElementById('menu_btn');
    var sidebar = document.getElementById('sidebar');
    var overlay = document.getElementById('sidebar_overlay');

    if (menuBtn && sidebar) {

      // ---- a11y setup (structure/markup untouched — attributes only) ----
      sidebar.setAttribute('role', 'navigation');
      sidebar.setAttribute('aria-label', 'Main menu');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-controls', 'sidebar');
      if (!menuBtn.hasAttribute('aria-label')) menuBtn.setAttribute('aria-label', 'Open menu');

      // Wrap existing icon in a 3-bar hamburger that morphs into an X.
      // Only does this once and only if the button still has its original
      // <i class="fa fa-bars"> markup (keeps this idempotent + safe).
      var existingIcon = menuBtn.querySelector('i.fa-bars');
      if (existingIcon) {
        var bars = document.createElement('span');
        bars.className = 'hamburger-icon';
        bars.innerHTML = '<span></span><span></span><span></span>';
        bars.setAttribute('aria-hidden', 'true');
        menuBtn.replaceChild(bars, existingIcon);
      }

      var lastFocusedEl = null;

      function getFocusableInSidebar() {
        return Array.prototype.slice.call(
          sidebar.querySelectorAll('a[href], button:not([hidden]), [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) { return el.offsetParent !== null; });
      }

      function openSidebar() {
        lastFocusedEl = document.activeElement;
        sidebar.classList.add('open');
        if (overlay) {
          overlay.classList.add('open');
          // next frame so the opacity transition actually fires
          requestAnimationFrame(function () { overlay.classList.add('show'); });
        }
        document.body.classList.add('sidebar-locked');
        menuBtn.setAttribute('aria-expanded', 'true');
        menuBtn.setAttribute('aria-label', 'Close menu');

        // Move focus into the menu for keyboard/screen-reader users
        var focusables = getFocusableInSidebar();
        if (focusables.length) focusables[0].focus();

        document.addEventListener('keydown', onSidebarKeydown, true);
      }

      function closeSidebar() {
        sidebar.classList.remove('open');
        if (overlay) {
          overlay.classList.remove('show');
          setTimeout(function () { overlay.classList.remove('open'); }, 280);
        }
        document.body.classList.remove('sidebar-locked');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.setAttribute('aria-label', 'Open menu');
        document.removeEventListener('keydown', onSidebarKeydown, true);

        // Return focus to the trigger so keyboard users don't lose their place
        if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
          lastFocusedEl.focus();
        } else {
          menuBtn.focus();
        }
      }

      function onSidebarKeydown(e) {
        if (e.key === 'Escape' || e.key === 'Esc') {
          e.preventDefault();
          closeSidebar();
          return;
        }
        // Simple focus trap while open (mobile overlay menu)
        if (e.key === 'Tab' && sidebar.classList.contains('open')) {
          var focusables = getFocusableInSidebar();
          if (!focusables.length) return;
          var first = focusables[0];
          var last  = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault(); first.focus();
          }
        }
      }

      menuBtn.addEventListener('click', function () {
        if (sidebar.classList.contains('open')) closeSidebar();
        else openSidebar();
      });

      if (overlay) {
        overlay.addEventListener('click', closeSidebar);
      }

      // Close sidebar when a nav link is tapped (mobile UX) — unchanged behavior,
      // just routed through closeSidebar() so focus/ARIA/scroll-lock stay in sync.
      sidebar.querySelectorAll('a.nav-item, button.nav-item').forEach(function (a) {
        a.addEventListener('click', function () {
          if (window.matchMedia('(max-width: 640px)').matches) closeSidebar();
        });
      });

      // If the viewport is resized past the mobile breakpoint while the menu
      // is open (e.g. tablet rotation), make sure we don't leave it in a
      // locked/expanded state behind a desktop layout.
      window.addEventListener('resize', function () {
        if (!window.matchMedia('(max-width: 640px)').matches && sidebar.classList.contains('open')) {
          closeSidebar();
        }
      });
    }

    // Greeting + sign-out
    var greetEl   = document.getElementById('side_greeting') || document.getElementById('greeting');
    var signoutEl = document.getElementById('side_signout_btn') || document.getElementById('signout_btn');
    if (typeof window.isLoggedIn === 'function' && window.isLoggedIn()) {
      if (greetEl)   { greetEl.textContent = 'Hi, ' + window.currentUserName(); greetEl.hidden = false; }
      if (signoutEl) { signoutEl.hidden = false;
                       signoutEl.addEventListener('click', function (e) { e.preventDefault(); window.signOut(); }); }
    }

    // Highlight active nav item by pathname
    if (sidebar) {
      var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      sidebar.querySelectorAll('a.nav-item').forEach(function (a) {
        var href = (a.getAttribute('href') || '').split('/').pop().toLowerCase();
        if (href && href === here) a.classList.add('active');
        else a.classList.remove('active');
      });
    }

    // Wire any element with data-action="change-password"
    document.querySelectorAll('[data-action="change-password"]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        window.openChangePw();
      });
    });

    // Inject the shared Change Password modal (only if not already present)
    if (!document.getElementById('modal-changepw')) injectChangePwModal();
  });

  // ---------- 3. Change Password modal ----------
  function injectChangePwModal() {
    var wrap = document.createElement('div');
    wrap.id = 'modal-changepw';
    wrap.setAttribute('style',
      'position:fixed;inset:0;z-index:3000;background:rgba(20,16,40,.55);' +
      'backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:20px;');
    wrap.innerHTML =
      '<div style="background:#fff;border-radius:16px;width:100%;max-width:360px;padding:26px 22px;' +
      'box-shadow:0 20px 60px rgba(43,38,64,.25);max-height:90vh;overflow-y:auto;">' +
        '<button type="button" data-cp-close ' +
          'style="float:right;background:none;border:none;cursor:pointer;font-size:20px;color:#bbb;">&times;</button>' +
        '<h3 style="font-size:16px;color:#2B2640;font-weight:700;margin-bottom:4px;">Change Password</h3>' +
        '<p style="font-size:12px;color:#bbb;margin-bottom:14px;">Update your account password.</p>' +
        field('Current Password','cp-current','password','Current password') +
        '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">' +
          '<label style="font-size:11.5px;font-weight:600;color:#666;">New Password</label>' +
          '<input type="password" id="cp-new" placeholder="At least 6 characters" ' +
            'style="width:100%;padding:10px 12px;border:1.5px solid #ddd;border-radius:10px;font-size:14px;outline:none;"/>' +
          '<div style="display:flex;gap:4px;margin-top:4px;">' +
            '<div id="cps1" style="flex:1;height:3px;border-radius:3px;background:#eee;"></div>' +
            '<div id="cps2" style="flex:1;height:3px;border-radius:3px;background:#eee;"></div>' +
            '<div id="cps3" style="flex:1;height:3px;border-radius:3px;background:#eee;"></div>' +
            '<div id="cps4" style="flex:1;height:3px;border-radius:3px;background:#eee;"></div>' +
          '</div>' +
        '</div>' +
        field('Confirm New Password','cp-confirm','password','Repeat new password') +
        '<button type="button" data-cp-submit ' +
          'style="width:100%;padding:12px;background:linear-gradient(135deg,#2B2640 0%,#6C63FF 100%);' +
          'color:#fff;border:none;border-radius:11px;font-size:14px;font-weight:700;cursor:pointer;margin-top:4px;">' +
          'Update Password</button>' +
        '<div id="cp-msg" style="font-size:12.5px;padding:8px 12px;border-radius:8px;margin-top:8px;display:none;"></div>' +
      '</div>';
    document.body.appendChild(wrap);

    wrap.querySelector('[data-cp-close]').addEventListener('click', window.closeChangePw);
    wrap.querySelector('[data-cp-submit]').addEventListener('click', doChangePw);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) window.closeChangePw(); });
    document.getElementById('cp-new').addEventListener('input', function () { cpStrength(this.value); });
  }

  function field(label, id, type, ph) {
    return '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">' +
      '<label style="font-size:11.5px;font-weight:600;color:#666;">' + label + '</label>' +
      '<input type="' + type + '" id="' + id + '" placeholder="' + ph + '" ' +
        'style="width:100%;padding:10px 12px;border:1.5px solid #ddd;border-radius:10px;font-size:14px;outline:none;"/>' +
      '</div>';
  }

  function cpStrength(pw) {
    var score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    var c = ['#e74c3c', '#e67e22', '#f1c40f', '#27ae60'];
    for (var i = 1; i <= 4; i++) {
      var s = document.getElementById('cps' + i);
      if (s) s.style.background = i <= score ? c[score - 1] : '#eee';
    }
  }

  window.openChangePw = function () {
    var m = document.getElementById('modal-changepw');
    if (m) m.style.display = 'flex';
  };
  window.closeChangePw = function () {
    var m = document.getElementById('modal-changepw');
    if (!m) return;
    m.style.display = 'none';
    ['cp-current', 'cp-new', 'cp-confirm'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.value = '';
    });
    var msg = document.getElementById('cp-msg');
    if (msg) { msg.textContent = ''; msg.style.display = 'none'; }
    cpStrength('');
  };

  function hexHash(text) {
    if (window.crypto && window.crypto.subtle) {
      try {
        var enc = new TextEncoder().encode(text);
        return window.crypto.subtle.digest('SHA-256', enc).then(function (buf) {
          return Array.from(new Uint8Array(buf))
            .map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        });
      } catch (e) {}
    }
    return Promise.resolve('');
  }

  function doChangePw() {
    var cur  = document.getElementById('cp-current').value;
    var npw  = document.getElementById('cp-new').value;
    var conf = document.getElementById('cp-confirm').value;
    var msg  = document.getElementById('cp-msg');
    function _m(t, type) {
      msg.textContent = t; msg.style.display = 'block';
      msg.style.background = type === 'error' ? '#fdecea' : '#e3f7e9';
      msg.style.color      = type === 'error' ? '#c0392b' : '#1d8a4a';
    }
    if (!cur)              { _m('Enter your current password.', 'error'); return; }
    if (!npw)              { _m('Enter a new password.', 'error'); return; }
    if (npw.length < 6)    { _m('Password must be at least 6 characters.', 'error'); return; }
    if (npw !== conf)      { _m('New passwords do not match.', 'error'); return; }

    var session  = window.SessionManager && window.SessionManager.get();
    var username = session ? session.username : localStorage.getItem('pwa_last_user');
    if (!username) { _m('No active session — please sign in again.', 'error'); return; }

    hexHash(cur).then(function (curHash) {
      var users = {};
      try { users = JSON.parse(localStorage.getItem('pwa_users') || '{}'); } catch (e) {}
      if (!users[username]) { _m('Account not found.', 'error'); return; }
      if (users[username].password !== curHash) { _m('Current password is incorrect.', 'error'); return; }
      return hexHash(npw).then(function (newHash) {
        users[username].password = newHash;
        localStorage.setItem('pwa_users', JSON.stringify(users));
        var backend = window.getActiveBackend && window.getActiveBackend();
        if (backend && typeof backend.changePassword === 'function') {
          backend.changePassword(username, newHash, function (r) { console.log('[CHANGE-PW]', r); });
        }
        _m('Password updated successfully!', 'success');
        setTimeout(window.closeChangePw, 1800);
      });
    });
  }
})();

/* ── Service worker registration (centralized — runs on every page) ──────────
   Previously this lived only in index.html's inline script, so a user who
   deep-linked or bookmarked /login.html, /student.html, etc. would never get
   the SW installed, silently breaking offline support and precaching. ── */
(function () {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  });
})();
