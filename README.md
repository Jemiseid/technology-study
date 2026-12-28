# 📚 ቴክኖሎጂ ስተዲ (Technology Study)

**8 ሙሉ የቴክኖሎጂ መጽሐፎች በአማርኛ — ከዜሮ እስከ ሲኒየር (Zero to Senior).**

A build-less, offline-first PWA for learning technology in Amharic (with English
glosses throughout). No build step, no `node_modules` — just static HTML/CSS/JS
served by GitHub Actions (CI) + Vercel (hosting) + optional Firebase (sync).

## 📖 The 8 Books (98 Chapters · 784 Exam Questions)

| # | Book (ID) | Chapters | Topics |
|---|-----------|----------|--------|
| 1 | ✨ ጉግል ጀሚኒ (`book01_gemini`) | 12 | Gemini account & models, prompts, files/images, Gems, Workspace, research & verification, code/debug, content/business, advanced techniques, prompt libraries, senior capstone |
| 2 | 📄 ጉግል ዶክስ (`book02_docs`) | 12 | Docs basics, formatting, styles/headings/TOC, page setup, tables/images, lists/comments, collaboration, version history/voice, shortcuts, templates/Gemini, professional reports, senior |
| 3 | 📊 ጉግል ሺትስ (`book03_sheets`) | 12 | Cells/ranges, formatting, cleaning/validation, conditional formatting, SUM/AVERAGE/COUNT, IF/COUNTIF/SUMIF, VLOOKUP/XLOOKUP/INDEX-MATCH, ARRAYFORMULA/FILTER/QUERY, Pivot, charts/dashboards, Apps Script, senior |
| 4 | 📁 ጉግል ድራይቭ (`book04_drive`) | 12 | Cloud storage, account/Google One, organization, upload/download/convert, sync/desktop, sharing/permissions, advanced search, offline/mobile, 2-Step security, backup/Trash, Workspace integration, senior |
| 5 | 🚀 ጉግል አንቲግራቪቲ (`book05_antigravity`) | 12 | What Antigravity is/install, workspace (Editor/Terminal/Browser), Agent Manager, prompting agents, Plan→Build→Verify, project from zero, debugging, files/rules (`AGENTS.md`), large projects, testing, deployment, senior capstone |
| 6 | 🤖 የአንድሮይድ ልማት (`book06_android`) | 12 | Android/Lifecycle, Studio/JDK/SDK/Emulator/USB/ADB, Kotlin basics & functions/classes, UI Views/XML/ViewBinding/Compose, State/Navigation (ViewModel/NavController), Room/DataStore, Permissions/Intents, Retrofit networking, Gradle/build/signing (APK/AAB), crash logs & release debugging, Play publishing |
| 7 | 🌐 ዌብ ዴቨሎፕመንት (`book07_web`) | 12 | Internet/DNS/HTTP, HTML5 semantic, CSS3/Flexbox/Grid/responsive, JavaScript, DOM/events, async/fetch, Git/GitHub, React/Next concepts, backend/APIs/auth/CORS, PWA/performance/security/deployment |
| 8 | 🐧 የካሊ ሊኑክስ መሰረታዊ (`book08_kali`) | 14 | OS/kernel, terminal/files, commands/pipes, permissions/root, processes/packages, networking/IP/ports, OSI/DNS/HTTP, safe VM lab/SSH, reconnaissance, Nmap scanning, Wireshark, web security, vulnerability/password basics, scripting/reporting + Error Playbook. **15-concept video map included.** Authorized labs / VM only. |

## ✨ Features

- **Two tabs per chapter only:** `📖 ሙሉ ማብራሪያ (Complete Notes)` and `🧪 የምዕራፍ ፈተና (Chapter Exam)` — hash routes `#/read/<book>/<ch>/notes|exam` (no extra summary tab)
- **Exam engine:** Applied MCQs, Scenario-based, Troubleshooting, True/False and Step-Ordering questions, each with a full explanation. ≥60% completes the chapter; best score is kept.
- **Dark-slate app shell:** deep charcoal surfaces by default with a Light/Dark toggle; left sidebar with Reading Progress (`0/98`), Home, user profile card (initials avatar + ⚙ settings shortcut) and all 8 books with per-book `done/total · %`; topbar with Search, `A-`/`A+` font controls, Print/PDF, `✓ ተመሳስሏል (Synced)` / `Local Mode` pill and account avatar
- **Collapsible sidebar (☰):** the hamburger is always visible in the topbar on desktop and mobile. On desktop it smoothly collapses/expands the sidebar (reading area takes the freed width) and the choice persists in `localStorage` (`ts_settings_v1.sidebarCollapsed`) across refreshes and chapter navigation, with scroll position preserved. On mobile it opens as a drawer over a dark backdrop, auto-closes on chapter selection/outside tap, and `Esc` closes it on any screen size (`aria-expanded`/`aria-controls` maintained)
- **Home hero:** badge, greeting/profile card, green `ቀጥል` continue button (resumes the last-read chapter), Book 1 + book-search actions, last-read line, five-stat strip (planned/prepared/completed/bookmarks/examined) and the 8-book card grid
- **Login/Signup:** Firebase Auth + Firestore sync when configured (`firebase-config.js`), otherwise Local Mode (progress in `localStorage`)
- **PWA / Offline-first:** `manifest.json` + Service Worker (`sw.js`) caches the shell and all book data — works fully offline after first load
- **Hands-on labs** in every chapter, plus the Kali Error Playbook and the 15-concept video map (Book 8)

## ▶️ Run locally

No build step. Any static server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000/#/home
```

## ☁️ Deploy (Vercel)

This repo is a static site — deploy it on Vercel with **Framework Preset: Other**,
**Build Command: (none)**, **Output Directory: `.`** (repo root). `index.html` is the entry point.
The included `vercel.json` encodes exactly this (no build, no install, output = repo root),
so importing the repo on Vercel deploys as-is. Live: https://technology-study.vercel.app

## 🔥 Firebase (optional Cloud Sync)

`firebase-config.js` ships blank (= Local Mode). To enable cloud sync:

1. [console.firebase.google.com](https://console.firebase.google.com) → create a project
2. Authentication → Sign-in method → Email/Password → Enable
3. Firestore Database → Create database (production mode)
4. Project settings → General → Add app (Web) → copy the config into `firebase-config.js`
   (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`)
5. Firestore rules (per-user own data):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/data/{docId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

With a config filled in, progress syncs to Firestore (`users/<uid>/data/progress`);
without it, everything stays in `localStorage` on the device.

## ✅ CI & Validation

GitHub Actions (`.github/workflows/ci.yml`) runs on every push/PR to `main`:

```bash
node scripts/validate.js   # 8 books / 98 chapters / 784 questions, schema + manifest + file refs
```

The validator also checks every chapter has goals/terms/sections/lab, MCQ /
scenario / troubleshooting / order exams with valid answer indexes, that
`index.html` + `sw.js` reference all data files, and the UI markers for the
dark theme, sidebar progress/profile, always-visible hamburger toggle and
its persisted collapse state, font controls, sync pill, home stats,
last-read line and the two-tab chapter view. No dependencies.

## 🗂️ Structure

```
index.html                  SPA shell (topbar, sidebar, search, themes)
css/style.css               Light/dark theme, responsive, print styles
js/app.js                   Router, sidebar, search, exams, auth, sync
js/data-gemini.js           Book 1 · js/data-docs.js        Book 2
js/data-sheets.js           Book 3 · js/data-drive.js       Book 4
js/data-antigravity.js      Book 5 · js/data-android.js     Book 6
js/data-web.js              Book 7 · js/data-kali.js        Book 8 (+ videoMap)
firebase-config.js          Optional Firebase config (blank = Local Mode)
manifest.json · sw.js       PWA manifest + offline Service Worker
icons/icon-192.png · icon-512.png
scripts/validate.js         CI validator
scripts/content_builder.py  Generator used for Books 1–5 & Android ch.06–12 (data files are static; regenerating is optional)
scripts/gen_*.py            Per-book chapter specs for the generator
.github/workflows/ci.yml    GitHub Actions CI
```

Book data schema: each `js/data-*.js` pushes `{id, no, emoji, am, en, subAm, subEn, chapters[]}`
onto `window.TS_BOOKS`; each chapter is
`{id:'ch01'…, min, am, en, intro, goals[], terms[[am,en,def]…], sections[{h,en,p[],code?,ex{mean,do,res},warn?}], lab?{t,steps[],done}, playbook?, exam[{t,q,o?,a?,steps?,why}]}`.

## 🔒 Safety note (Book 8)

Kali/security chapters are for **authorized labs and your own VMs only**
(snapshots, isolated networks). Never scan or test systems you do not own or
have explicit permission to test.
