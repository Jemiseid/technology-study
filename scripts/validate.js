#!/usr/bin/env node
/* Validation for Technology Study — run in CI and locally:
   node scripts/validate.js
   Checks: all 8 books / 98 chapters load, schema per chapter,
   exam questions, manifest.json, and that index.html/sw.js reference
   files that exist. No dependencies (build-less project). */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let failures = 0;
function fail(msg) { failures++; console.error('FAIL:', msg); }
function ok(msg) { console.log('OK:', msg); }

global.window = {};
const DATA_FILES = [
  'js/data-gemini.js', 'js/data-docs.js', 'js/data-sheets.js', 'js/data-drive.js',
  'js/data-antigravity.js', 'js/data-android.js', 'js/data-web.js', 'js/data-kali.js'
];
for (const f of DATA_FILES) {
  try { require(path.join(root, f)); } catch (e) { fail(`${f}: cannot load — ${e.message}`); }
}
for (const f of ['js/app.js', 'firebase-config.js', 'sw.js']) {
  try { new Function(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { fail(`${f}: syntax — ${e.message}`); }
}

const EXPECTED = {
  book01_gemini: 12, book02_docs: 12, book03_sheets: 12, book04_drive: 12,
  book05_antigravity: 12, book06_android: 12, book07_web: 12, book08_kali: 14
};
const books = (global.window.TS_BOOKS || []).slice().sort((a, b) => a.no - b.no);
if (books.length !== 8) fail(`expected 8 books, got ${books.length}`);

let totalChapters = 0, totalExams = 0;
const EXAM_TYPES = ['mcq', 'scenario', 'troubleshooting', 'tf', 'order'];
for (const book of books) {
  const exp = EXPECTED[book.id];
  if (!exp) { fail(`unexpected book id ${book.id}`); continue; }
  if (book.no < 1 || book.no > 8) fail(`${book.id}: bad no ${book.no}`);
  if (!book.am || !book.en || !book.emoji) fail(`${book.id}: missing am/en/emoji`);
  if (!Array.isArray(book.chapters) || book.chapters.length !== exp)
    fail(`${book.id}: expected ${exp} chapters, got ${book.chapters && book.chapters.length}`);
  totalChapters += (book.chapters || []).length;
  (book.chapters || []).forEach((ch, i) => {
    const at = `${book.id}/${ch.id || ('index' + i)}`;
    const wantId = 'ch' + String(i + 1).padStart(2, '0');
    if (ch.id !== wantId) fail(`${at}: id should be ${wantId}`);
    if (!ch.am || !ch.en) fail(`${at}: missing am/en`);
    if (!(ch.min > 0)) fail(`${at}: min must be > 0`);
    if (!Array.isArray(ch.goals) || ch.goals.length < 3) fail(`${at}: goals < 3`);
    if (!Array.isArray(ch.terms) || ch.terms.length < 3) fail(`${at}: terms < 3`);
    else ch.terms.forEach((t, ti) => {
      if (!Array.isArray(t) || t.length !== 3 || t.some(x => !x || typeof x !== 'string'))
        fail(`${at}: term ${ti} must be [am,en,def] strings`);
    });
    if (!Array.isArray(ch.sections) || ch.sections.length < 2) fail(`${at}: sections < 2`);
    else ch.sections.forEach((s, si) => {
      if (!s.h || !Array.isArray(s.p) || !s.p.length) fail(`${at}: section ${si} missing h/p`);
    });
    if (!ch.lab || !Array.isArray(ch.lab.steps) || ch.lab.steps.length < 2) fail(`${at}: lab steps < 2`);
    if (!Array.isArray(ch.exam) || ch.exam.length < 6) { fail(`${at}: exam < 6`); return; }
    totalExams += ch.exam.length;
    const types = new Set();
    ch.exam.forEach((q, qi) => {
      types.add(q.t);
      if (!EXAM_TYPES.includes(q.t)) fail(`${at}: exam ${qi} bad type ${q.t}`);
      if (!q.q || !q.why) fail(`${at}: exam ${qi} missing q/why`);
      if (q.t === 'order') {
        if (!Array.isArray(q.steps) || q.steps.length < 3) fail(`${at}: exam ${qi} order steps < 3`);
      } else {
        const opts = q.o || (q.t === 'tf' ? ['True', 'False'] : []);
        if (opts.length < 2) fail(`${at}: exam ${qi} options < 2`);
        if (!(q.a >= 0 && q.a < opts.length)) fail(`${at}: exam ${qi} answer index out of range`);
      }
    });
    for (const need of ['mcq', 'scenario', 'troubleshooting', 'order'])
      if (!types.has(need)) fail(`${at}: exam missing type ${need}`);
  });
}
if (totalChapters !== 98) fail(`expected 98 chapters total, got ${totalChapters}`);

// manifest + referenced files
try {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  (m.icons || []).forEach(ic => { if (!fs.existsSync(path.join(root, ic.src))) fail(`manifest icon missing ${ic.src}`); });
  ok(`manifest.json valid (${(m.icons || []).length} icons)`);
} catch (e) { fail(`manifest.json: ${e.message}`); }

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const f of DATA_FILES.concat(['js/app.js', 'firebase-config.js', 'css/style.css', 'icons/icon-192.png', 'icons/icon-512.png', 'manifest.json', 'sw.js'])) {
  if (!fs.existsSync(path.join(root, f))) fail(`missing file ${f}`);
  if (f.startsWith('js/') && !html.includes(f)) fail(`index.html does not load ${f}`);
}
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
for (const f of DATA_FILES) if (!sw.includes(f)) fail(`sw.js does not cache ${f}`);

// UI regression checks (design spec: dark theme, sidebar progress/profile,
// A-/A+ font controls, sync pill, home stats, last-read, two chapter tabs only)
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
for (const marker of ['id="syncStatus"', 'id="fontDown"', 'id="fontUp"', '>A-<', '>A+<', 'data-theme="dark"',
  'id="sideProgressPct"', 'id="sideProgressCount"', 'id="sideHomeLink"', 'data-user-initials', 'Hassen Ibrahim',
  'id="menuBtn"', 'aria-controls="sidebar"', 'aria-expanded="true"'])
  if (!html.includes(marker)) fail(`index.html missing UI marker ${marker}`);
for (const marker of ['የታቀዱ ምዕራፎች', 'የተዘጋጁ ምዕራፎች', 'በመጽሐፎች ፈልግ', 'የመጨረሻ ንባብ (Last read)', '✓ ተመሳስሏል (Synced)', 'Local Mode', '8 መጽሐፎች · 98 ምዕራፎች',
  'sidebarCollapsed', 'toggleSidebar', 'applySidebarState', 'closeSidebarFromKeyboard', 'Escape', 'matchMedia', 'savedScrollTop'])
  if (!appJs.includes(marker)) fail(`js/app.js missing UI marker ${marker}`);
if ((appJs.match(/class="tab-btn/g) || []).length !== 2) fail('chapter tabs must be exactly Complete Notes + Chapter Exam');
if (appJs.includes('ዋና ዋና ነጥቦች')) fail('chapter view must not contain a ዋና ዋና ነጥቦች tab/section');
if (!css.includes('--bg:#0b1220')) fail('dark slate theme variable missing in css/style.css');
if (!css.includes('.stats-strip')) fail('5-column stats strip CSS missing');
if (!css.includes('.menu-btn{display:inline-flex')) fail('hamburger toggle must always be visible');
if (!css.includes('.sidebar.collapsed')) fail('desktop collapsed sidebar CSS missing');
if (!css.includes('body.sidebar-open-mobile')) fail('mobile sidebar backdrop/body-lock CSS missing');

console.log(`\nBooks: ${books.map(b => `${b.no}:${b.id.split('_')[1]}=${b.chapters.length}`).join('  ')}`);
console.log(`Total chapters: ${totalChapters} · Total exam questions: ${totalExams}`);
if (failures) { console.error(`\nVALIDATION FAILED (${failures} problems)`); process.exit(1); }
ok('All validation checks passed — 8 books, 98 chapters.');
