/* ============================================================================
   student-actions.js — Actionable student cards (additive, non-breaking)
   --------------------------------------------------------------------------
   Adds a row of large, touch-friendly action buttons to each student card on
   student.html and to the student detail page (student-view.html):

     Call · WhatsApp · SMS · Telegram · Email · Copy Phone · Copy Email · Share

   Uses native handlers (tel:, sms:, mailto:, https://wa.me/, https://t.me/)
   so the OS picks the right app. No backend / architecture changes.
   ========================================================================== */
(function () {

  // ---------- helpers ----------
  function digitsOnly(v){ return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); }
  function tgHandle(v){
    var s = String(v == null ? '' : v).trim().replace(/^@/, '').replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '');
    return s;
  }
  function copy(text){
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
      }
      toast('Copied: ' + text);
    } catch (e) { console.warn('[StudentActions] copy failed', e); }
  }
  function toast(msg){
    var t = document.getElementById('__toast__');
    if (!t) { console.log(msg); return; }
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(function(){ t.style.display = 'none'; }, 1800);
  }
  function share(payload){
    if (navigator.share) {
      navigator.share(payload).catch(function(){});
    } else {
      var text = (payload.title ? payload.title + '\n' : '') + (payload.text || '') +
                 (payload.url ? '\n' + payload.url : '');
      copy(text.trim());
    }
  }

  // ---------- inject one-time CSS ----------
  function ensureStyles(){
    if (document.getElementById('student-actions-style')) return;
    var css = ''
      + '.sa-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px dashed #e5e5e5;}'
      + '.sa-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;'
      +   'min-width:44px;min-height:44px;padding:0 10px;border-radius:10px;border:1px solid #e5e5e5;'
      +   'background:#fafafa;color:#222;text-decoration:none;font-size:15px;line-height:1;cursor:pointer;'
      +   '-webkit-tap-highlight-color:rgba(0,0,0,.06);transition:transform .05s ease, background .15s ease;}'
      + '.sa-btn:active{transform:scale(0.96);}'
      + '.sa-btn i{font-size:16px;}'
      + '.sa-btn[disabled],.sa-btn.is-disabled{opacity:.35;pointer-events:none;}'
      + '.sa-btn.sa-call{background:#e8f7ee;border-color:#bfe6cd;color:#157a3a;}'
      + '.sa-btn.sa-wa{background:#e7f7ef;border-color:#bfe6cd;color:#128c4a;}'
      + '.sa-btn.sa-sms{background:#eaf2ff;border-color:#cddffb;color:#1559c0;}'
      + '.sa-btn.sa-tg{background:#e8f4fd;border-color:#c6e3f7;color:#0e7ac0;}'
      + '.sa-btn.sa-mail{background:#fdecec;border-color:#f6c9c9;color:#b32424;}'
      + '.sa-btn.sa-copy{background:#f4f0fb;border-color:#e0d4f3;color:#5a3aa8;}'
      + '.sa-btn.sa-share{background:#fff4e5;border-color:#fbd9a8;color:#a35a05;}'
      + '.sa-bar.sa-bar-detail{gap:8px;}'
      + '.sa-bar.sa-bar-detail .sa-btn{min-height:48px;padding:0 14px;font-weight:600;}'
      + '@media (max-width:380px){.sa-btn{padding:0 8px;font-size:14px;}}';
    var s = document.createElement('style');
    s.id = 'student-actions-style';
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---------- action bar builder ----------
  function buildBar(opts, variant){
    var name   = String(opts.name || 'Student');
    var phone  = digitsOnly(opts.phone);
    var parent = digitsOnly(opts.parentPhone);
    var email  = String(opts.email || '').trim();
    var tg     = tgHandle(opts.telegram);
    // Prefer student mobile; fall back to parent mobile if needed.
    var primaryPhone = phone || parent;

    var msg = encodeURIComponent('Hello ' + name + ',');
    var bar = document.createElement('div');
    bar.className = 'sa-bar' + (variant === 'detail' ? ' sa-bar-detail' : '');

    function add(cls, icon, label, href, onClick){
      var disabled = !href && !onClick;
      var el = document.createElement(href ? 'a' : 'button');
      el.className = 'sa-btn ' + cls + (disabled ? ' is-disabled' : '');
      el.setAttribute('title', label);
      el.setAttribute('aria-label', label);
      if (href) { el.setAttribute('href', href); }
      else { el.type = 'button'; }
      if (cls === 'sa-wa' || cls === 'sa-tg' || cls === 'sa-mail') el.target = '_blank';
      el.rel = 'noopener';
      el.innerHTML = '<i class="' + icon + '" aria-hidden="true"></i>'
        + (variant === 'detail' ? '<span style="margin-left:8px;">' + label + '</span>' : '');
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        if (onClick) { e.preventDefault(); onClick(); }
      });
      bar.appendChild(el);
    }

    add('sa-call',  'fas fa-phone',           'Call',        primaryPhone ? ('tel:' + primaryPhone) : null);
    add('sa-wa',    'fab fa-whatsapp',        'WhatsApp',    primaryPhone ? ('https://wa.me/' + primaryPhone + '?text=' + msg) : null);
    add('sa-sms',   'fas fa-comment-sms',     'SMS',         primaryPhone ? ('sms:' + primaryPhone + (/Android/i.test(navigator.userAgent) ? '?' : '&') + 'body=' + msg) : null);
    add('sa-tg',    'fab fa-telegram-plane',  'Telegram',    tg ? ('https://t.me/' + tg) : null);
    add('sa-mail',  'fas fa-envelope',        'Email',       isEmail(email) ? ('mailto:' + email + '?subject=' + encodeURIComponent('Hello ' + name)) : null);
    add('sa-copy',  'fas fa-phone-alt',       'Copy phone',  null, primaryPhone ? function(){ copy(primaryPhone); } : null);
    add('sa-copy',  'fas fa-at',              'Copy email',  null, isEmail(email) ? function(){ copy(email); } : null);
    add('sa-share', 'fas fa-share-alt',       'Share',       null, function(){
      var lines = [name];
      if (primaryPhone) lines.push('Phone: ' + primaryPhone);
      if (isEmail(email)) lines.push('Email: ' + email);
      if (tg) lines.push('Telegram: @' + tg);
      share({ title: name, text: lines.join('\n') });
    });

    return bar;
  }

  // ---------- read student data by index / id ----------
  function getList(){
    try {
      var s = sessionStorage.getItem('STUDENT_SUMMARY_DATA');
      return s ? JSON.parse(s) : [];
    } catch (e) { return []; }
  }
  function getIndexByStudentId(id){
    if (!window.StudentScript || !StudentScript.SUMMARY_INDEX) return -1;
    var SI = StudentScript.SUMMARY_INDEX;
    var list = getList();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i][SI.STUDENT_ID]) === String(id)) return i;
    }
    return -1;
  }
  function rowToOpts(row){
    if (!row || !window.StudentScript || !StudentScript.SUMMARY_INDEX) return null;
    var SI = StudentScript.SUMMARY_INDEX;
    return {
      name:        row[SI.NAME],
      phone:       row[SI.MOBILE],
      parentPhone: row[SI.PARENT_MOBILE],
      email:       row[SI.EMAIL],
      telegram:    row[SI.TELEGRAM]
    };
  }

  // ---------- student.html: attach to each card ----------
  function enhanceCards(){
    if (!/student\.html/i.test(location.pathname)) return;
    ensureStyles();
    var list = getList();
    if (!list.length) return;
    var cards = document.querySelectorAll('#list_id ul.student-card');
    cards.forEach(function (card, idx) {
      if (card.dataset.saReady === '1') return;
      var row = list[idx]; if (!row) return;
      var opts = rowToOpts(row); if (!opts) return;
      card.dataset.saReady = '1';
      card.appendChild(buildBar(opts, 'card'));
    });
  }

  // ---------- student-view.html: fill #contact_btns ----------
  function enhanceDetail(){
    if (!/student-view\.html/i.test(location.pathname)) return;
    ensureStyles();
    var holder = document.getElementById('contact_btns');
    var wrap   = document.getElementById('contact_actions_div');
    if (!holder || !wrap) return;

    var id = sessionStorage.getItem('STUDENT_ID');
    var row = getList()[getIndexByStudentId(id)];
    var opts = rowToOpts(row);

    // Fallback: pull from the rendered labels if the summary row isn't ready.
    if (!opts) {
      var text = function(sel){ var el = document.querySelector(sel); return el ? (el.textContent || '').trim() : ''; };
      opts = {
        name:        text('#lbl_name') || (text('#lbl_first_name') + ' ' + text('#lbl_last_name')).trim(),
        phone:       text('#lbl_mobile'),
        parentPhone: text('#lbl_parent_mobile'),
        email:       text('#lbl_email'),
        telegram:    text('#lbl_telegram')
      };
    }

    holder.innerHTML = '';
    holder.appendChild(buildBar(opts, 'detail'));
    wrap.style.display = '';
  }

  // ---------- wire up ----------
  document.addEventListener('DOMContentLoaded', function () {
    var listEl = document.getElementById('list_id');
    if (listEl) {
      var obs = new MutationObserver(function(){ enhanceCards(); });
      obs.observe(listEl, { childList: true, subtree: true });
      setTimeout(enhanceCards, 800);
      setTimeout(enhanceCards, 2000);
    }
    // Detail page: labels are filled asynchronously by onInfoViewDocumentReady.
    setTimeout(enhanceDetail, 400);
    setTimeout(enhanceDetail, 1200);
    setTimeout(enhanceDetail, 2500);
  });

})();
