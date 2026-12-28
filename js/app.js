/* ============================================================
   ቴክኖሎጂ ስተዲ (Technology Study) — PWA App Shell
   Features: Sidebar · Search · Progress Bar · Day/Night Mode ·
   Font Size (U−/U/U+) · Print/PDF · Login/Signup + Firebase
   Cloud Sync (window.__FIREBASE_CONFIG__) · Offline-First
   localStorage + የተሠራ በእያንዳንዱ ምዕራፍ ሁለት አማራጮች ብቻ:
   (1) ሙሉ ማብራሪያ (Complete Notes)  (2) የምዕራፍ ፈተና (Chapter Exam)
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- Utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function escInline(s) {
    // Escape everything, then re-enable only a small whitelist of
    // formatting tags used by the book content (<b>, <code>, <i>, <u>, <mark>, <br>).
    // All other markup (e.g. <script>) stays escaped — no XSS from content.
    return esc(s)
      .replace(/&lt;(\/?)(b|code|i|u|mark|em|strong)&gt;/gi, '<$1$2>')
      .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
      .replace(/\n/g, '<br>');
  }
  function $(id) { return document.getElementById(id); }
  function keyOf(bookId, chId) { return bookId + '/' + chId; }

  var BOOKS = (window.TS_BOOKS || []).slice().sort(function (a, b) { return a.no - b.no; });

  /* ---------------- State (Offline-First localStorage) ---------------- */
  var STATE_KEY = 'ts_state_v1';
  var SETTINGS_KEY = 'ts_settings_v1';
  var LOCAL_USER_KEY = 'ts_local_user_v1';

  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveSettings(s) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {} }
  var settings = loadSettings();
  if (!settings.theme) settings.theme = 'light';
  if (typeof settings.fontLevel !== 'number') settings.fontLevel = 1;
  if (typeof settings.sidebarCollapsed !== 'boolean') settings.sidebarCollapsed = false;
  var mobileSidebarOpen = false;
  var sidebarMq = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(max-width: 1024px)') : null;
  var openSidebarBooks = {};

  function defaultState() {
    return { completed: {}, bookmarks: [], scores: {}, readNotes: {} };
  }
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(STATE_KEY));
      if (s && typeof s === 'object') {
        s.completed = s.completed || {}; s.bookmarks = s.bookmarks || [];
        s.scores = s.scores || {}; s.readNotes = s.readNotes || {};
        return s;
      }
    } catch (e) {}
    return defaultState();
  }
  var state = loadState();
  function saveState(remote) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
    if (remote !== false) scheduleCloudSync();
  }

  /* ---------------- Firebase (optional, via window.__FIREBASE_CONFIG__) ---------------- */
  var fb = { ready: false, configured: false, user: null, auth: null, db: null, mods: null, saveTimer: null };
  function firebaseConfig() {
    var c = window.__FIREBASE_CONFIG__ || {};
    return (c.apiKey && c.projectId && c.appId) ? c : null;
  }
  function cloudSyncStatusText() {
    if (fb.user) return 'Cloud Sync (Firebase) — ' + fb.user.email;
    if (fb.configured && fb.ready) return 'Cloud Sync (Firebase) — ዝግጁ';
    if (fb.configured) return 'Cloud Sync (Firebase) — እየተገናኘ…';
    return 'አካባቢያዊ ሁነታ (Local Mode) — በዚህ መሣሪያ ብቻ ይቀመጣል';
  }
  function scheduleCloudSync() {
    if (!fb.ready || !fb.user || !fb.mods) return;
    clearTimeout(fb.saveTimer);
    fb.saveTimer = setTimeout(function () {
      try {
        var doc = fb.mods.doc(fb.db, 'users', fb.user.uid, 'data', 'progress');
        fb.mods.setDoc(doc, { state: state, updatedAt: new Date().toISOString() }, { merge: true })
          .catch(function (e) { console.warn('Cloud sync failed', e); });
      } catch (e) { console.warn('Cloud sync failed', e); }
    }, 600);
  }
  function pullCloudState() {
    if (!fb.ready || !fb.user || !fb.mods) return;
    try {
      var doc = fb.mods.doc(fb.db, 'users', fb.user.uid, 'data', 'progress');
      fb.mods.getDoc(doc).then(function (snap) {
        if (snap.exists() && snap.data() && snap.data().state) {
          var remote = snap.data().state;
          /* Merge: completed/bookmarks union, best scores kept */
          var merged = defaultState();
          merged.completed = Object.assign({}, remote.completed || {}, state.completed);
          merged.readNotes = Object.assign({}, remote.readNotes || {}, state.readNotes);
          var localLast = state.lastRead, remoteLast = remote.lastRead;
          merged.lastRead = (!remoteLast) ? localLast :
            (!localLast || (Date.parse(remoteLast.at || '') || 0) >= (Date.parse(localLast.at || '') || 0)) ? remoteLast : localLast;
          merged.bookmarks = Array.from(new Set([].concat(remote.bookmarks || [], state.bookmarks)));
          merged.scores = {};
          var keys = new Set(Object.keys(remote.scores || {}).concat(Object.keys(state.scores)));
          keys.forEach(function (k) {
            var a = (remote.scores || {})[k], b = state.scores[k];
            merged.scores[k] = (!a) ? b : (!b) ? a : (b.pct > a.pct ? b : a);
          });
          state = merged;
          try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
          route();
        }
      }).catch(function (e) { console.warn('Cloud pull failed', e); });
    } catch (e) {}
  }
  async function initFirebase() {
    var cfg = firebaseConfig();
    fb.configured = !!cfg;
    if (!cfg) return;
    try {
      var appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
      var authMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
      var fsMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
      var app = appMod.initializeApp(cfg);
      fb.auth = authMod.getAuth(app);
      fb.db = fsMod.getFirestore(app);
      fb.mods = Object.assign({}, appMod, authMod, fsMod);
      fb.ready = true;
      fb.mods.onAuthStateChanged(fb.auth, function (user) {
        fb.user = user || null;
        updateAccountBtn();
        if (user) pullCloudState();
        if (location.hash.indexOf('#/account') === 0) route();
      });
    } catch (e) {
      console.warn('Firebase init failed — Local Mode', e);
      fb.configured = false; fb.ready = false;
    }
  }

  /* ---------------- Theme & Font ---------------- */
  var FONT_LEVELS = [15, 17, 19, 21];
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', settings.theme);
    var btn = $('themeBtn');
    if (btn) btn.textContent = settings.theme === 'dark' ? '☀️' : '🌙';
  }
  function applyFont() {
    var lvl = Math.max(0, Math.min(FONT_LEVELS.length - 1, settings.fontLevel));
    document.documentElement.style.setProperty('--fs', FONT_LEVELS[lvl] + 'px');
  }
  function bindTopbar() {
    $('themeBtn').addEventListener('click', function () {
      settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
      saveSettings(settings); applyTheme();
    });
    $('fontDown').addEventListener('click', function () {
      settings.fontLevel = Math.max(0, settings.fontLevel - 1); saveSettings(settings); applyFont();
    });
    var fontReset = $('fontReset');
    if (fontReset) fontReset.addEventListener('click', function () {
      settings.fontLevel = 1; saveSettings(settings); applyFont();
    });
    $('fontUp').addEventListener('click', function () {
      settings.fontLevel = Math.min(FONT_LEVELS.length - 1, settings.fontLevel + 1);
      saveSettings(settings); applyFont();
    });
    $('printBtn').addEventListener('click', function () { window.print(); });
    $('menuBtn').addEventListener('click', toggleSidebar);
    $('closeSidebar').addEventListener('click', closeSidebar);
    $('overlay').addEventListener('click', closeSidebar);
    var sidebarEl = $('sidebar');
    if (sidebarEl) sidebarEl.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) closeSidebar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        $('searchResults').hidden = true;
        closeSidebarFromKeyboard();
      }
    });
    if (sidebarMq) {
      var onSidebarMqChange = function () {
        if (sidebarMq.matches) mobileSidebarOpen = false;
        applySidebarState();
      };
      if (sidebarMq.addEventListener) sidebarMq.addEventListener('change', onSidebarMqChange);
      else if (sidebarMq.addListener) sidebarMq.addListener(onSidebarMqChange);
    }
    var si = $('searchInput');
    si.addEventListener('input', function () { renderSearch(si.value); });
    si.addEventListener('focus', function () { renderSearch(si.value); });
    document.addEventListener('click', function (e) {
      var box = document.querySelector('.search-box');
      if (box && !box.contains(e.target)) $('searchResults').hidden = true;
    });
    $('year').textContent = new Date().getFullYear();
  }
  function isMobileSidebar() { return !!(sidebarMq && sidebarMq.matches); }
  function sidebarIsExpanded() { return isMobileSidebar() ? mobileSidebarOpen : !settings.sidebarCollapsed; }
  function applySidebarState() {
    var sidebar = $('sidebar');
    if (!sidebar) return;
    var mobile = isMobileSidebar();
    var expanded = sidebarIsExpanded();
    sidebar.classList.toggle('open', mobile && expanded);
    sidebar.classList.toggle('collapsed', !mobile && !expanded);
    var overlay = $('overlay');
    if (overlay) overlay.hidden = !(mobile && expanded);
    document.body.classList.toggle('sidebar-open-mobile', mobile && expanded);
    var btn = $('menuBtn');
    if (btn) {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.title = expanded ? 'ማውጫ ዝጋ (Close sidebar)' : 'ማውጫ ክፈት (Open sidebar)';
    }
    sidebar.setAttribute('aria-hidden', expanded ? 'false' : 'true');
    try { sidebar.inert = !expanded; } catch (e) {}
  }
  function toggleSidebar() {
    if (isMobileSidebar()) {
      mobileSidebarOpen = !mobileSidebarOpen;
    } else {
      settings.sidebarCollapsed = !settings.sidebarCollapsed;
      saveSettings(settings);
    }
    applySidebarState();
    if (isMobileSidebar() && mobileSidebarOpen) {
      var closeBtn = $('closeSidebar');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }
  }
  function openSidebar() {
    if (isMobileSidebar()) mobileSidebarOpen = true;
    else { settings.sidebarCollapsed = false; saveSettings(settings); }
    applySidebarState();
  }
  function closeSidebar() {
    /* Router/selection calls: close the mobile drawer only. The persisted
       desktop preference is changed only by the hamburger or Esc. */
    if (!isMobileSidebar()) return;
    mobileSidebarOpen = false;
    applySidebarState();
  }
  function closeSidebarFromKeyboard() {
    if (!sidebarIsExpanded()) return;
    if (isMobileSidebar()) mobileSidebarOpen = false;
    else { settings.sidebarCollapsed = true; saveSettings(settings); }
    applySidebarState();
    var btn = $('menuBtn');
    if (btn) btn.focus({ preventScroll: true });
  }
  function getLocalUserSafe() {
    try { return JSON.parse(localStorage.getItem(LOCAL_USER_KEY)); } catch (e) { return null; }
  }
  function displayNameFromEmail(email) {
    var local = String(email || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    return local ? local.replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : '';
  }
  function currentUserProfile() {
    var name = '', email = '', meta = 'Local Mode';
    if (fb.user) {
      email = fb.user.email || '';
      name = fb.user.displayName || '';
      meta = '✓ ተመሳስሏል (Synced)';
    } else {
      var lu = getLocalUserSafe();
      if (lu) { email = lu.email || ''; name = lu.name || ''; }
    }
    if (!name && email) name = displayNameFromEmail(email);
    if (!name) name = 'Hassen Ibrahim';
    var clean = name.replace(/\s+/g, ' ').trim() || 'Hassen Ibrahim';
    var parts = clean.split(' ').filter(Boolean);
    var initials = parts.length >= 2 ? (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)) : (parts[0] || 'HI').slice(0, 2);
    if (email && !fb.user) meta = email;
    return { name: clean, email: email, initials: (initials || 'HI').toUpperCase(), meta: meta };
  }
  function setTextByAttr(attr, value) {
    var nodes = document.querySelectorAll('[data-' + attr + ']');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = value;
  }
  function updateSyncStatus() {
    var el = $('syncStatus');
    if (!el) return;
    el.textContent = fb.user ? '✓ ተመሳስሏል (Synced)' : 'Local Mode';
    el.title = cloudSyncStatusText();
  }
  function updateUserChrome() {
    var p = currentUserProfile();
    setTextByAttr('user-initials', p.initials);
    setTextByAttr('user-name', p.name);
    var meta = $('sideUserMeta');
    if (meta) meta.textContent = p.meta;
    var acct = $('accountBtn');
    if (acct) {
      acct.title = p.name + ' — አካውንት (Account)';
      acct.setAttribute('aria-label', p.name + ' — አካውንት (Account)');
    }
    updateSyncStatus();
  }
  function updateAccountBtn() { updateUserChrome(); }

  /* ---------------- Progress ---------------- */
  function totalChapters() { return BOOKS.reduce(function (n, b) { return n + b.chapters.length; }, 0); }
  function completedCount() {
    return BOOKS.reduce(function (n, b) { return n + bookDoneCount(b); }, 0);
  }
  function bookDoneCount(book) {
    return book.chapters.filter(function (c) { return state.completed[keyOf(book.id, c.id)]; }).length;
  }
  function bookPct(book) {
    if (!book.chapters.length) return 0;
    return Math.round(bookDoneCount(book) / book.chapters.length * 100);
  }
  function overallPct() { var t = totalChapters(); return t ? Math.round(completedCount() / t * 100) : 0; }
  function setProgress(pct) { $('progressBar').style.width = Math.max(0, Math.min(100, pct)) + '%'; }
  function displayBookTitle(book) {
    var am = (book && book.am) || '';
    var suffix = ' (' + ((book && book.en) || '') + ')';
    return (suffix.length > 3 && am.slice(-suffix.length) === suffix) ? am.slice(0, -suffix.length) : am;
  }
  function getLastRead() {
    var lr = state.lastRead;
    if (!lr) return null;
    var book = findBook(lr.bookId);
    var ch = findChapter(book, lr.chId);
    if (!book || !ch) return null;
    return { book: book, ch: ch, tab: lr.tab === 'exam' ? 'exam' : 'notes' };
  }
  function rememberLastRead(book, ch, tab) {
    state.lastRead = {
      bookId: book.id, chId: ch.id,
      tab: tab === 'exam' ? 'exam' : 'notes',
      at: new Date().toISOString()
    };
    saveState();
  }
  function updateSidebarChrome() {
    var pctEl = $('sideProgressPct'), fillEl = $('sideProgressFill'), countEl = $('sideProgressCount');
    var pct = overallPct(), done = completedCount(), total = totalChapters();
    if (pctEl) pctEl.textContent = pct + '%';
    if (fillEl) fillEl.style.width = pct + '%';
    if (countEl) countEl.textContent = done + '/' + total;
    var home = $('sideHomeLink');
    if (home) {
      var hash = location.hash || '#/home';
      var isHome = hash === '#/home' || hash === '#/' || hash === '#';
      if (isHome) home.classList.add('active'); else home.classList.remove('active');
    }
    updateUserChrome();
  }

  /* ---------------- Sidebar ---------------- */
  function buildSidebar(activeBookId, activeChId) {
    updateSidebarChrome();
    var sidebarEl = $('sidebar');
    var savedScrollTop = sidebarEl ? sidebarEl.scrollTop : 0;
    var nav = $('sidebarNav');
    nav.innerHTML = BOOKS.map(function (book) {
      var open = (book.id === activeBookId) || !!openSidebarBooks[book.id];
      var doneCount = bookDoneCount(book);
      var pct = bookPct(book);
      var links = book.chapters.map(function (ch, i) {
        var k = keyOf(book.id, ch.id);
        var done = state.completed[k] ? ' <span class="done">✓</span>' : '';
        var bm = state.bookmarks.indexOf(k) >= 0 ? ' 🔖' : '';
        var cls = (book.id === activeBookId && ch.id === activeChId) ? ' class="active"' : '';
        return '<a' + cls + ' href="#/read/' + book.id + '/' + ch.id + '/notes">' +
          (i + 1) + '. ' + esc(ch.am) + done + bm + '</a>';
      }).join('');
      return '<div class="side-book">' +
        '<button class="side-book-btn" data-book="' + book.id + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="side-book-emoji">' + book.emoji + '</span>' +
        '<span class="side-book-copy"><strong>' + esc(displayBookTitle(book)) + '</strong>' +
        '<small>' + doneCount + '/' + book.chapters.length + ' · ' + pct + '%</small></span>' +
        '<span class="side-book-pct">' + pct + '%</span>' +
        '<span class="side-mini-bar"><div style="width:' + pct + '%"></div></span>' +
        '</button>' +
        '<div class="side-chapters" id="side-' + book.id + '"' + (open ? '' : ' hidden') + '>' + links + '</div></div>';
    }).join('');
    nav.querySelectorAll('.side-book-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var bookId = btn.getAttribute('data-book');
        var el = $('side-' + bookId);
        if (el) {
          el.hidden = !el.hidden;
          openSidebarBooks[bookId] = !el.hidden;
          btn.setAttribute('aria-expanded', el.hidden ? 'false' : 'true');
        }
      });
    });
    nav.querySelectorAll('.side-chapters a').forEach(function (link) {
      link.addEventListener('click', function () { closeSidebar(); });
    });
    if (sidebarEl) sidebarEl.scrollTop = savedScrollTop;
  }

  /* ---------------- Search ---------------- */
  function chapterHaystack(book, ch) {
    var parts = [book.am, book.en, ch.am, ch.en, ch.intro || ''];
    (ch.goals || []).forEach(function (g) { parts.push(g); });
    (ch.terms || []).forEach(function (t) { parts.push(t[0] + ' ' + t[1] + ' ' + t[2]); });
    (ch.sections || []).forEach(function (s) {
      parts.push(s.h + ' ' + s.en);
      (s.p || []).forEach(function (p) { parts.push(p); });
      if (s.ex) parts.push((s.ex.mean || '') + ' ' + (s.ex.do || '') + ' ' + (s.ex.res || '') + ' ' + (s.ex.code || ''));
    });
    return parts.join(' ').toLowerCase();
  }
  function renderSearch(q) {
    var box = $('searchResults');
    q = (q || '').trim().toLowerCase();
    if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
    var hits = [];
    BOOKS.forEach(function (book) {
      book.chapters.forEach(function (ch) {
        if (chapterHaystack(book, ch).indexOf(q) >= 0) hits.push({ book: book, ch: ch });
      });
    });
    if (!hits.length) {
      box.innerHTML = '<a href="javascript:void(0)">ምንም አልተገኘም (No results) — ለ«' + esc(q) + '»</a>';
    } else {
      box.innerHTML = hits.slice(0, 12).map(function (h) {
        return '<a href="#/read/' + h.book.id + '/' + h.ch.id + '/notes">' + h.book.emoji + ' ' +
          esc(h.ch.am) + '<small>' + esc(h.book.en) + ' · ' + esc(h.ch.en) + '</small></a>';
      }).join('');
    }
    box.hidden = false;
    box.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { box.hidden = true; closeSidebar(); });
    });
  }

  /* ---------------- Shared render helpers ---------------- */
  function findBook(id) {
    for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].id === id) return BOOKS[i];
    return null;
  }
  function findChapter(book, chId) {
    if (!book) return null;
    for (var i = 0; i < book.chapters.length; i++) if (book.chapters[i].id === chId) return book.chapters[i];
    return null;
  }
  function codeBlock(code) {
    return '<pre><button class="copy-btn" type="button">ኮፒ (Copy)</button><code>' + esc(code) + '</code></pre>';
  }
  function exampleBlock(ex, title) {
    if (!ex) return '';
    var h = '<div class="example"><div class="ex-title">📌 ' + esc(title || 'ምሳሌ (Example)') + '</div>';
    if (ex.mean) h += '<p><span class="lbl">ይሄ ማለት ይሄ ነው →</span> ' + escInline(ex.mean) + '</p>';
    if (ex.do) h += '<p><span class="lbl">ይህን እንደዚህ አድርግ →</span> ' + escInline(ex.do) + '</p>';
    if (ex.res) h += '<p><span class="lbl">ይህ ይፈጠራል →</span> ' + escInline(ex.res) + '</p>';
    if (ex.code) h += codeBlock(ex.code);
    if (ex.warn) h += '<div class="warn">⚠️ ' + escInline(ex.warn) + '</div>';
    return h + '</div>';
  }
  function termsBlock(terms) {
    if (!terms || !terms.length) return '';
    return '<h2>🔑 ቁልፍ ቃላት (Key Terms)</h2><div class="terms-grid">' + terms.map(function (t) {
      return '<div class="term"><b>' + esc(t[0]) + '</b> <span class="en">(' + esc(t[1]) + ')</span><p>' + escInline(t[2]) + '</p></div>';
    }).join('') + '</div>';
  }
  function tabsHtml(book, ch, active) {
    return '<div class="tabs" role="tablist">' +
      '<a class="tab-btn' + (active === 'notes' ? ' active' : '') + '" role="tab" aria-selected="' + (active === 'notes' ? 'true' : 'false') + '" href="#/read/' + book.id + '/' + ch.id + '/notes">📖 ሙሉ ማብራሪያ (Complete Notes)</a>' +
      '<a class="tab-btn' + (active === 'exam' ? ' active' : '') + '" role="tab" aria-selected="' + (active === 'exam' ? 'true' : 'false') + '" href="#/read/' + book.id + '/' + ch.id + '/exam">🧪 የምዕራፍ ፈተና (Chapter Exam)</a>' +
      '</div>';
  }
  function chapterNavHtml(book, ch) {
    var idx = book.chapters.indexOf(ch);
    var prev = idx > 0 ? book.chapters[idx - 1] : null;
    var next = idx < book.chapters.length - 1 ? book.chapters[idx + 1] : null;
    var h = '<div class="chapter-nav">';
    h += prev ? '<a class="btn ghost" href="#/read/' + book.id + '/' + prev.id + '/notes">← ' + esc(prev.am) + '</a>' : '<span></span>';
    h += next ? '<a class="btn" href="#/read/' + book.id + '/' + next.id + '/notes">' + esc(next.am) + ' →</a>' : '<span></span>';
    return h + '</div>';
  }

  /* ---------------- Views ---------------- */
  function viewHome() {
    setProgress(overallPct());
    var total = totalChapters();
    var profile = currentUserProfile();
    var last = getLastRead();
    var firstBook = BOOKS[0];
    var firstChapter = firstBook.chapters[0];
    var continueBook = last ? last.book : firstBook;
    var continueChapter = last ? last.ch : firstChapter;
    var continueTab = last ? last.tab : 'notes';
    var continueHref = '#/read/' + continueBook.id + '/' + continueChapter.id + '/' + continueTab;
    var lastHtml = last ?
      '<div class="last-read-line"><span>⏱️ <strong>የመጨረሻ ንባብ (Last read):</strong> ' +
      esc(last.book.emoji + ' ' + displayBookTitle(last.book) + ' · ' + last.ch.am) +
      '</span><a href="' + continueHref + '">ቀጥልበት (Continue) →</a></div>' :
      '<div class="last-read-line"><span>⏱️ <strong>የመጨረሻ ንባብ (Last read):</strong> አስራ ገብተሃል — መጽሐፍ 1 ምዕራፍ 1 ጀምር (Start Book 1, Chapter 1)</span></div>';
    var cards = BOOKS.map(function (book) {
      var done = bookDoneCount(book);
      var pct = bookPct(book);
      return '<a class="book-card" href="#/book/' + book.id + '">' +
        '<div class="emoji">' + book.emoji + '</div>' +
        '<h3>' + esc(displayBookTitle(book)) + '</h3><span class="en">(' + esc(book.en) + ')</span>' +
        '<p>' + esc(book.subAm || '') + '</p>' +
        '<div class="bar"><div style="width:' + pct + '%"></div></div>' +
        '<p class="book-card-meta"><span>' + done + '/' + book.chapters.length + ' ምዕራፎች (Chapters) · ' + pct + '%</span><strong>ክፈት (Open) →</strong></p></a>';
    }).join('');
    $('app').innerHTML =
      '<section class="card hero">' +
      '<div class="hero-top">' +
      '<span class="hero-badge">📚 8 መጽሐፎች · 98 ምዕራፎች · ከዜሮ እስከ ሊያር</span>' +
      '<div class="greeting-card">' +
      '<span class="greeting-avatar" data-user-initials>' + esc(profile.initials) + '</span>' +
      '<span class="greeting-copy"><strong>ሰላም! <span data-user-name>' + esc(profile.name) + '</span></strong><small>ዛሬ መማር ጀምር (Start learning today)</small></span>' +
      '<a class="btn ghost" href="#/account">መገለጫ (Profile)</a>' +
      '</div></div>' +
      '<div class="hero-copy">' +
      '<h1>ቴክኖሎጂ ስተዲ (Technology Study)</h1>' +
      '<p>ከፍጹም ዜሮ ጀምሮ እስከ ሲኒየር (Zero to Senior) ደረጃ የሚያደርሱ <b>8 ሙሉ መጽሐፎች</b> በአማርኛ። ' +
      'እያንዳንዱ ምዕራፍ ሁለት አማራጮች ብቻ አሉት፦ <b>1) ሙሉ ማብራሪያ (Complete Notes)</b> እና <b>2) የምዕራፍ ፈተና (Chapter Exam)</b>።</p>' +
      '</div>' +
      '<div class="hero-actions">' +
      '<a class="btn success" href="' + continueHref + '">ቀጥል (Continue) →</a>' +
      '<a class="btn secondary" href="#/book/' + firstBook.id + '">📖 መጽሐፍ 1 ክፈት</a>' +
      '<button id="homeSearchBooks" class="btn ghost" type="button">🔍 በመጽሐፎች ፈልግ</button>' +
      '</div>' +
      lastHtml +
      '</section>' +
      '<div class="stats-strip" aria-label="የስታቲስቲክስ አጠቃላይ እይታ (Statistics Overview)">' +
      '<div class="stat"><b>' + total + '</b><span>የታቀዱ ምዕራፎች (Planned Chapters)</span></div>' +
      '<div class="stat"><b>' + total + '</b><span>የተዘጋጁ ምዕራፎች (Prepared Chapters)</span></div>' +
      '<div class="stat"><b>' + completedCount() + '</b><span>የተጠናቀቁ (Completed)</span></div>' +
      '<div class="stat"><b>' + state.bookmarks.length + '</b><span>ዕልባቶች (Bookmarks)</span></div>' +
      '<div class="stat"><b>' + Object.keys(state.scores).length + '</b><span>የተፈተኑ ምዕራፎች (Examined Chapters)</span></div>' +
      '</div>' +
      '<div class="books-heading"><h2 style="margin:0">📖 8ቱ መጽሐፎች (The 8 Books)</h2></div>' +
      '<div class="grid" id="booksGrid">' + cards + '</div>';
    buildSidebar(null, null);
    updateUserChrome();
    var searchBtn = $('homeSearchBooks');
    if (searchBtn) searchBtn.addEventListener('click', function () {
      var input = $('searchInput');
      if (input) { input.focus(); input.select(); }
      var grid = $('booksGrid');
      if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function viewBook(bookId) {
    var book = findBook(bookId);
    if (!book) { location.hash = '#/home'; return; }
    setProgress(overallPct());
    buildSidebar(book.id, null);
    var rows = book.chapters.map(function (ch, i) {
      var k = keyOf(book.id, ch.id);
      var done = state.completed[k] ? '✓ ' : '';
      var score = state.scores[k] ? ' · 🧪 ' + state.scores[k].pct + '%' : '';
      return '<a class="book-card" href="#/read/' + book.id + '/' + ch.id + '/notes" style="display:block">' +
        '<h3>' + (i + 1) + '. ' + done + esc(ch.am) + '</h3>' +
        '<span class="en">(' + esc(ch.en) + ')</span>' +
        '<p class="muted">⏱ ~' + ch.min + ' ደቂቃ (Minutes)' + score + '</p></a>';
    }).join('');
    var videoHtml = '';
    if (book.videoMap && book.videoMap.length) {
      var vrows = book.videoMap.map(function (v) {
        var ch = findChapter(book, v.ch);
        return '<tr><td><b>' + v.no + '</b></td><td>' + esc(v.am) + ' <span class="en">(' + esc(v.en) + ')</span></td>' +
          '<td>' + (ch ? '<a href="#/read/' + book.id + '/' + ch.id + '/notes">ምዕራፍ ' + esc(ch.id.replace('ch', '')) + ': ' + esc(ch.am) + '</a>' : esc(v.ch)) + '</td></tr>';
      }).join('');
      videoHtml = '<div class="card" style="margin-top:1.2rem"><h2 style="margin-top:.3rem">🎬 ከቪዲዮው 15 ጽንሰ-ሐሳቦች ጋር ማጣጣም (15 Concepts Map)</h2>' +
        '<p class="muted">የ YouTube ቪዲዮ «Linux was HARD Until I Learned These 15 Concepts» (The Hacker Academy) ውስጥ ያሉ 15 ጽንሰ-ሐሳቦች በዚህ መጽሐፍ ውስጥ የት እንደሚገኙ። እያንዳንዱ ጽንሰ-ሐሳብ በ«ይሄ ማለት ይሄ ነው → ይህን እንደዚህ አድርግ → ይህ ይፈጠራል» ምሳሌ ይብራራል።</p>' +
        '<table><thead><tr><th>#</th><th>ጽንሰ-ሐሳብ (Concept)</th><th>የሚገኝበት ምዕራፍ (Chapter)</th></tr></thead><tbody>' + vrows + '</tbody></table></div>';
    }
    $('app').innerHTML =
      '<nav class="crumb"><a href="#/home">መነሻ (Home)</a> › ' + esc(book.am) + '</nav>' +
      '<div class="card"><div style="font-size:2rem">' + book.emoji + '</div>' +
      '<p class="muted">መጽሐፍ ' + book.no + ' (Book ' + book.no + ')</p>' +
      '<h1 style="margin:.2rem 0">' + esc(book.am) + '</h1><span class="en">(' + esc(book.en) + ')</span>' +
      '<p>' + esc(book.subAm || '') + '</p><p class="muted">' + esc(book.subEn || '') + '</p>' +
      '<div class="bar" style="max-width:420px"><div style="width:' + bookPct(book) + '%"></div></div>' +
      '<p class="muted"><b>' + bookPct(book) + '%</b> ተጠናቋል · ' + book.chapters.length + ' ምዕራፎች (Chapters)</p></div>' +
      '<h2>📑 ምዕራፎች (Chapters)</h2><div class="grid">' + rows + '</div>' + videoHtml;
  }

  function viewChapter(bookId, chId, tab) {
    var book = findBook(bookId);
    var ch = findChapter(book, chId);
    if (!book || !ch) { location.hash = '#/home'; return; }
    activeTab = tab === 'exam' ? 'exam' : 'notes';
    rememberLastRead(book, ch, activeTab);
    buildSidebar(book.id, ch.id);
    var k = keyOf(book.id, ch.id);
    var isBm = state.bookmarks.indexOf(k) >= 0;
    var head =
      '<nav class="crumb"><a href="#/home">መነሻ (Home)</a> › <a href="#/book/' + book.id + '">' + esc(book.am) + '</a> › ምዕራፍ ' + esc(ch.id.replace('ch', '')) + '</nav>' +
      '<div class="chapter-head"><p class="muted">' + book.emoji + ' መጽሐፍ ' + book.no + ' · ምዕራፍ ' + esc(ch.id.replace('ch', '')) + ' (Chapter ' + esc(ch.id.replace('ch', '')) + ')</p>' +
      '<h1>' + esc(ch.am) + '</h1><div class="en-title">(' + esc(ch.en) + ')</div>' +
      '<div class="meta"><span class="badge">⏱ ~' + ch.min + ' ደቂቃ ንባብ (Reading Minutes)</span>' +
      '<span class="badge">🎯 ' + (ch.goals || []).length + ' ዓላማዎች (Goals)</span>' +
      '<span class="badge">🧪 ' + (ch.exam || []).length + ' የፈተና ጥያቄዎች (Exam Questions)</span>' +
      (state.scores[k] ? '<span class="badge">ውጤት (Score): ' + state.scores[k].pct + '%</span>' : '') +
      '</div>' +
      '<button id="bmBtn" class="icon-btn bookmark-btn' + (isBm ? ' on' : '') + '" title="ዕልባት (Bookmark)">' + (isBm ? '🔖 ተቀምጧል' : '🔖 ዕልባት አድርግ') + '</button></div>' +
      tabsHtml(book, ch, activeTab);
    if (activeTab === 'notes') {
      $('app').innerHTML = head + notesHtml(ch, book, k) + chapterNavHtml(book, ch);
      bindNotes(book, ch, k);
      setProgress(overallPct());
      window.scrollTo(0, 0);
      bindScrollProgress();
    } else {
      $('app').innerHTML = head + examHtml(ch, k) + chapterNavHtml(book, ch);
      bindExam(book, ch, k);
      setProgress(overallPct());
      window.scrollTo(0, 0);
      unbindScrollProgress();
    }
  }

  var activeTab = 'notes';
  var scrollHandler = null;
  function bindScrollProgress() {
    unbindScrollProgress();
    scrollHandler = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? (h.scrollTop / max * 100) : 0);
    };
    window.addEventListener('scroll', scrollHandler, { passive: true });
    scrollHandler();
  }
  function unbindScrollProgress() {
    if (scrollHandler) { window.removeEventListener('scroll', scrollHandler); scrollHandler = null; }
  }

  function notesHtml(ch, book, k) {
    var h = '';
    if (ch.intro) h += '<div class="info">' + escInline(ch.intro) + '</div>';
    if (ch.goals && ch.goals.length) {
      h += '<h2>🎯 የምዕራፉ ዓላማዎች (Chapter Goals)</h2><p><b>በዚህ ምዕራፍ ማጠናቀቅ የምትችለው (What you will achieve):</b></p><ul>' +
        ch.goals.map(function (g) { return '<li>' + escInline(g) + '</li>'; }).join('') + '</ul>';
    }
    h += termsBlock(ch.terms);
    h += '<h2>📖 ሙሉ ማብራሪያ (Complete Notes)</h2>';
    (ch.sections || []).forEach(function (s, i) {
      h += '<section class="card" style="margin:1rem 0"><h3>' + (i + 1) + '. ' + esc(s.h) + ' <span class="en">(' + esc(s.en || '') + ')</span></h3>';
      (s.p || []).forEach(function (p) { h += '<p>' + escInline(p) + '</p>'; });
      if (s.code) h += codeBlock(s.code);
      if (s.ex) h += exampleBlock(s.ex, s.exTitle || 'ምሳሌ (Example)');
      if (s.warn) h += '<div class="warn">⚠️ ' + escInline(s.warn) + '</div>';
      h += '</section>';
    });
    if (ch.lab) {
      h += '<section class="card" style="margin:1rem 0"><h3>🧪 የተግባር ላብራቶሪ (Hands-On Lab): ' + esc(ch.lab.t || '') + '</h3><ol class="lab-steps">' +
        (ch.lab.steps || []).map(function (st) { return '<li>' + escInline(st) + '</li>'; }).join('') + '</ol>' +
        (ch.lab.done ? '<p><b>ትክክል ሆነ እንዴት ታውቃለህ? (How to verify)</b> ' + escInline(ch.lab.done) + '</p>' : '') +
        '</section>';
    }
    if (ch.playbook) {
      h += '<section class="card" style="margin:1rem 0"><h3>🛟 ' + esc(ch.playbook.t || 'ስህተት ስታይ ምን ማድረግ አለብህ? (Error Playbook)') + '</h3><ol>' +
        (ch.playbook.steps || []).map(function (st) { return '<li>' + escInline(st) + '</li>'; }).join('') + '</ol></section>';
    }
    var done = state.completed[k];
    h += '<div class="btn-row"><button id="doneBtn" class="btn' + (done ? ' secondary' : '') + '">' +
      (done ? '✓ ተጠናቅቷል (Completed) — ለመመለስ ጠቅ ያድርጉ' : '✓ አንብቤ ጨርሻለሁ (Mark as Complete)') + '</button>' +
      '<a class="btn ghost" href="#/read/' + book.id + '/' + ch.id + '/exam">ፈተናውኑ ጀምር (Take the Exam) →</a></div>';
    return h;
  }
  function bindNotes(book, ch, k) {
    var btn = $('doneBtn');
    if (btn) btn.addEventListener('click', function () {
      if (state.completed[k]) delete state.completed[k]; else state.completed[k] = true;
      saveState(); viewChapter(book.id, ch.id, 'notes');
    });
    var bm = $('bmBtn');
    if (bm) bm.addEventListener('click', function () { toggleBookmark(k); viewChapter(book.id, ch.id, activeTab); });
  }
  function toggleBookmark(k) {
    var i = state.bookmarks.indexOf(k);
    if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.push(k);
    saveState();
  }

  /* ---------------- Exam ---------------- */
  function seededShuffle(arr, seedStr) {
    var a = arr.slice(); var seed = 0;
    for (var i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(rnd() * (j + 1)); var t = a[j]; a[j] = a[r]; a[r] = t; }
    return a;
  }
  var TYPE_LABELS = {
    mcq: 'መርገጃ ጥያቄ (Applied Multiple Choice)',
    scenario: 'ሁኔታ-ተኮር ጥያቄ (Scenario-based)',
    troubleshooting: 'ችግር-ፈቺ ጥያቄ (Troubleshooting)',
    order: 'ደረጃ ማስቀመጥ (Step Ordering)',
    tf: 'እውነት / ሐሰት (True / False)'
  };
  function examHtml(ch, k) {
    var h = '<div class="info">በዚህ ፈተና ውስጥ <b>Scenario-based / Troubleshooting</b>፣ <b>Step Ordering</b> እና ' +
      '<b>Applied Multiple Choice</b> ጥያቄዎች አሉ። እያንዳንዱን ጥያቄ መልሰህ «ፈተናውን አስገባ (Submit Exam)» ብለህ ስትጨርስ፤ ' +
      'ትክክል/ስህተት እና <b>ሙሉ ማብራሪያ (Explanation)</b> ታያለህ። ከ <b>60%</b> በላይ ካመጣህ ምዕራፉ እንደተጠናቀቀ ይቆጠራል።</div>';
    (ch.exam || []).forEach(function (q, qi) {
      var type = q.t || 'mcq';
      h += '<div class="quiz-card" data-qi="' + qi + '" data-type="' + type + '">' +
        '<div class="qtype">ጥያቄ ' + (qi + 1) + ' · ' + (TYPE_LABELS[type] || type) + '</div>' +
        '<div class="quiz-q">' + escInline(q.q) + '</div>';
      if (type === 'order') {
        var shuffled = seededShuffle(q.steps, ch.id + qi);
        h += '<p class="muted">ደረጃዎችን በትክክል ቅደም ተከተል ጠቅ ያድርጉ (Tap steps in the correct order):</p>' +
          '<div class="order-answer" data-role="answer"><span class="muted">መልስህ እዚህ ይታያል…</span></div>' +
          '<div class="order-source" data-role="source">' +
          shuffled.map(function (s) { return '<button type="button" class="chip" data-step="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') +
          '</div>';
      } else {
        var opts = q.o || (type === 'tf' ? ['እውነት (True)', 'ሐሰት (False)'] : []);
        opts.forEach(function (o, oi) {
          h += '<label class="opt" data-oi="' + oi + '"><input type="radio" name="q' + qi + '" value="' + oi + '"><span>' + escInline(o) + '</span></label>';
        });
      }
      h += '<div class="explain" data-role="explain"></div></div>';
    });
    h += '<div class="btn-row"><button id="submitExam" class="btn">📤 ፈተናውን አስገባ (Submit Exam)</button>' +
      '<button id="retryExam" class="btn ghost">🔁 እንደገና ሞክር (Retry)</button></div>' +
      '<div id="scoreBox" class="card score-box" hidden></div>';
    return h;
  }
  function bindExam(book, ch, k) {
    var bm = $('bmBtn');
    if (bm) bm.addEventListener('click', function () { toggleBookmark(k); viewChapter(book.id, ch.id, 'exam'); });

    document.querySelectorAll('.quiz-card[data-type="order"]').forEach(function (card) {
      var source = card.querySelector('[data-role="source"]');
      var answer = card.querySelector('[data-role="answer"]');
      function refreshAnswerPlaceholder() {
        if (!answer.querySelector('.answer-chip')) {
          answer.innerHTML = '<span class="muted">መልስህ እዚህ ይታያል…</span>';
        }
      }
      source.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip || chip.classList.contains('used')) return;
        chip.classList.add('used');
        var ph = answer.querySelector('.muted'); if (ph) ph.remove();
        var ac = document.createElement('button');
        ac.type = 'button'; ac.className = 'chip answer-chip';
        ac.textContent = chip.getAttribute('data-step');
        ac.setAttribute('data-step', chip.getAttribute('data-step'));
        answer.appendChild(ac);
      });
      answer.addEventListener('click', function (e) {
        var ac = e.target.closest('.answer-chip');
        if (!ac) return;
        var step = ac.getAttribute('data-step');
        source.querySelectorAll('.chip').forEach(function (c) {
          if (c.getAttribute('data-step') === step) c.classList.remove('used');
        });
        ac.remove(); refreshAnswerPlaceholder();
      });
    });

    var submit = $('submitExam');
    if (submit) submit.addEventListener('click', function () { gradeExam(book, ch, k); });
    var retry = $('retryExam');
    if (retry) retry.addEventListener('click', function () { viewChapter(book.id, ch.id, 'exam'); });
  }
  function gradeExam(book, ch, k) {
    var total = (ch.exam || []).length;
    var correct = 0;
    (ch.exam || []).forEach(function (q, qi) {
      var card = document.querySelector('.quiz-card[data-qi="' + qi + '"]');
      if (!card) return;
      var explain = card.querySelector('[data-role="explain"]');
      var isOk = false;
      if (q.t === 'order') {
        var picked = Array.prototype.map.call(card.querySelectorAll('.answer-chip'), function (c) { return c.getAttribute('data-step'); });
        isOk = picked.length === q.steps.length && picked.every(function (s, i) { return s === q.steps[i]; });
      } else {
        var sel = card.querySelector('input[type="radio"]:checked');
        var pickedIdx = sel ? parseInt(sel.value, 10) : -1;
        isOk = pickedIdx === q.a;
        card.querySelectorAll('.opt').forEach(function (lab) {
          var oi = parseInt(lab.getAttribute('data-oi'), 10);
          lab.classList.remove('correct', 'wrong');
          if (oi === q.a) lab.classList.add('correct');
          else if (oi === pickedIdx) lab.classList.add('wrong');
        });
      }
      if (isOk) correct++;
      explain.innerHTML = '<div class="verdict ' + (isOk ? 'ok' : 'bad') + '">' +
        (isOk ? '✅ ትክክል ነው (Correct)' : '❌ ስህተት ነው (Incorrect)') + '</div>' +
        '<p><b>ሙሉ ማብራሪያ (Explanation):</b> ' + escInline(q.why || '') + '</p>' +
        (q.t === 'order' ? '<p><b>ትክክለኛው ቅደም ተከተል (Correct Order):</b> ' + q.steps.map(function (s, i) { return (i + 1) + ') ' + esc(s); }).join(' → ') + '</p>' : '');
      explain.classList.add('show');
    });
    var pct = total ? Math.round(correct / total * 100) : 0;
    var prev = state.scores[k];
    if (!prev || pct > prev.pct) state.scores[k] = { score: correct, total: total, pct: pct, date: new Date().toISOString() };
    if (pct >= 60) state.completed[k] = true;
    saveState();
    var box = $('scoreBox');
    box.hidden = false;
    box.innerHTML = '<div class="big">' + pct + '%</div>' +
      '<p><b>' + correct + ' / ' + total + '</b> ትክክል (Correct) · ' +
      (pct >= 60 ? '🎉 አልፈሃል! ምዕራፉ ተጠናቋል (Passed — Chapter Completed)' : '💪 አልፈኘህም — ወደ ሙሉ ማብራሪያው ተመልሰህ እንደገና ሞክር (Not yet — Review the Complete Notes and retry)') + '</p>' +
      '<div class="btn-row" style="justify-content:center"><a class="btn secondary" href="#/read/' + book.id + '/' + ch.id + '/notes">📖 ሙሉ ማብራሪያ (Complete Notes)</a></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    buildSidebar(book.id, ch.id);
  }

  /* ---------------- Account / Firebase Auth ---------------- */
  function localUser() {
    try { return JSON.parse(localStorage.getItem(LOCAL_USER_KEY)); } catch (e) { return null; }
  }
  function viewAccount() {
    unbindScrollProgress();
    setProgress(overallPct());
    buildSidebar(null, null);
    var lu = localUser();
    var status = cloudSyncStatusText();
    var loggedInAs = fb.user ? fb.user.email : (lu ? lu.email + ' (አካባቢያዊ / Local)' : null);
    var h = '<nav class="crumb"><a href="#/home">መነሻ (Home)</a> › አካውንት (Account)</nav>' +
      '<div class="card form-card"><h2 style="margin-top:.2rem">👤 አካውንት (Account)</h2>' +
      '<div class="info" id="syncStatus">☁️ ' + esc(status) + '</div>';
    if (fb.user && fb.mods) {
      h += '<p>እንደ <b>' + esc(fb.user.email) + '</b> ገብተሃል (Signed in with Firebase)። ሂደትህ በ Firestore ላይ ይቀመጣል (Cloud Sync)።</p>' +
        '<div class="btn-row"><button id="logoutBtn" class="btn danger">ውጣ (Sign Out)</button></div>';
    } else if (lu) {
      h += '<p>እንደ <b>' + esc(lu.email) + '</b> ገብተሃል (አካባቢያዊ ሁነታ / Local)። ሂደትህ በዚህ መሣሪያ ላይ ይቀመጣል።</p>' +
        '<div class="btn-row"><button id="logoutBtn" class="btn danger">ውጣ (Sign Out)</button></div>';
    } else {
      h += '<div class="msg" id="authMsg"></div>' +
        '<h3>ግባ (Sign In)</h3>' +
        '<div class="field"><label for="loginEmail">ኢሜይል (Email)</label><input id="loginEmail" type="email" autocomplete="email" placeholder="you@example.com"></div>' +
        '<div class="field"><label for="loginPass">የይለፍ ቃል (Password)</label><input id="loginPass" type="password" autocomplete="current-password"></div>' +
        '<div class="btn-row"><button id="loginBtn" class="btn">ግባ (Sign In)</button></div>' +
        '<h3>አዲስ አካውንት ፍጠር (Sign Up)</h3>' +
        '<div class="field"><label for="signupName">ስም (Name)</label><input id="signupName" type="text" placeholder="ስምህን ጻፍ"></div>' +
        '<div class="field"><label for="signupEmail">ኢሜይል (Email)</label><input id="signupEmail" type="email" autocomplete="email" placeholder="you@example.com"></div>' +
        '<div class="field"><label for="signupPass">የይለፍ ቃል (Password) — ቢያንስ 6 ቁምፊዎች</label><input id="signupPass" type="password" autocomplete="new-password"></div>' +
        '<div class="btn-row"><button id="signupBtn" class="btn secondary">ተመዝገብ (Sign Up)</button></div>' +
        '<p class="muted">እንደ እንግዳ (Guest) መማርም ትችላለህ፤ ሂደትህ በዚህ መሣሪያ ላይ ይቀመጣል። Firebase ለማንቃት በ <code>firebase-config.js</code> ውስጥ የራስህን <code>window.__FIREBASE_CONFIG__</code> እሴቶች አስገባ።</p>';
    }
    h += '<hr style="border-color:var(--line);margin:1.2rem 0">' +
      '<h3>📊 የራሴ ሂደት (My Progress)</h3>' +
      '<div class="stats" style="justify-content:flex-start">' +
      '<div class="stat"><b>' + completedCount() + '/' + totalChapters() + '</b>ተጠናቅቷል (Completed)</div>' +
      '<div class="stat"><b>' + overallPct() + '%</b>ሂደት (Progress)</div>' +
      '<div class="stat"><b>' + state.bookmarks.length + '</b>ዕልባቶች (Bookmarks)</div>' +
      '<div class="stat"><b>' + Object.keys(state.scores).length + '</b>ውጤቶች (Scores)</div></div>';
    if (state.bookmarks.length) {
      h += '<h4>🔖 ዕልባቶች (Bookmarks)</h4><ul>' + state.bookmarks.map(function (k) {
        var parts = k.split('/');
        var b = findBook(parts[0]); var c = b ? findChapter(b, parts[1]) : null;
        return '<li><a href="#/read/' + k + '/notes">' + esc(b ? b.emoji + ' ' : '') + esc(c ? c.am : k) + '</a></li>';
      }).join('') + '</ul>';
    }
    if (Object.keys(state.scores).length) {
      h += '<h4>🧪 የፈተና ውጤቶች (Exam Scores)</h4><ul>' + Object.keys(state.scores).map(function (k) {
        var parts = k.split('/');
        var b = findBook(parts[0]); var c = b ? findChapter(b, parts[1]) : null;
        return '<li>' + esc(c ? c.am : k) + ' — <b>' + state.scores[k].pct + '%</b></li>';
      }).join('') + '</ul>';
    }
    h += '<div class="btn-row"><button id="resetBtn" class="btn ghost">ሂደትን አጽዳ (Reset Progress)</button></div>' +
      '</div>';
    $('app').innerHTML = h;
    bindAccount();
  }
  function showAuthMsg(text, ok) {
    var m = $('authMsg'); if (!m) return;
    m.className = 'msg show ' + (ok ? 'ok' : 'err'); m.textContent = text;
  }
  function bindAccount() {
    var reset = $('resetBtn');
    if (reset) reset.addEventListener('click', function () {
      if (confirm('ሂደትህን በሙሉ አጽዳ? (Clear all progress?)')) {
        state = defaultState(); saveState(); route();
      }
    });
    var logout = $('logoutBtn');
    if (logout) logout.addEventListener('click', async function () {
      try { localStorage.removeItem(LOCAL_USER_KEY); } catch (e) {}
      if (fb.ready && fb.user && fb.mods) { try { await fb.mods.signOut(fb.auth); } catch (e) {} }
      fb.user = null; updateAccountBtn(); route();
    });
    var loginBtn = $('loginBtn'), signupBtn = $('signupBtn');
    if (!loginBtn) return;
    loginBtn.addEventListener('click', async function () {
      var email = $('loginEmail').value.trim(), pass = $('loginPass').value;
      if (!email || !pass) return showAuthMsg('ኢሜይልና የይለፍ ቃል አስገባ (Enter email and password)።', false);
      if (fb.configured && fb.ready && fb.mods) {
        try { await fb.mods.signInWithEmailAndPassword(fb.auth, email, pass); showAuthMsg('እንኳን ደህና መጣህ! (Welcome back!)', true); }
        catch (e) { showAuthMsg('መግባት አልተቻለም: ' + (e.message || e), false); }
      } else {
        try { localStorage.setItem(LOCAL_USER_KEY, JSON.stringify({ email: email, date: new Date().toISOString() })); } catch (e) {}
        updateAccountBtn(); route();
      }
    });
    signupBtn.addEventListener('click', async function () {
      var name = $('signupName').value.trim(), email = $('signupEmail').value.trim(), pass = $('signupPass').value;
      if (!email || pass.length < 6) return showAuthMsg('ኢሜይል አስገባ፤ የይለፍ ቃል ቢያንስ 6 ቁምፊዎች ይሁን (Email required, password min 6 chars)።', false);
      if (fb.configured && fb.ready && fb.mods) {
        try {
          var cred = await fb.mods.createUserWithEmailAndPassword(fb.auth, email, pass);
          if (name && fb.mods.updateProfile) { try { await fb.mods.updateProfile(cred.user, { displayName: name }); } catch (e) {} }
          scheduleCloudSync();
          showAuthMsg('አካውንትህ ተፈጥሯል! (Account created!)', true);
        } catch (e) { showAuthMsg('መመዝገብ አልተቻለም: ' + (e.message || e), false); }
      } else {
        try { localStorage.setItem(LOCAL_USER_KEY, JSON.stringify({ name: name, email: email, date: new Date().toISOString() })); } catch (e) {}
        updateAccountBtn(); route();
      }
    });
  }

  /* ---------------- Router ---------------- */
  function route() {
    closeSidebar();
    var hash = location.hash || '#/home';
    var parts = hash.replace(/^#\//, '').split('/').filter(Boolean);
    if (!parts.length || parts[0] === 'home') { unbindScrollProgress(); viewHome(); return; }
    if (parts[0] === 'book' && parts[1]) { unbindScrollProgress(); viewBook(parts[1]); return; }
    if (parts[0] === 'read' && parts[1] && parts[2]) { viewChapter(parts[1], parts[2], parts[3] || 'notes'); return; }
    if (parts[0] === 'account') { viewAccount(); return; }
    unbindScrollProgress(); viewHome();
  }

  /* Copy buttons (event delegation) */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.copy-btn') : null;
    if (!btn) return;
    var code = btn.parentElement.querySelector('code');
    var text = code ? code.textContent : '';
    function done() { var old = btn.textContent; btn.textContent = '✓ ተቀድቷል!'; setTimeout(function () { btn.textContent = old; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------------- Init ---------------- */
  applyTheme(); applyFont(); bindTopbar(); applySidebarState(); updateAccountBtn();
  window.addEventListener('hashchange', route);
  route();
  initFirebase().then(function () { updateAccountBtn(); });
})();
