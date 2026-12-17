// HEROS Materiaalbeheer — testversie (web-app voor iPhone en Android)
import { CONFIG } from './config.js?v=1.0.4';
import { LocalStore } from './store/local.js?v=1.0.4';
import { esc, fmtDate, fmtDateTime, fmtKg, greeting, compressImage, loadImage, STATUS_LABEL, TYPE_LABEL, CONDITION_LABEL } from './util.js?v=1.0.4';
import { normalizeSp, normalizeCode, isSpNorm, displaySp, spDigits, matchScanText, cleanUsername } from './sp.js?v=1.0.4';
import { familyOf, commonPrefix, soortParts, categoryOf, categoryName, CATEGORIES, soortFromDescription, NAMEN, normalizeNaam, parseWll, parseMeters, fmtT, fmtM, lineSoort, lineParts, parseSoort, itemMatchesLine } from './soort.js?v=1.0.4';

export const APP_VERSION = '1.0.4';
const app = document.getElementById('app');
let store;

// ---------- Iconen ----------
const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M8 4h8"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.5-2 3.4-3 5.5-3s4 1 5.5 3"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="8" width="14" height="12" rx="2"/><path d="M9 5h6"/><circle cx="12" cy="3" r="1" fill="currentColor"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  chevDown: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  keys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l10 18H2z" stroke-linejoin="round"/><path d="M12 10v5M12 18h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6a4 4 0 0 0 5 5l-8 8a2.1 2.1 0 0 1-3-3l8-8a4 4 0 0 1-2-2z"/></svg>',
  scanText: '<svg class="inl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 10h8M8 14h5"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/></svg>',
  import: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>',
};
const TYPE_ICON = { uitgifte: I.plus, retour: I.check, schademelding: I.alert, statuswijziging: I.wrench, import: I.import };

// ---------- Hulpjes ----------
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
const isAdmin = () => store.user?.role === 'admin';
const initials = (n) => n.replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^[\p{L}\d]/u.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800);
}
function notice(kind, title, text = '') {
  const icon = kind === 'ok' ? I.check : kind === 'info' ? I.info : I.alert;
  return `<div class="notice ${kind}">${icon}<div><strong>${esc(title)}</strong>${text ? esc(text) : ''}</div></div>`;
}
const statusBadge = (s) => `<span class="badge ${esc(s)}">${esc(STATUS_LABEL[s] || s)}</span>`;
const testTag = (it) => (it.is_test ? ' <span class="tag" title="Tijdelijke proefdata">PROEF</span>' : '');

function modeBar() {
  return store.mode === 'local'
    ? '<div class="modebar"><b>Lokale demo</b> — gegevens staan alleen op dit toestel en worden niet gedeeld</div>'
    : '';
}

function layout({ tab, title, back, body, wide = false }) {
  app.innerHTML = `
    <div class="shell">
      ${modeBar()}
      <header class="topbar">
        <img class="logo" src="assets/heros-logo.png" alt="Heros">
        <div class="titles"><div class="eyebrow">Materiaalbeheer</div><h1>Heros Kraanverhuur</h1></div>
        <a class="avatar-btn" href="#/profiel" aria-label="Profiel en account" title="${esc(store.user?.name || 'Profiel')}">${esc(initials(store.user?.name || '?'))}</a>
      </header>
      <div class="frame">
        <nav class="tabbar" aria-label="Hoofdmenu"><div class="tabs">
          ${[['home', 'Home', I.home], ['projecten', 'Projecten', I.clipboard], ['voorraad', 'Voorraad', I.box], ['activiteit', 'Activiteit', I.clock], ['profiel', 'Profiel', I.user]]
            .map(([r, l, ic]) => `<a href="#/${r}" class="${tab === r ? 'active' : ''}" ${tab === r ? 'aria-current="page"' : ''}>${ic}<span>${l}</span></a>`).join('')}
        </div></nav>
        <main class="${wide ? 'wide' : ''}">
          ${back ? `<button class="backbtn" data-back="${esc(back)}">${I.back} Terug</button>` : ''}
          ${title ? `<h2 class="page">${esc(title)}</h2>` : ''}
          <div id="view">${body || ''}</div>
        </main>
      </div>
    </div>`;
  const b = $('[data-back]');
  if (b) b.onclick = () => (b.dataset.back === 'history' ? history.back() : (location.hash = b.dataset.back));
  window.scrollTo(0, 0);
  return $('#view');
}

function itemCard(it, { showHolder = true, full = false } = {}) {
  return `
    <div class="card item-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div class="sp-big">${esc(displaySp(it))}</div>${statusBadge(it.status)}
      </div>
      <div class="desc"><b>${esc(itemName(it))}</b>${testTag(it)}${it.soort && it.description ? `<div class="small muted">${esc(it.description)}</div>` : ''}</div>
      <div class="kv">
        <div><span>Werklast (WLL)</span><b>${esc(fmtKg(it.wll_kg))}</b></div>
        <div><span>Laatste keuring</span><b>${esc(fmtDate(it.inspected_on))}</b></div>
        ${full ? `<div><span>Debiteur</span><b>${esc(it.debtor || '—')}</b></div>
        <div><span>Klant referentie</span><b>${esc(it.customer_ref || '—')}</b></div>` : ''}
        ${full && it.sp_original && it.sp_original !== displaySp(it) ? `<div style="grid-column:1/-1"><span>Zoals op certificaat</span><b>${esc(it.sp_original)}</b></div>` : ''}
        ${showHolder && it.status === 'uitgegeven' ? `<div style="grid-column:1/-1"><span>Uitgegeven door</span><b>${esc(it.holder_name || 'onbekend')}</b> <span class="small muted" style="display:inline">· ${esc(fmtDateTime(it.status_since))}</span></div>` : ''}
      </div>
      <p class="small muted" style="margin:12px 0 0">Keuringsdatum is ter informatie; de app beoordeelt geen keuringsstatus.</p>
    </div>`;
}

// Naam van een artikel: vaste soortnaam (bijv. "MBH-sluiting 9,5 t"), anders de omschrijving
const itemName = (i) => i.soort || i.description || 'Geen omschrijving';

// Lijstregel: naam van het artikel groot, SP-nummer (en extra info) eronder
function itemLine(i, extra = '', { noTest = false } = {}) {
  return `<div class="main"><div class="item-name">${esc(itemName(i))}</div>
    <div class="item-sub"><span class="sp">${esc(displaySp(i))}</span>${noTest ? '' : testTag(i)}${extra ? ` · ${extra}` : ''}</div></div>`;
}

function errMsg(e) { console.error(e); return e?.message || 'Er ging iets mis.'; }

// ---------- Inloggen ----------
function nextAfterLogin() { let n = ''; try { n = sessionStorage.getItem('heros.next') || ''; sessionStorage.removeItem('heros.next'); } catch {} return n || '#/home'; }
async function viewLogin(errorText = '') {
  const head = `
    <div class="login">
      <div class="brand"><img src="assets/heros-logo.png" alt="Heros"><div><div class="muted">Materiaalbeheer</div><h1 style="margin:0;font-size:1.5rem">Heros Kraanverhuur</h1></div></div>
      ${errorText ? notice('error', errorText) : ''}`;
  if (store.mode === 'local') {
    const users = await store.loginOptions();
    app.innerHTML = `${modeBar()}${head}
      <h2 class="page">Kies je demo-account</h2>
      <p class="sub">Lokale demo zonder wachtwoorden. In de gedeelde versie logt iedere medewerker in met een eigen e-mailadres en wachtwoord.</p>
      <div class="userpick">${users.map((u) => `<button data-id="${esc(u.id)}"><span class="avatar">${esc(initials(u.name))}</span><span><b>${esc(u.name)}</b><br><span class="muted small">${u.role === 'admin' ? 'Kantoor / admin' : 'Medewerker'}</span></span></button>`).join('')}</div>
    </div>`;
    $$('.userpick button').forEach((b) => (b.onclick = async () => { await store.loginDemo(b.dataset.id); location.hash = nextAfterLogin(); route(); }));
  } else {
    app.innerHTML = `${head}
      <h2 class="page">Inloggen</h2>
      <p class="sub">Log in met je eigen gebruikersnaam en wachtwoord. Wachtwoord vergeten? Vraag kantoor om een nieuw.</p>
      <form id="lf">
        <label class="field"><span>Gebruikersnaam</span><input class="input" type="text" name="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="voornaam.achternaam" required></label>
        <label class="field"><span>Wachtwoord</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn red big" type="submit">Inloggen</button>
      </form>
    </div>`;
    $('#lf').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const btn = $('#lf button'); btn.disabled = true; btn.textContent = 'Bezig…';
      try { await store.loginPassword(f.get('email'), f.get('password')); location.hash = store.mustChangePassword ? '#/wachtwoord' : nextAfterLogin(); route(); }
      catch (e) { viewLogin(errMsg(e)); }
    };
  }
}

// ---------- Startscherm ----------
function viewHome() {
  const first = store.user.name.replace(/\(.*\)/, '').trim().split(/\s+/)[0] || store.user.name;
  layout({ tab: 'home', wide: true, body: `
    <h2 class="hello">${greeting()}, ${esc(first)} <span class="hello-loc">· ${esc(store.location)}</span></h2>
    <div id="homeHand"></div>
    <div class="home-actions">
    <a class="action primary" href="#/uitgeven">
      <span class="ic">${I.plus}</span>
      <span class="tx"><strong>Materiaal uitgeven</strong><span>Scan of typ het SP-nummer</span></span>
      <span class="go">${I.chev}</span>
    </a>
    <a class="action secondary" href="#/retour">
      <span class="ic">${I.check}</span>
      <span class="tx"><strong style="color:var(--ink)">Retour melden</strong><span>Terugbrengen met foto</span><span id="mineCount" class="mine-line"></span></span>
      <span class="chev">${I.chev}</span>
    </a>
    <a class="action secondary slim" href="#/doorgeven">
      <span class="ic">${I.swap}</span>
      <span class="tx"><strong style="color:var(--ink)">Doorgeven aan collega</strong><span>Geef je spullen aan een collega mee</span></span>
      <span class="chev">${I.chev}</span>
    </a>
    </div>
    <div id="homeOffice"></div>
    <div id="homeProjects"></div>
    <div class="quick quick-row">
      <a href="#/waar"><span class="ic">${I.search}</span><span class="qt"><strong>Vind item</strong><span>Waar is het nu?</span></span></a>
      <a href="#/schade"><span class="ic">${I.alert}</span><span class="qt"><strong>Meld schade</strong><span>Apart zetten</span></span></a>
      <a href="#/voorraad"><span class="ic">${I.box}</span><span class="qt"><strong>Voorraad</strong><span>Wat is er?</span></span></a>
      <a href="#/projecten/kaart"><span class="ic">${I.pin}</span><span class="qt"><strong>Kaart</strong><span>Waar gaat wat heen</span></span></a>
    </div>
    <div id="a2hs" style="margin-top:18px"></div>` });
  a2hsBanner($('#a2hs'));
  if (isAdmin()) officeStrip($('#homeOffice'));
  store.listHandovers().then((hos) => {
    const inc = hos.filter((h) => h.to_id === store.user.id), waiting = hos.filter((h) => h.from_id === store.user.id && h.to_id !== store.user.id);
    const el = $('#homeHand'); if (!el) return;
    if (inc.length) {
      const from = [...new Set(inc.map((h) => h.from_name))];
      el.innerHTML = `<a class="hand-card" href="#/doorgeven"><span class="ic">${I.swap}<span class="ic-badge" aria-hidden="true">${inc.length}</span></span>
        <span class="tx"><strong>${from.length === 1 ? esc(from[0]) : `${from.length} collega's`} ${from.length === 1 ? 'wil' : 'willen'} ${inc.length} ${inc.length === 1 ? 'stuk' : 'stuks'} aan je doorgeven</strong><span>Tik om te bekijken en akkoord te geven</span></span><span class="chev">${I.chev}</span></a>`;
    } else if (waiting.length) {
      el.innerHTML = `<a class="hand-wait" href="#/doorgeven">${I.clock} ${waiting.length} ${waiting.length === 1 ? 'stuk wacht' : 'stuks wachten'} op akkoord van ${esc([...new Set(waiting.map((h) => h.to_name))].join(', '))} ›</a>`;
    }
  }).catch(() => {});
  Promise.all([store.listProjects({ status: 'open' }), store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: store.user.id, open: true }).catch(() => []), store.pendingDamage().catch(() => [])]).then(([list, l, lo, pend]) => {
    const pm = Object.fromEntries(list.map((p) => [p.id, p]));
    const mineItems = l.filter((x) => x.holder_id === store.user.id);
    const n = mineItems.length + lo.length;
    const late = [...mineItems.map((x) => x.project_id), ...lo.map((x) => x.project_id)].filter((pid) => pid && isLate(pm[pid])).length;
    const el = $('#mineCount'), ic = $('.action.secondary .ic');
    if (el && n) el.innerHTML = `${n} ${n === 1 ? 'artikel' : 'artikelen'} op jouw naam${late ? ` · <b class="late-text">${late} te laat</b>` : ''}`;
    if (el && pend.length) el.insertAdjacentHTML('beforeend', `<br><b class="late-text">${pend.length} schadefoto${pend.length === 1 ? '' : "'s"} nog maken</b>`);
    if (ic && n) ic.insertAdjacentHTML('beforeend', `<span class="ic-badge ${late ? 'late' : ''}" aria-hidden="true">${n}</span>`);
    const allMine = list.filter((p) => p.members.includes(store.user.id)), mine = allMine.slice(0, 3);
    const hp = $('#homeProjects'); if (!hp || !mine.length) return;
    hp.innerHTML = `<div class="home-head"><h3 class="section">Mijn projecten</h3><a href="#/projecten">Alle projecten${allMine.length > 3 ? ` (${allMine.length})` : ''} ›</a></div>
      <div class="home-proj">${mine.map((p) => projCard(p, { out: l.filter((x) => x.project_id === p.id).length })).join('')}</div>`;
  }).catch(() => {});
}

// ---------- SP-zoekstap (gedeeld door uitgifte, retour en schade) ----------
// Drie manieren om te scannen, allemaal in de app: live met de camera,
// foto maken, of foto uploaden. PaddleOCR (js/paddle.js) leest de tekst op
// het toestel; matchScanText() koppelt die aan de voorraad. Alleen bij precies
// één exacte match gaat de app door naar de controlekaart; opslaan pas na
// bevestigen. Anders: suggesties of handmatig typen.
const LIVE_OK = !!(navigator.mediaDevices?.getUserMedia) && window.isSecureContext;

function findStep(view, { stepText, onFound, compact = false, keepLive = false }) {
  let items = null, stream = null, liveOn = false, busy = false, scanId = 0, lastHit = { id: '', t: 0 };
  const getItems = async () => (items ||= await store.listItems({}));
  view.innerHTML = `
    ${stepText ? `<p class="step">${esc(stepText)}</p>` : ''}
    <div class="find-grid">
      <div class="card scan-card">
        <div class="scan-btns">
          <button type="button" class="btn red scan-big" id="liveBtn">${I.scanText}<span><b>Scan met camera</b><small>Richt op het SP-nummer</small></span></button>
          <div class="scan-row scan-alt">
            <label class="btn ghost" for="camInput">${I.camera} Foto maken</label>
            <label class="btn ghost" for="fileInput">${I.upload} Foto kiezen</label>
          </div>
        </div>
        <input id="camInput" class="sr-only" type="file" accept="image/*" capture="environment">
        <input id="fileInput" class="sr-only" type="file" accept="image/*">
        <div id="liveBox" class="live" hidden>
          <video id="liveVideo" playsinline muted autoplay></video>
          <div class="live-frame"><span>Houd het SP-nummer in het kader</span></div>
        </div>
        <button type="button" class="btn outline-red" id="liveStop" hidden>■ Stoppen met scannen</button>
        <div id="scanStatus"></div>
        <div id="scanResult"></div>
      </div>
      <div>
        <div class="or">of typ de cijfers</div>
        <form id="spf" autocomplete="off">
          <label class="field"><span>SP-nummer</span>
            <div class="sp-input"><span class="prefix">SP</span><input id="spInput" class="input sp" name="sp" inputmode="numeric" pattern="[0-9]*" enterkeyhint="search" spellcheck="false" placeholder="02553" aria-label="Cijfers van het SP-nummer"></div>
          </label>
          <p class="small muted" id="spHelp" style="margin:-6px 0 12px">Nullen vooraan meetypen, bijv. 02553.</p>
          <button type="button" class="linkbtn code-toggle" id="codeMode">Geen SP-nummer? Typ een andere code</button>
          <div id="typeResult"></div>
          <button class="btn outline-red big" type="submit">${I.search} Zoek</button>
        </form>
      </div>
    </div>`;
  const statusEl = $('#scanStatus', view), out = $('#scanResult', view);
  const spInput = $('#spInput', view), typeOut = $('#typeResult', view);
  const setStatus = (msg) => {
    statusEl.innerHTML = msg ? `<div class="notice info scan-busy"><span class="spinner"></span><div><strong>${esc(msg)}</strong></div>${liveOn ? '' : '<button type="button" class="btn ghost small" data-cancel>Stoppen</button>'}</div>` : '';
    const c = $('[data-cancel]', statusEl); if (c) c.onclick = cancelScan;
  };
  // Elke scan krijgt een nummer; stoppen = nummer ophogen, lopende herkenning breekt dan af.
  function cancelScan() {
    scanId++; busy = false; stopLive(); setStatus('');
    out.innerHTML = notice('info', 'Scannen gestopt.', ' Scan opnieuw of typ het nummer.');
  }

  const suggestionList = (list) => `<div class="suggest">${list.map((it) => `
      <button type="button" data-pick="${esc(it.id)}"><b>${esc(displaySp(it))}</b><span>${esc(it.description || '')} · ${esc(fmtKg(it.wll_kg))}</span></button>`).join('')}</div>`;
  const bindPicks = (root, list, extra = {}) => $$('[data-pick]', root).forEach((b) => (b.onclick = () => {
    stopLive();
    const it = list.find((x) => x.id === b.dataset.pick);
    onFound(it, { scanned: true, picked: true, read: displaySp(it), ...extra });
  }));

  // Welke regel leverde de match op? Die uitsnede tonen we ter controle.
  const cropFor = (lines, item) => {
    const d = spDigits(item.sp_norm);
    const l = lines.find((x) => x.text.replace(/\D/g, '').includes(d));
    try { return l?.crop?.toDataURL('image/jpeg', 0.85) || null; } catch { return null; }
  };

  const handleResult = async (lines, { final }) => {
    const inv = await getItems();
    const text = lines.map((l) => l.text).join('\n');
    const r = matchScanText(text, inv);
    if (r.status === 'match') {
      // Telronde: camera blijft aan, hetzelfde nummer telt pas na 4 s opnieuw
      if (keepLive && liveOn) {
        const now = Date.now();
        if (r.item.id !== lastHit.id || now - lastHit.t > 4000) { out.innerHTML = ''; onFound(r.item, { scanned: true, live: true, read: displaySp(r.item) }); }
        lastHit = { id: r.item.id, t: now };
        return 'kept';
      }
      stopLive(); setStatus('');
      onFound(r.item, { scanned: true, read: displaySp(r.item), crop: cropFor(lines, r.item) });
      return true;
    }
    if (!final) return false;
    setStatus('');
    if (r.status === 'multiple') {
      out.innerHTML = notice('warn', 'Meerdere artikelen herkend.', ' Kies het juiste nummer. Er wordt niets vanzelf gekozen.') + suggestionList(r.suggestions);
    } else if (r.status === 'near') {
      out.innerHTML = notice('warn', 'Geen exacte match.', ' Bedoel je een van deze? Vergelijk met de tag, of typ het nummer.') + suggestionList(r.suggestions);
    } else {
      const best = r.tokens.find((t) => t.prefixed);
      if (best) spInput.value = best.digits;
      out.innerHTML = notice('error', best ? `Gelezen: SP${best.digits} — staat niet in de voorraad.` : 'Geen SP-nummer herkend.',
        best ? ' Controleer de cijfers in het typveld en tik op Zoek artikel.' : ' Probeer opnieuw van dichterbij, met het nummer recht in beeld, of typ het nummer.');
    }
    bindPicks(out, r.suggestions);
    return false;
  };

  // ---- Foto maken / uploaden ----
  const onPhoto = async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file || busy) return;
    stopLive(); busy = true; out.innerHTML = '';
    const my = ++scanId, cancelled = () => my !== scanId;
    const status = (m) => { if (!cancelled()) setStatus(m); };
    try {
      const { readText, toCanvas } = await import('./paddle.js?v=1.0.4');
      const img = await loadImage(file);
      const canvas = toCanvas(img, 1600);
      const inv = await getItems();
      const stop = (lines) => matchScanText(lines.map((l) => l.text).join('\n'), inv).status === 'match';
      // Pass 1: snel (3 draaiingen). Pass 2 alleen als nodig: contrastversterkt + hogere resolutie.
      let res = await readText(canvas, { rotations: [0, 90, 270], maxSide: 960, enhanceToo: false, onStatus: status, stop, cancelled });
      if (!stop(res.lines)) {
        const msg = 'Nummer nog niet gevonden, nauwkeuriger zoeken…';
        status(msg);
        const res2 = await readText(canvas, { rotations: [0, 90, 270], maxSide: 1280, enhanceOnly: true, onStatus: () => status(msg), stop, cancelled });
        res = { lines: res.lines.concat(res2.lines) };
      }
      if (cancelled()) return;
      await handleResult(res.lines, { final: true });
    } catch (e) {
      if (cancelled() || e?.cancelled) return;
      setStatus(''); out.innerHTML = notice('error', 'Scannen lukte niet.', ' ' + errMsg(e) + ' Typ het nummer in.');
    } finally { busy = false; }
  };
  $('#camInput', view).onchange = onPhoto;
  $('#fileInput', view).onchange = onPhoto;

  // ---- Live scannen ----
  function stopLive() {
    liveOn = false;
    stream?.getTracks().forEach((t) => t.stop()); stream = null;
    const box = $('#liveBox', view); if (box) box.hidden = true;
    const btn = $('#liveBtn', view); if (btn) btn.hidden = false;
    const st = $('#liveStop', view); if (st) st.hidden = true;
  }
  $('#liveStop', view).onclick = cancelScan;
  $('#liveBtn', view).onclick = async () => {
    out.innerHTML = '';
    if (!LIVE_OK) {
      out.innerHTML = notice('warn', 'Live scannen werkt alleen via een beveiligde (https) verbinding.', ` Open de app via het https-adres uit het startscript, of gebruik "Foto maken".`);
      return;
    }
    const my = ++scanId, cancelled = () => my !== scanId || (stream && !liveOn);
    const status = (m) => { if (my === scanId) setStatus(m); };
    try {
      const { readText, loadEngine } = await import('./paddle.js?v=1.0.4');
      await loadEngine(status);
      if (my !== scanId) return;
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (my !== scanId) { stream.getTracks().forEach((t) => t.stop()); stream = null; return; }
      const video = $('#liveVideo', view);
      video.srcObject = stream; await video.play();
      $('#liveBox', view).hidden = false; $('#liveBtn', view).hidden = true; $('#liveStop', view).hidden = false;
      liveOn = true;
      const inv = await getItems();
      let n = 0, seen = [];
      status('Zoeken… houd het nummer stil in het kader');
      while (liveOn && document.body.contains(video)) {
        // Uitsnede = het kader (midden, 86% breed, 34% hoog van het beeld)
        const vw = video.videoWidth, vh = video.videoHeight;
        if (!vw) { await new Promise((r) => setTimeout(r, 200)); continue; }
        const fw = vw * 0.86, fh = vh * 0.34;
        const c = document.createElement('canvas');
        const s = Math.min(1, 1280 / fw);
        c.width = fw * s; c.height = fh * s;
        c.getContext('2d').drawImage(video, (vw - fw) / 2, (vh - fh) / 2, fw, fh, 0, 0, c.width, c.height);
        const rot = [0, 0, 90, 270][n % 4]; n++;
        const res = await readText(c, { rotations: [rot], enhanceToo: n % 2 === 0, maxSide: 960, cancelled }).catch((e) => { if (e?.cancelled) return null; throw e; });
        if (!res || cancelled()) break;
        if (!liveOn) break;
        seen = seen.concat(res.lines).slice(-40);
        const hr = await handleResult(res.lines, { final: false });
        if (hr === 'kept') { seen = []; await new Promise((r) => setTimeout(r, 500)); continue; }
        if (hr) return;
        const r = matchScanText(seen.map((l) => l.text).join('\n'), inv);
        if (r.status === 'multiple' || r.status === 'near') {
          out.innerHTML = notice('warn', 'Mogelijk gevonden — tik om te kiezen, of blijf scannen.', '') + suggestionList(r.suggestions);
          bindPicks(out, r.suggestions);
        }
      }
    } catch (e) {
      if (e?.cancelled) return;
      stopLive(); setStatus('');
      out.innerHTML = notice('error', 'Camera kon niet starten.', ' ' + (e.name === 'NotAllowedError' ? 'Geef de browser toegang tot de camera.' : errMsg(e)) + ' Je kunt ook "Foto maken" gebruiken.');
    }
  };
  // Camera uit als de gebruiker weg navigeert
  window.addEventListener('hashchange', () => { scanId++; stopLive(); }, { once: true });

  // ---- Typen ----
  let codeMode = false;
  const prefixEl = $('.sp-input .prefix', view);
  $('#codeMode', view).onclick = () => {
    codeMode = !codeMode; spInput.value = ''; typeOut.innerHTML = '';
    prefixEl.hidden = codeMode;
    spInput.setAttribute('inputmode', codeMode ? 'text' : 'numeric');
    if (codeMode) { spInput.removeAttribute('pattern'); spInput.setAttribute('autocapitalize', 'characters'); } else spInput.setAttribute('pattern', '[0-9]*');
    spInput.placeholder = codeMode ? 'Bijv. AB 719-720' : '02553';
    spInput.setAttribute('aria-label', codeMode ? 'Code van het artikel' : 'Cijfers van het SP-nummer');
    $('label.field > span', $('#spf', view)).textContent = codeMode ? 'Andere code' : 'SP-nummer';
    $('#spHelp', view).textContent = codeMode ? 'Letters en cijfers zoals op het label; spaties en streepjes mogen.' : 'Nullen vooraan meetypen, bijv. 02553.';
    $('#codeMode', view).textContent = codeMode ? 'Toch een SP-nummer? Terug naar SP' : 'Geen SP-nummer? Typ een andere code';
    const orEl = $('.or', view); if (orEl) orEl.textContent = codeMode ? 'of typ de code' : 'of typ de cijfers';
    spInput.focus();
  };
  spInput.oninput = (e) => { if (codeMode) return; const c = spDigits(e.target.value); if (c !== e.target.value) e.target.value = c; };
  const findCode = async () => {
    const raw = spInput.value.trim(), norm = normalizeCode(raw);
    if (!norm) { typeOut.innerHTML = notice('error', 'Typ de code van het artikel.'); return; }
    const all = await getItems();
    const exact = all.find((i) => i.sp_norm === norm) || (/^\d+$/.test(norm) ? all.find((i) => i.sp_norm === 'SP' + norm) : null);
    if (exact) { stopLive(); return onFound(exact, { scanned: false }); }
    // Geen exacte code: alleen suggesties tonen, nooit zelf kiezen
    const sugg = all.filter((i) => !isSpNorm(i.sp_norm) && i.sp_norm.includes(norm)).slice(0, 6);
    typeOut.innerHTML = notice('error', `Geen artikel met code ${raw}.`, ' Controleer de code. Er is niets geregistreerd.')
      + (sugg.length ? `<p class="small muted" style="margin:0 0 6px">Bedoel je misschien:</p>${suggestionList(sugg)}` : '');
    bindPicks(typeOut, sugg, { picked: true });
  };
  $('#spf', view).onsubmit = async (ev) => {
    ev.preventDefault();
    if (codeMode) { try { return await findCode(); } catch (e) { typeOut.innerHTML = notice('error', 'Zoeken mislukt.', ' ' + errMsg(e)); return; } }
    const digits = spDigits(spInput.value);
    if (!digits) { typeOut.innerHTML = notice('error', 'Typ de cijfers van het SP-nummer.'); return; }
    try {
      const item = await store.findBySp('SP' + digits);
      if (item) { stopLive(); return onFound(item, { scanned: false }); }
      const r = matchScanText(digits, await getItems());
      typeOut.innerHTML = notice('error', `Geen artikel gevonden voor SP${digits}.`, ' Controleer de cijfers (ook de nullen vooraan). Er is niets geregistreerd.')
        + (r.suggestions.length ? `<p class="small muted" style="margin:0 0 6px">Bedoel je misschien:</p>${suggestionList(r.suggestions)}` : '');
      bindPicks(typeOut, r.suggestions, { picked: true });
    } catch (e) { typeOut.innerHTML = notice('error', 'Zoeken mislukt.', ' ' + errMsg(e)); }
  };
}
function scanNote(meta) {
  if (!meta?.scanned) return '';
  return `<div class="notice warn">${I.alert}<div><strong>${meta.picked ? 'Gekozen' : 'Gescand'}: ${esc(meta.read)}</strong>Vergelijk het nummer met de tag. Klopt het niet? Tik op "Ander nummer".
    ${meta.crop ? `<img class="scan-crop" src="${meta.crop}" alt="Uitsnede van het gescande nummer">` : ''}</div></div>`;
}

function photoStep(st, view, label) {
  return `
    ${st.photoUrl
      ? `<img class="photo-preview" src="${st.photoUrl}" alt="Gemaakte foto"><label class="btn ghost" for="photoInput" style="margin-top:10px">${I.camera} Nieuwe foto maken</label>`
      : `<label class="photo-btn" for="photoInput">${I.camera}${esc(label)}<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
    <input id="photoInput" class="sr-only" type="file" accept="image/*" capture="environment">`;
}
function bindPhoto(st, view, render) {
  $('#photoInput', view).onchange = async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      st.photoBlob = await compressImage(f);
      st.photoUrl && URL.revokeObjectURL(st.photoUrl);
      st.photoUrl = URL.createObjectURL(st.photoBlob);
      st.error = '';
    } catch (e) { st.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
    render();
  };
}

// ---------- Uitgifte ----------
// Scanmandje: meerdere artikelen achter elkaar scannen en in één keer uitgeven.
let basket = [];
const basketHas = (id) => basket.some((b) => b.item.id === id);
function basketCard() {
  if (!basket.length) return '';
  return `<div class="card basket" id="basket">
    <div class="basket-head"><span class="basket-ic">${I.box}<b>${basket.length}</b></span><span><b>In je mandje</b><span class="muted small">Scan het volgende artikel, of geef alles uit</span></span></div>
    <div class="basket-list">${basket.map((b, k) => `<div class="basket-row"><span class="main"><span class="item-name">${esc(itemName(b.item))}</span><span class="who-code">${esc(displaySp(b.item))}</span></span><button type="button" class="basket-x" data-rm="${k}" aria-label="Uit mandje halen">×</button></div>`).join('')}</div>
    <button class="btn red big" id="bIssue">${I.check} ${basket.length === 1 ? 'Dit artikel' : `Alle ${basket.length}`} uitgeven</button>
  </div>`;
}
function viewIssue() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Materiaal uitgeven' });
  findStep(view, {
    stepText: basket.length ? 'Scan het volgende artikel voor je mandje' : 'Stap 1 van 2 — Zoek het artikel op SP-nummer',
    onFound: (item, meta) => confirmIssue(view, item, meta),
  });
  view.insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost photo-only" id="photoOnly">${I.camera}<span><b>Geen nummer? Alleen foto</b><small>Foto + beschrijving van wat je meeneemt</small></span></button>`);
  $('#photoOnly', view).onclick = () => looseForm(view, null, null, { kind: 'foto', onBack: () => viewIssue(), onDone: (rec) => { done(view, { ok: true, title: 'Meegenomen met foto', item: null, lines: [`${rec.description}${rec.qty > 1 ? ' × ' + rec.qty : ''} staat nu op naam van ${rec.issued_by_name}.`, 'De foto is bewaard. Kantoor kan later het SP-nummer koppelen.', `${fmtDateTime(rec.issued_at)} · ${rec.location}`], again: '#/uitgeven', againText: basket.length ? 'Terug naar mandje' : 'Nog iets uitgeven' }); if (basket.length) $('a.btn.red', view).onclick = (e) => { e.preventDefault(); viewIssue(); }; } });
  if (basket.length) {
    view.insertAdjacentHTML('afterbegin', basketCard());
    $$('[data-rm]', view).forEach((b) => (b.onclick = () => { basket.splice(+b.dataset.rm, 1); viewIssue(); }));
    $('#bIssue', view).onclick = () => issueBasket(view);
    return;
  }
  // Hint: gaat het mee voor een project? Dan is inpakken via het project handiger (telt mee op de paklijst).
  store.listProjects({ status: 'open' }).then((list) => {
    const mine = list.filter((p) => p.members.includes(store.user.id)).slice(0, 2);
    if (!mine.length || !$('#spf', view) || basket.length) return;
    view.insertAdjacentHTML('afterbegin', `<div class="proj-hint">${I.clipboard}<span>Gaat het mee voor een klus? Pak het in via het project, dan telt het mee op de paklijst.</span>
      <span class="ph-links">${mine.map((p) => `<a class="btn ghost small" href="#/project/${esc(p.id)}">${esc(p.name)} ›</a>`).join('')}</span></div>`);
  }).catch(() => {});
}
async function issueBasket(view) {
  const list = basket.slice(), ok = [], bad = [];
  view.innerHTML = `<div class="card empty"><span class="spinner"></span> <span id="bProg">Uitgeven 0 van ${list.length}…</span></div>`;
  for (const [k, b] of list.entries()) {
    const pr = $('#bProg', view); if (pr) pr.textContent = `Uitgeven ${k + 1} van ${list.length}…`;
    try { const { item } = await store.issueItem(b.item.id); ok.push(item); }
    catch (e) { bad.push({ item: b.item, msg: errMsg(e) }); }
  }
  basket = bad.map((x) => ({ item: x.item }));
  view.innerHTML = `
    <div class="success">
      <div class="big-ic ${bad.length ? 'warn' : 'ok'}">${bad.length ? I.alert : I.check}</div>
      <h2>${ok.length} ${ok.length === 1 ? 'artikel' : 'artikelen'} uitgegeven</h2>
      <p class="muted" style="margin:4px 0">Staat nu op naam van ${esc(store.user.name)} · ${esc(fmtDateTime(new Date().toISOString()))}</p>
    </div>
    ${bad.length ? notice('error', `${bad.length} niet uitgegeven`, ' ' + bad.map((x) => `${displaySp(x.item)}: ${x.msg}`).join(' · ') + ' Ze staan nog in je mandje.') : ''}
    ${ok.length ? `<div class="list">${ok.map((i) => `<a href="#/item/${esc(i.id)}">${itemLine(i, esc(fmtKg(i.wll_kg)))}</a>`).join('')}</div>` : ''}
    <div style="margin-top:18px">
      ${bad.length ? `<button class="btn red big" id="bBack">Terug naar mandje</button>` : `<a class="btn red big" href="#/uitgeven">Nog iets uitgeven</a>`}
      <a class="btn ghost" href="#/home">Naar start</a>
    </div>`;
  const bb = $('#bBack', view); if (bb) bb.onclick = () => viewIssue();
  const a = $('a.btn.red', view); if (a) a.onclick = (e) => { e.preventDefault(); basket = []; location.hash === '#/uitgeven' ? route() : (location.hash = '#/uitgeven'); };
}
// Overnemen van een collega: artikel staat op iemand anders' naam en gaat nu met jou mee
function takeOverBlock(item) {
  if (item.status !== 'uitgegeven' || item.holder_id === store.user.id) return '';
  return `${notice('warn', `Staat op naam van ${item.holder_name || 'een collega'}.`, ` Sinds ${fmtDateTime(item.status_since)}. Neem je het over? Dan komt het op jouw naam, zonder eerst retour te melden.`)}
    <label class="confirm-line"><input type="checkbox" id="toCheck"> Ik neem dit over van ${esc(item.holder_name || 'deze collega')}</label>
    <button id="takeOver" class="btn outline-red big" disabled>Overnemen van ${esc(item.holder_name || 'collega')}</button><div id="toErr"></div>`;
}
function bindTakeOver(view, item, projectId, onDone) {
  const c = $('#toCheck', view), b = $('#takeOver', view); if (!c || !b) return;
  c.onchange = () => (b.disabled = !c.checked);
  b.onclick = async () => {
    b.disabled = true;
    try { onDone(await store.takeOverItem(item.id, { projectId })); }
    catch (e) { $('#toErr', view).innerHTML = notice('error', 'Niet overgenomen.', ' ' + errMsg(e)); b.disabled = false; }
  };
}
function confirmIssue(view, item, meta) {
  let error = '', busy = false;
  const render = () => {
    const blocked = item.status !== 'beschikbaar', inBasket = basketHas(item.id);
    view.innerHTML = `
      <p class="step">Stap 2 van 2 — Controleer en bevestig</p>
      ${scanNote(meta)}
      ${itemCard(item)}
      ${item.status === 'uitgegeven' && item.holder_id === store.user.id ? notice('info', 'Dit artikel staat al op jouw naam.', '') : ''}
      ${takeOverBlock(item)}
      ${item.status === 'quarantaine' ? notice('error', 'In quarantaine — niet uitleenbaar.', ' Kantoor moet het artikel eerst controleren en vrijgeven.') : ''}
      ${error}
      <div class="card" style="margin-top:14px"><div class="kv">
        <div><span>Medewerker</span><b>${esc(store.user.name)}</b></div>
        <div><span>Locatie</span><b>${esc(store.location)}</b></div>
      </div></div>
      ${inBasket ? notice('info', 'Dit artikel zit al in je mandje.', '') : ''}
      <div style="margin-top:18px">
        ${inBasket ? '' : `<button id="ok" class="btn red big" ${blocked || busy ? 'disabled' : ''}>${busy ? '<span class="spinner"></span> Registreren…' : basket.length ? `${I.check} Toevoegen en alle ${basket.length + 1} uitgeven` : `${I.check} Uitgifte bevestigen`}</button>
        ${blocked || busy ? '' : `<button id="toBasket" class="btn outline-red">${I.plus} In mandje, nog een scannen</button>`}`}
        <button id="other" class="btn ghost">${basket.length ? 'Terug naar mandje' : 'Ander nummer'}</button>
      </div>`;
    $('#other', view).onclick = () => viewIssue();
    const tb = $('#toBasket', view); if (tb) tb.onclick = () => { basket.push({ item }); viewIssue(); };
    bindTakeOver(view, item, null, async (r) => done(view, { ok: true, title: 'Overgenomen', item: r.item, lines: [`${displaySp(r.item)} staat nu op jouw naam (was ${item.holder_name || 'onbekend'}).`, `${fmtDateTime(r.tx.created_at)} · ${r.tx.location}`], again: '#/uitgeven', againText: 'Nog een artikel uitgeven' }));
    const okBtn = $('#ok', view); if (okBtn) okBtn.onclick = async () => {
      if (basket.length) { basket.push({ item }); return issueBasket(view); }
      busy = true; error = ''; render();
      try {
        const { tx, item: upd } = await store.issueItem(item.id);
        done(view, { ok: true, title: 'Uitgegeven', item: upd, lines: [`${displaySp(upd)} staat nu op naam van ${tx.user_name}.`, `${fmtDateTime(tx.created_at)} · ${tx.location}`], again: '#/uitgeven', againText: 'Nog een artikel uitgeven' });
      } catch (e) {
        busy = false; error = notice('error', 'Uitgifte niet geregistreerd.', ' ' + errMsg(e));
        item = (await store.getItem(item.id)) || item; render();
      }
    };
  };
  render();
}

function done(view, { ok, title, item, lines, again, againText }) {
  view.innerHTML = `
    <div class="success">
      <div class="big-ic ${ok ? 'ok' : 'warn'}">${ok ? I.check : I.alert}</div>
      <h2>${esc(title)}</h2>
      ${lines.map((l) => `<p class="muted" style="margin:4px 0">${esc(l)}</p>`).join('')}
    </div>
    ${item ? itemCard(item, { showHolder: false }) : ''}
    <div style="margin-top:18px">
      <a class="btn red big" href="${again}">${esc(againText)}</a>
      <a class="btn ghost" href="#/home">Naar start</a>
    </div>`;
  if (again === location.hash) $('a.btn.red', view).onclick = (e) => { e.preventDefault(); route(); };
}

// ---------- Retour ----------
// "Mijn meegenomen artikelen", gegroepeerd per project (en "Los").
// Kies een heel project of losse stuks; daarna "Alles met 1 foto" of "Per stuk".
// Bij 1 foto: kapotte stuks aanvinken; die gaan in quarantaine en krijgen achteraf een eigen schadefoto.
const entryName = (e) => (e.item ? `${itemName(e.item)} (${displaySp(e.item)})` : e.loose.description);
const entryKey = (e) => (e.item ? 'I:' + e.item.id : 'L:' + e.loose.id);
const entryProject = (e) => (e.item ? e.item.project_id : e.loose.project_id) || '';
const LATE_DAYS = 3;
function isLate(p) {
  const d = p?.ends_on || p?.starts_on;
  if (!d || p.status !== 'open') return false;
  const lim = new Date(d + 'T23:59:59'); lim.setDate(lim.getDate() + LATE_DAYS);
  return Date.now() > lim.getTime();
}
const lateTag = () => '<span class="late-tag">Te laat terug</span>';
async function projectMap() { try { return Object.fromEntries((await store.listProjects()).map((p) => [p.id, p])); } catch { return {}; } }

const waitTag = (e) => (e.ho ? ` <span class="wait-tag">Wacht op akkoord van ${esc(e.ho.to_name)}</span>` : '');
function pickerRow(e, key) {
  if (e.item) return `<label class="row"><input type="checkbox" data-sel="${esc(key)}">${itemLine(e.item, `${esc(fmtKg(e.item.wll_kg))} · uitgegeven ${esc(fmtDate(e.item.status_since))}${e.item.holder_id !== store.user.id ? ` · ${esc(e.item.holder_name || '')}` : ''}${waitTag(e)}`)}</label>`;
  const l = e.loose;
  return `<label class="row"><input type="checkbox" data-sel="${esc(key)}">
    <div class="main"><div class="item-name">${esc(l.description)}${l.qty > 1 ? ` <span class="muted">× ${l.qty}</span>` : ''}</div>
    <div class="item-sub">${l.kind === 'krat' ? 'Krat' : l.kind === 'foto' ? 'Alleen foto' : 'Los meegenomen'} · ${esc(fmtDate(l.issued_at))}${l.issued_by !== store.user.id ? ` · ${esc(l.issued_by_name)}` : ''}${waitTag(e)}</div></div>
    <span class="thumb-sm" data-lphoto="${esc(l.photo_path)}"></span></label>`;
}

async function returnPicker(view, { entries, emptyText, backTo, projects = null, mode = 'return', preselect = mode === 'handover' }) {
  if (!entries.length) { view.innerHTML = `<div class="card empty">${esc(emptyText)}</div>`; return; }
  const pm = projects || await projectMap();
  const sel = new Set();
  const groups = new Map();
  entries.forEach((e) => { const k = pm[entryProject(e)] ? entryProject(e) : ''; (groups.get(k) || groups.set(k, []).get(k)).push(e); });
  const order = [...groups.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : (pm[a].starts_on || '').localeCompare(pm[b].starts_on || '')));
  view.innerHTML = `
    ${order.map((g, gi) => { const p = pm[g]; const list = groups.get(g); return `
      <div class="ret-group ${p ? 'is-proj' : 'is-los'}">
        <label class="ret-ghead"><input type="checkbox" data-gsel="${gi}">
          <span class="rg-ic">${p ? I.clipboard : I.box}</span>
          <span class="main"><span class="rg-eyebrow">${p ? 'Project' : 'Zonder project'}</span><span class="item-name">${p ? esc(p.name) : 'Losse items'}</span>
          <span class="item-sub">${list.length} stuk${list.length === 1 ? '' : 's'}${p ? ` · ${esc(fmtDay(p.starts_on))}${p.werkbon ? ` · werkbon ${esc(p.werkbon)}` : ''}` : ' · niet aan een klus gekoppeld'}</span></span>
          ${p && isLate(p) ? lateTag() : ''}</label>
        <div class="list checklist" data-g="${gi}">${list.map((e) => pickerRow(e, entryKey(e))).join('')}</div>
      </div>`; }).join('')}
    <div class="row-actions"><button type="button" class="btn ghost small" id="selAll">${mode === 'handover' ? 'Alles uit/aan' : 'Alles selecteren'}</button></div>
    ${mode === 'return' ? `<button id="goReturn" class="btn red big" disabled>${I.check} Retour melden</button>
    <button id="goHand" class="btn outline-red" disabled>${I.swap} Doorgeven aan collega</button>` : `<button id="goHand" class="btn red big" disabled>${I.swap} Doorgeven aan collega</button>`}`;
  bindLoosePhotos(view);
  const go = $('#goReturn', view), gh = $('#goHand', view);
  const sync = () => {
    if (go) { go.disabled = !sel.size; go.innerHTML = `${I.check} Retour melden${sel.size ? ` (${sel.size})` : ''}`; }
    gh.disabled = !sel.size; gh.innerHTML = `${I.swap} Doorgeven aan collega${sel.size ? ` (${sel.size})` : ''}`;
    order.forEach((g, gi) => { const c = $(`[data-gsel="${gi}"]`, view), keys = groups.get(g).map(entryKey), n = keys.filter((k) => sel.has(k)).length; c.checked = n === keys.length; c.indeterminate = n > 0 && n < keys.length; });
  };
  const setKey = (k, on) => { on ? sel.add(k) : sel.delete(k); const c = $(`[data-sel="${CSS.escape(k)}"]`, view); if (c) c.checked = on; };
  $$('[data-sel]', view).forEach((c) => (c.onchange = () => { setKey(c.dataset.sel, c.checked); sync(); }));
  $$('[data-gsel]', view).forEach((c) => (c.onchange = () => { groups.get(order[+c.dataset.gsel]).forEach((e) => setKey(entryKey(e), c.checked)); sync(); }));
  $('#selAll', view).onclick = () => { const on = sel.size !== entries.length; entries.forEach((e) => setKey(entryKey(e), on)); sync(); };
  const root = view.closest('#view') || view;
  if (go) go.onclick = () => {
    const chosen = entries.filter((e) => sel.has(entryKey(e)));
    if (chosen.length === 1) return returnBatch(root, chosen, { backTo });
    chooseReturnMode(root, chosen, { backTo });
  };
  gh.onclick = () => handoverForm(root, entries.filter((e) => sel.has(entryKey(e))), { backTo });
  if (preselect) { entries.forEach((e) => setKey(entryKey(e), true)); sync(); }
}

function chooseReturnMode(view, entries, { backTo }) {
  view.innerHTML = `
    <p class="step">${entries.length} stuks terugbrengen. Hoe wil je inleveren?</p>
    <button class="mode-card rec" id="mGroup">${I.camera}<span><strong>Alles met 1 foto</strong><small>Eén foto van alles samen, bijvoorbeeld de open krat. Is er iets kapot? Dat vink je aan en fotografeer je apart.</small></span></button>
    <button class="mode-card" id="mEach">${I.check}<span><strong>Per stuk</strong><small>Eigen foto en staat per artikel.</small></span></button>
    <div class="small muted" style="margin:10px 2px">${entries.map((e) => esc(entryName(e))).join(' · ')}</div>
    <button class="btn ghost" id="back">Terug</button>`;
  $('#mGroup', view).onclick = () => returnGroup(view, entries, { backTo });
  $('#mEach', view).onclick = () => returnBatch(view, entries, { backTo });
  $('#back', view).onclick = () => (location.hash === backTo ? route() : (location.hash = backTo));
}

function returnGroup(view, entries, { backTo }) {
  const st = { photoBlob: null, photoUrl: null, anyDamage: null, dmg: new Map(), busy: false, progress: '', error: '' };
  const back = () => (location.hash === backTo ? route() : (location.hash = backTo));
  const render = () => {
    const damaged = [...st.dmg.keys()];
    const ready = st.photoBlob && (st.anyDamage === false || (st.anyDamage === true && damaged.length)) && !st.busy;
    view.innerHTML = `
      <p class="step">Maak één foto van alles samen (bijvoorbeeld de open krat).</p>
      ${st.photoUrl ? `<img class="photo-preview" src="${st.photoUrl}" alt="Foto"><label class="btn ghost" for="gp" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
        : `<label class="photo-btn" for="gp">${I.camera}Foto van alles samen<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
      <input id="gp" class="sr-only" type="file" accept="image/*" capture="environment">
      <p class="label" style="margin-top:18px;font-weight:600;color:var(--ink)">Is er iets kapot of twijfel?</p>
      <div class="yn"><button type="button" data-yn="0" class="${st.anyDamage === false ? 'sel' : ''}">Nee, alles in orde</button><button type="button" data-yn="1" class="${st.anyDamage === true ? 'sel' : ''}">Ja, 1 of meer</button></div>
      ${st.anyDamage === true ? `<p class="small muted" style="margin:12px 2px 6px">Tik aan wat kapot is of twijfel. De rest gaat als "in orde" terug.</p>
        <div class="list dmg-list">${entries.map((e) => { const k = entryKey(e), d = st.dmg.get(k); return `
          <div class="row dmg-row ${d ? 'on' : ''}"><div class="main"><div class="item-name">${esc(entryName(e))}</div></div>
            <div class="seg"><button type="button" data-d="${esc(k)}:" class="${!d ? 'sel' : ''}">In orde</button><button type="button" data-d="${esc(k)}:beschadigd" class="${d === 'beschadigd' ? 'sel bad' : ''}">Kapot</button><button type="button" data-d="${esc(k)}:twijfel" class="${d === 'twijfel' ? 'sel bad' : ''}">Twijfel</button></div></div>`; }).join('')}</div>
        ${damaged.length ? notice('info', `${damaged.length} stuk${damaged.length === 1 ? '' : 's'} naar quarantaine.`, ' Na het bevestigen maak je daar een eigen foto van.') : ''}` : ''}
      ${st.error}
      ${st.busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(st.progress)}</strong></div></div>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Retour bevestigen (${entries.length})</button>
      <button id="cancel" class="btn ghost" ${st.busy ? 'disabled' : ''}>Annuleren</button>`;
    $('#gp', view).onchange = async (ev) => {
      const f = ev.target.files?.[0]; if (!f) return;
      try { st.photoBlob = await compressImage(f); st.photoUrl && URL.revokeObjectURL(st.photoUrl); st.photoUrl = URL.createObjectURL(st.photoBlob); st.error = ''; }
      catch (e) { st.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    };
    $$('[data-yn]', view).forEach((b) => (b.onclick = () => { st.anyDamage = b.dataset.yn === '1'; if (!st.anyDamage) st.dmg.clear(); render(); }));
    $$('[data-d]', view).forEach((b) => (b.onclick = () => { const i = b.dataset.d.lastIndexOf(':'); const k = b.dataset.d.slice(0, i), v = b.dataset.d.slice(i + 1); v ? st.dmg.set(k, v) : st.dmg.delete(k); render(); }));
    $('#cancel', view).onclick = back;
    $('#ok', view).onclick = async () => {
      st.busy = true; st.error = ''; st.progress = 'Foto uploaden…'; render();
      let path;
      try { path = await store.uploadPhoto(st.photoBlob, (m) => { st.progress = m; render(); }); }
      catch (e) { st.busy = false; st.error = notice('error', 'Foto niet opgeslagen. Er is niets geregistreerd.', ' ' + errMsg(e)); return render(); }
      const results = [];
      for (const e of entries) {
        const k = entryKey(e), condition = st.dmg.get(k) || 'in_orde';
        st.progress = `${entryName(e)}: opslaan…`; render();
        try {
          if (e.item) { const r = await store.returnItem(e.item.id, { condition, note: condition === 'in_orde' ? '' : 'Teruggebracht met groepsfoto; schadefoto volgt', photoPath: path, group: true }); results.push({ e, condition, item: r.item }); }
          else { await store.returnLoose(e.loose.id, { condition, note: '', photoPath: path, group: true }); results.push({ e, condition }); }
        } catch (err) { results.push({ e, condition, error: errMsg(err) }); }
      }
      st.busy = false;
      const okDamaged = results.filter((r) => !r.error && r.condition !== 'in_orde').map((r) => (r.item ? { item: r.item } : { loose: { ...r.e.loose, returned_by: store.user.id } }));
      returnSummary(view, results, { backTo, onDamage: okDamaged.length ? () => damageAfter(view, okDamaged, { backTo }) : null });
    };
  };
  render();
}

function returnSummary(view, results, { backTo, onDamage }) {
  const ok = results.filter((r) => !r.error), bad = results.filter((r) => r.error);
  const back = () => (location.hash === backTo ? route() : (location.hash = backTo));
  view.innerHTML = `
    <div class="success"><div class="big-ic ${bad.length ? 'warn' : 'ok'}">${bad.length ? I.alert : I.check}</div><h2>${ok.length} retour${ok.length === 1 ? '' : 'en'} geregistreerd</h2>
      <p class="muted">${esc(fmtDateTime(new Date().toISOString()))} · ${esc(store.user.name)}</p></div>
    ${bad.length ? notice('error', `${bad.length} niet geregistreerd.`, ' ' + bad.map((r) => `${entryName(r.e)}: ${r.error}`).join(' · ')) : ''}
    <div class="list">${ok.map((r) => `<div class="row"><div class="main"><div class="item-name">${esc(entryName(r.e))}</div><div class="item-sub">${r.condition === 'in_orde' ? 'In orde, direct weer beschikbaar' : r.condition === 'twijfel' ? 'Twijfel: quarantaine' : 'Kapot: quarantaine'}</div></div></div>`).join('')}</div>
    ${onDamage ? `${notice('warn', 'Maak nu een foto van wat kapot is.', ' Dan weet kantoor precies wat er mis is.')}<button class="btn red big" id="dmg">${I.camera} Schadefoto's maken</button>` : ''}
    <div style="margin-top:12px"><button class="btn ${onDamage ? 'ghost' : 'red big'}" id="again">${onDamage ? 'Later doen' : 'Verder'}</button><a class="btn ghost" href="#/home">Naar start</a></div>`;
  if (onDamage) $('#dmg', view).onclick = onDamage;
  $('#again', view).onclick = back;
}

// Schadefoto's achteraf (na een groepsretour)
function damageAfter(view, entries, { backTo }) {
  const st = entries.map((e) => ({ ...e, photoBlob: null, photoUrl: null, note: '', done: false, error: '' }));
  let busy = false;
  const back = () => (location.hash === backTo ? route() : (location.hash = backTo));
  const complete = (s) => s.photoBlob && s.note.trim();
  const render = () => {
    const open = st.filter((s) => !s.done);
    if (!open.length) { toast("Schadefoto's opgeslagen"); return back(); }
    view.innerHTML = `
      <p class="step">Maak per kapot stuk een foto en schrijf kort wat er mis is.</p>
      ${st.map((s, k) => s.done ? '' : `
        <div class="ret-block">
          <div class="card"><div class="item-name" style="font-weight:700;font-size:1.08rem">${esc(entryName(s))}</div><div class="small muted">In quarantaine</div></div>
          <div class="card">
            ${s.photoUrl ? `<img class="photo-preview" src="${s.photoUrl}" alt="Foto"><label class="btn ghost" for="dp${k}" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
              : `<label class="photo-btn" for="dp${k}">${I.camera}Foto van de schade</label>`}
            <input id="dp${k}" class="sr-only" type="file" accept="image/*" capture="environment" data-dp="${k}">
            <label class="field" style="margin-top:12px"><span>Wat is er mis?</span><textarea class="input" data-dn="${k}" maxlength="500" placeholder="Bijv. pen krom, borging weg">${esc(s.note)}</textarea></label>
            ${s.error}
          </div>
        </div>`).join('')}
      ${busy ? '<div class="notice info"><span class="spinner"></span><div><strong>Opslaan…</strong></div></div>' : ''}
      <button id="ok" class="btn red big" ${open.some(complete) && !busy ? '' : 'disabled'}>${I.check} Opslaan</button>
      <button id="later" class="btn ghost">Later doen</button>`;
    $$('[data-dp]', view).forEach((inp) => (inp.onchange = async (ev) => {
      const s = st[+inp.dataset.dp], f = ev.target.files?.[0]; if (!f) return;
      try { s.photoBlob = await compressImage(f); s.photoUrl && URL.revokeObjectURL(s.photoUrl); s.photoUrl = URL.createObjectURL(s.photoBlob); s.error = ''; }
      catch (e) { s.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    }));
    $$('[data-dn]', view).forEach((t) => (t.oninput = () => { st[+t.dataset.dn].note = t.value; $('#ok', view).disabled = !(st.some((s) => !s.done && complete(s)) && !busy); }));
    $('#later', view).onclick = back;
    $('#ok', view).onclick = async () => {
      busy = true; render();
      for (const s of st.filter((x) => !x.done && complete(x))) {
        try {
          if (s.item) await store.reportDamage(s.item.id, { note: s.note, photoBlob: s.photoBlob });
          else await store.addLooseDamagePhoto(s.loose.id, { note: s.note, photoBlob: s.photoBlob });
          s.done = true;
        } catch (e) { s.error = notice('error', 'Niet opgeslagen.', ' ' + errMsg(e)); }
      }
      busy = false; render();
    };
  };
  render();
}

async function viewReturn() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Retour melden' });
  const [items, loose, pending, hos] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: store.user.id, open: true }).catch(() => []), store.pendingDamage().catch(() => []), store.listHandovers().catch(() => [])]);
  const mine = items.filter((i) => i.holder_id === store.user.id).sort((a, b) => (a.status_since || '').localeCompare(b.status_since || ''));
  const hoOf = (k) => hos.find((h) => (h.item_id || 'L:' + h.loose_id) === k);
  const entries = [...mine.map((item) => ({ item, ho: hoOf(item.id) })), ...loose.map((l) => ({ loose: l, ho: hoOf('L:' + l.id) }))];
  view.innerHTML = `
    ${pending.length ? `<div class="card pending-card">${notice('warn', `Nog ${pending.length} schadefoto${pending.length === 1 ? '' : "'s"} maken`, ` ${pending.map((e) => entryName(e)).join(', ')}`)}<button class="btn red" id="pend">${I.camera} Nu maken</button></div>` : ''}
    <h3 class="section" style="margin-top:8px">Mijn meegenomen artikelen <span class="muted">(${entries.length})</span></h3>
    <div id="picker"></div>
    <h3 class="section">Staat het artikel er niet bij?</h3>
    <div id="otherFind"></div>`;
  const pb = $('#pend', view); if (pb) pb.onclick = () => damageAfter(view, pending, { backTo: '#/retour' });
  returnPicker($('#picker', view), { entries, emptyText: 'Er staat niets op jouw naam.', backTo: '#/retour' });
  findStep($('#otherFind', view), { compact: true, onFound: (item, meta) => returnOther(view, item, meta) });
}

function returnOther(view, item, meta) {
  const back = `<button id="other" class="btn ghost">Terug naar mijn artikelen</button>`;
  if (item.status !== 'uitgegeven') {
    view.innerHTML = `${scanNote(meta)}${itemCard(item)}
      ${notice('error', 'Retour niet mogelijk.', ` Dit artikel staat als "${STATUS_LABEL[item.status]}", niet als uitgegeven. Er is niets geregistreerd. Klopt dit niet? Laat kantoor de status corrigeren. Is het beschadigd? Gebruik "Meld schade".`)}
      ${back}<a class="btn outline-red" href="#/schade">Meld schade</a>`;
    $('#other', view).onclick = () => viewReturn();
    return;
  }
  if (item.holder_id === store.user.id) return returnBatch(view, [{ item, meta }], { backTo: '#/retour' });
  view.innerHTML = `${scanNote(meta)}${itemCard(item)}
    ${notice('warn', `Dit artikel staat op naam van ${item.holder_name || 'een andere medewerker'}.`, ` Uitgegeven op ${fmtDateTime(item.status_since)}. Breng je het namens die collega terug? Dan wordt vastgelegd dat jij het hebt teruggebracht.`)}
    <label class="confirm-line"><input type="checkbox" id="onBehalf"> Ik breng dit artikel terug namens ${esc(item.holder_name || 'deze collega')}</label>
    <button id="cont" class="btn red big" disabled>Verder met retour</button>
    ${back}`;
  $('#onBehalf', view).onchange = (e) => ($('#cont', view).disabled = !e.target.checked);
  $('#cont', view).onclick = () => returnBatch(view, [{ item, meta, onBehalfOf: item.holder_name || 'onbekend' }], { backTo: '#/retour' });
  $('#other', view).onclick = () => viewReturn();
}

function looseCard(l) {
  return `<div class="card loose-card"><span class="thumb-lg" data-lphoto="${esc(l.photo_path)}"></span>
    <div><div class="item-name">${esc(l.description)}${l.qty > 1 ? ` × ${l.qty}` : ''}</div>
    <div class="small muted">${l.kind === 'krat' ? 'Krat' : 'Los meegenomen'} · ${esc(l.issued_by_name)} · ${esc(fmtDateTime(l.issued_at))}</div>
    <div class="small muted">Foto bij meenemen ter vergelijking</div></div></div>`;
}

function returnBatch(view, entries, { backTo = '#/retour' } = {}) {
  const st = entries.map((e) => ({ ...e, photoBlob: null, photoUrl: null, condition: null, note: '', result: null, error: '' }));
  let busy = false, progress = '';
  const pending = () => st.filter((s) => !s.result);
  const complete = (s) => s.photoBlob && s.condition && (s.condition === 'in_orde' || s.note.trim());
  const back = () => (location.hash === backTo ? route() : (location.hash = backTo));
  const choices = (s) => s.item
    ? [['in_orde', 'In orde', 'Direct weer beschikbaar'], ['beschadigd', 'Beschadigd', 'Gaat in quarantaine'], ['twijfel', 'Twijfel', 'Gaat in quarantaine, kantoor controleert']]
    : [['in_orde', 'In orde', 'Alles terug en in orde'], ['beschadigd', 'Beschadigd / niet compleet', 'Kantoor bekijkt de foto'], ['twijfel', 'Twijfel', 'Kantoor bekijkt de foto']];
  const render = () => {
    const open = pending();
    if (!open.length) return finish();
    const ready = open.every(complete) && !busy;
    view.innerHTML = `
      <p class="step">Per stuk: maak een foto en geef aan of het in orde is.</p>
      ${st.map((s, k) => s.result ? '' : `
        <div class="ret-block" data-k="${k}">
          ${scanNote(s.meta)}
          ${s.item ? itemCard(s.item, { showHolder: false }) : looseCard(s.loose)}
          ${s.onBehalfOf ? notice('info', `Retour namens ${s.onBehalfOf}`, '') : ''}
          <div class="card">
            ${s.photoUrl ? `<img class="photo-preview" src="${s.photoUrl}" alt="Foto"><label class="btn ghost" for="ph${k}" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
              : `<label class="photo-btn" for="ph${k}">${I.camera}Foto van ${esc(s.item ? displaySp(s.item) : (s.loose.kind === 'krat' ? 'de krat (open)' : s.loose.description))}<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
            <input id="ph${k}" class="sr-only" type="file" accept="image/*" capture="environment" data-ph="${k}">
            <p class="label" style="margin-top:16px;font-weight:600;color:var(--ink)">Is het in orde?</p>
            <div class="choice">${choices(s).map(([v, l, d]) => `<button type="button" data-c="${k}:${v}" class="${s.condition === v ? 'sel' : ''}"><span class="dot"></span><span>${l}<small>${d}</small></span></button>`).join('')}</div>
            ${s.condition && s.condition !== 'in_orde' ? `<label class="field" style="margin-top:12px"><span>Wat is er aan de hand? (verplicht)</span><textarea class="input" data-note="${k}" maxlength="500">${esc(s.note)}</textarea></label>` : ''}
            ${s.error}
          </div>
        </div>`).join('')}
      ${busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(progress)}</strong></div></div>` : ''}
      ${!ready && !busy ? `<p class="small muted">Nog nodig: ${open.filter((s) => !complete(s)).map((s) => `${esc(s.item ? displaySp(s.item) : s.loose.description)} (${[!s.photoBlob && 'foto', !s.condition && 'staat', s.condition && s.condition !== 'in_orde' && !s.note.trim() && 'omschrijving'].filter(Boolean).join(', ')})`).join('; ')}</p>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Retour bevestigen${open.length > 1 ? ` (${open.length})` : ''}</button>
      <button id="cancel" class="btn ghost" ${busy ? 'disabled' : ''}>Annuleren</button>`;
    bindLoosePhotos(view);
    $$('[data-ph]', view).forEach((inp) => (inp.onchange = async (ev) => {
      const s = st[+inp.dataset.ph], f = ev.target.files?.[0];
      if (!f) return;
      try { s.photoBlob = await compressImage(f); s.photoUrl && URL.revokeObjectURL(s.photoUrl); s.photoUrl = URL.createObjectURL(s.photoBlob); s.error = ''; }
      catch (e) { s.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    }));
    $$('[data-c]', view).forEach((b) => (b.onclick = () => { const [k, v] = b.dataset.c.split(':'); st[+k].condition = v; render(); }));
    $$('[data-note]', view).forEach((t) => (t.oninput = () => {
      st[+t.dataset.note].note = t.value;
      const ok = $('#ok', view); if (ok) ok.disabled = !(pending().every(complete) && !busy);
    }));
    $('#cancel', view).onclick = back;
    $('#ok', view).onclick = async () => {
      busy = true;
      for (const s of pending()) {
        const label = s.item ? displaySp(s.item) : s.loose.description;
        progress = `${label}: opslaan…`; render();
        const onProgress = (m) => { progress = `${label}: ${m}`; render(); };
        try {
          if (s.item) {
            const note = [s.onBehalfOf ? `Teruggebracht namens ${s.onBehalfOf}` : '', s.note.trim()].filter(Boolean).join(' — ');
            s.result = await store.returnItem(s.item.id, { condition: s.condition, note, photoBlob: s.photoBlob, onProgress });
          } else {
            s.result = { loose: await store.returnLoose(s.loose.id, { condition: s.condition, note: s.note, photoBlob: s.photoBlob, onProgress }) };
          }
        } catch (e) {
          s.error = notice('error', 'Retour NIET geregistreerd.', ' ' + errMsg(e));
          if (s.item) s.item = (await store.getItem(s.item.id).catch(() => null)) || s.item;
        }
      }
      busy = false; render();
    };
  };
  const finish = () => {
    view.innerHTML = `
      <div class="success"><div class="big-ic ok">${I.check}</div><h2>${st.length > 1 ? `${st.length} retouren geregistreerd` : 'Retour geregistreerd'}</h2>
        <p class="muted">Foto's opgeslagen · ${esc(fmtDateTime(new Date().toISOString()))} · ${esc(store.user.name)}</p></div>
      <div class="list">${st.map((s) => {
        if (s.item) {
          const okRet = s.result.tx.new_status === 'beschikbaar';
          return `<div class="row">${itemLine(s.item, okRet ? 'direct weer beschikbaar' : 'in quarantaine, kantoor controleert')}${statusBadge(s.result.item.status)}</div>`;
        }
        return `<div class="row"><div class="main"><div class="item-name">${esc(s.loose.description)}</div><div class="item-sub">${s.condition === 'in_orde' ? 'Terug, in orde' : 'Terug, kantoor bekijkt de foto'}</div></div></div>`;
      }).join('')}</div>
      <div style="margin-top:18px"><button class="btn red big" id="again">Verder</button><a class="btn ghost" href="#/home">Naar start</a></div>`;
    $('#again', view).onclick = back;
  };
  render();
}

// Foto's van kratten/losse spullen laden in elementen met data-lphoto
async function bindLoosePhotos(root) {
  for (const el of $$('[data-lphoto]', root)) {
    const path = el.dataset.lphoto; el.removeAttribute('data-lphoto');
    try {
      const url = await store.getLoosePhotoUrl(path);
      el.innerHTML = `<img src="${esc(url)}" alt="Foto">`;
      el.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); openPhoto(url); };
    } catch { el.classList.add('nophoto'); }
  }
}

// ---------- Projecten ----------
// Planning/kantoor (admin) maakt een project met paklijst: naam × aantal, WLL (t), werklengte (m), en kratten.
// De machinist kiest zelf welke artikelen: SP scannen of alleen een foto (SP kan kantoor later koppelen).
// Daarnaast: "Waar staat het?" (plek + foto) en notities.
const fmtDay = (d) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) : 'geen datum');
const PLACES = { hal: 'Hal', terrein: 'Terrein', bouwplaats: 'Bouwplaats' };
const numIn = (v) => (v == null || v === '' ? '' : String(v).replace('.', ','));

function lineTitle(l) {
  if (l.kind !== 'soort') return l.description || '';
  const p = lineParts(l);
  return `${p.naam}${p.wll_t != null ? ' ' + fmtT(p.wll_t) : ''}${p.wl_m != null ? ' · ' + fmtM(p.wl_m) : ''}`;
}

// Verdeelt de uitgegeven artikelen en losse spullen van een project over de paklijstregels
function projectState(p, items, loose) {
  const free = [...items].sort((a, b) => (a.status_since || '').localeCompare(b.status_since || ''));
  const openLoose = loose.filter((x) => !x.returned_at);
  const qtyOf = (list) => list.reduce((n, x) => n + (x.qty || 1), 0);
  const lines = p.lines.map((l) => {
    const mine = openLoose.filter((x) => x.line_id === l.id);
    if (l.kind === 'soort') {
      const fotos = mine, room = Math.max(0, l.qty - qtyOf(fotos)), got = [];
      for (let i = 0; i < free.length && got.length < room; i++) {
        if (itemMatchesLine(free[i], l)) { got.push(free[i]); free.splice(i, 1); i--; }
      }
      return { ...l, got, fotos, done: got.length + qtyOf(fotos) };
    }
    return { ...l, got: mine, fotos: [], done: qtyOf(mine) };
  });
  const extraLoose = openLoose.filter((x) => !p.lines.some((l) => l.id === x.line_id));
  const missing = lines.reduce((n, l) => n + Math.max(0, l.qty - l.done), 0);
  return { lines, extraItems: free, extraLoose, missing, outstanding: items.length + openLoose.length };
}

async function viewProjects(arg) {
  const view = layout({ tab: 'projecten', title: 'Projecten', wide: true });
  let status = arg === 'kaart' ? 'kaart' : 'open';
  const [names, out, loose] = await Promise.all([store.userNames().catch(() => ({})), store.listItems({ status: 'uitgegeven' }).catch(() => []), store.listLoose({ open: true }).catch(() => [])]);
  const outCount = {}; [...out, ...loose].forEach((x) => { if (x.project_id) outCount[x.project_id] = (outCount[x.project_id] || 0) + 1; });
  const draw = async () => {
    if (status === 'kaart') return projectsMap($('#plist', view), await store.listProjects({ status: 'open' }), names, outCount);
    const list = await store.listProjects({ status });
    const mine = list.filter((p) => p.members.includes(store.user.id));
    const others = list.filter((p) => !p.members.includes(store.user.id));
    const card = (p) => projCard(p, { names, out: outCount[p.id] || 0 });
    $('#plist', view).innerHTML = (status === 'open' && mine.length ? `<h3 class="section">Mijn projecten</h3><div class="proj-grid">${mine.map(card).join('')}</div>` : '')
      + (others.length || !mine.length ? `<h3 class="section">${status === 'open' && mine.length ? 'Andere projecten' : status === 'open' ? 'Open projecten' : 'Afgeronde projecten'}</h3>
        ${others.length ? `<div class="proj-grid">${others.map(card).join('')}</div>` : '<div class="card empty">Geen projecten.</div>'}` : '');
  };
  view.innerHTML = `
    ${isAdmin() ? `<a class="btn red" href="#/project-bewerk/nieuw" style="margin-bottom:14px">${I.plus} Nieuw project</a>` : ''}
    <div class="chips"><button data-s="open" class="${status === 'open' ? 'on' : ''}">Open</button><button data-s="afgerond">Afgerond</button><button data-s="kaart" class="${status === 'kaart' ? 'on' : ''}">${I.pin} Kaart</button></div>
    <div id="plist"></div>`;
  $$('[data-s]', view).forEach((b) => (b.onclick = () => { status = b.dataset.s; $$('[data-s]', view).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  draw();
}

// Projectkaartje (startpagina en projectenlijst): datumblok links, naam en werkbon, status rechts
function projCard(p, { names = null, out = 0 } = {}) {
  const d = p.starts_on ? new Date(p.starts_on + 'T12:00:00') : null;
  const late = isLate(p) && out;
  return `<a class="proj-card pc ${late ? 'is-late' : ''}" href="#/project/${esc(p.id)}">
    <span class="pc-date">${d ? `<b>${d.getDate()}</b><small>${esc(d.toLocaleDateString('nl-NL', { month: 'short' }).replace('.', ''))}</small>` : '<small>geen<br>datum</small>'}</span>
    <span class="pc-main"><span class="item-name">${esc(p.name)}</span>
      <span class="item-sub">${[p.werkbon ? 'WB ' + esc(p.werkbon) : '', p.ends_on ? 't/m ' + esc(fmtDay(p.ends_on)) : '', esc(p.address || p.location_text || '')].filter(Boolean).join(' · ')}</span>
      ${names ? `<span class="item-sub">${p.members.map((m) => esc(names[m] || '?')).join(', ') || 'Nog niemand ingepland'}</span>` : ''}</span>
    <span class="pc-side">${late ? lateTag() : out ? `<span class="count">${out} uit</span>` : `<span class="muted small">${p.lines.reduce((n, l) => n + l.qty, 0)} op lijst</span>`}</span></a>`;
}
// Kantoorstrook op de startpagina (alleen admin): bestaande gegevens, alleen tellen
async function officeStrip(el) {
  if (!el) return;
  try {
    const [out, loose, q, pm] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ open: true }).catch(() => []), store.listItems({ status: 'quarantaine' }), projectMap()]);
    const late = [...out, ...loose].filter((x) => x.project_id && isLate(pm[x.project_id])).length;
    const openP = Object.values(pm).filter((p) => p.status === 'open').length;
    el.innerHTML = `<div class="home-head"><h3 class="section">Kantoor</h3></div><div class="office">
      <a href="#/admin/uitstaand"><b>${out.length + loose.length}</b><span>uitstaand${late ? ` · <em>${late} te laat</em>` : ''}</span></a>
      <a href="#/voorraad" data-q="quarantaine"><b>${q.length}</b><span>te controleren</span></a>
      <a href="#/projecten"><b>${openP}</b><span>open projecten</span></a></div>`;
    const qa = $('[data-q]', el); if (qa) qa.onclick = () => { invState.status = 'quarantaine'; invState.q = ''; };
  } catch { el.innerHTML = ''; }
}

// "Wie gaat er mee?": zoeken, gekozen namen bovenaan, planning ingeklapt
function membersPicker(root, users, selected) {
  const st = { q: '', planOpen: false };
  const active = users.filter((u) => u.active && !u.deleted).sort((a, b) => a.name.localeCompare(b.name, 'nl'));
  root.innerHTML = `<div class="sel-chips" id="mchips"></div>
    <input class="input msearch" id="msearch" type="search" placeholder="Zoek collega…" autocomplete="off">
    <div id="mlist"></div>`;
  const row = (u) => `<label class="row"><input type="checkbox" data-m="${esc(u.id)}" ${selected.has(u.id) ? 'checked' : ''}><div class="main"><div class="item-name">${esc(u.name)}</div></div></label>`;
  const draw = () => {
    $('#mchips', root).innerHTML = active.filter((u) => selected.has(u.id)).map((u) => `<button type="button" class="sel-chip" data-x="${esc(u.id)}" aria-label="${esc(u.name)} weghalen">${esc(u.name)} <span aria-hidden="true">✕</span></button>`).join('')
      || '<span class="small muted">Nog niemand gekozen.</span>';
    const q = st.q.trim().toLowerCase();
    const hit = (u) => !q || u.name.toLowerCase().includes(q);
    const emp = active.filter((u) => u.role !== 'admin' && hit(u)), plan = active.filter((u) => u.role === 'admin' && hit(u));
    $('#mlist', root).innerHTML = `
      <div class="label mgroup">Medewerkers</div>
      <div class="list checklist">${emp.map(row).join('') || `<div class="row"><div class="main small muted">${q ? 'Geen medewerker gevonden.' : 'Nog geen medewerkers.'}</div></div>`}</div>
      ${plan.length ? `<details class="plan-group" ${st.planOpen || q ? 'open' : ''}><summary>Kantoor / planning (${plan.length})</summary>
        <div class="list checklist">${plan.map(row).join('')}</div></details>` : ''}`;
    $$('[data-m]', root).forEach((c) => (c.onchange = () => { c.checked ? selected.add(c.dataset.m) : selected.delete(c.dataset.m); draw(); }));
    const d = $('details', root); if (d) d.ontoggle = () => { if (!st.q) st.planOpen = d.open; };
    $$('[data-x]', root).forEach((b) => (b.onclick = () => { selected.delete(b.dataset.x); draw(); }));
  };
  $('#msearch', root).oninput = (e) => { st.q = e.target.value; draw(); };
  draw();
}

async function viewProjectEdit(id) {
  const copyOf = /^kopie-/.test(id || '') ? id.slice(6) : null;
  const isNew = id === 'nieuw' || !!copyOf;
  const view = layout({ tab: 'projecten', back: copyOf ? `#/project/${copyOf}` : isNew ? '#/projecten' : `#/project/${id}`, title: copyOf ? 'Project kopiëren' : isNew ? 'Nieuw project' : 'Project bewerken' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen planning/kantoor kan projecten maken.'); return; }
  const [src, users, items, templates] = await Promise.all([copyOf ? store.getProject(copyOf) : isNew ? null : store.getProject(id), store.listUsers(), store.listItems({}), store.listTemplates().catch(() => null)]);
  const p = src && copyOf ? { ...src, id: null, name: 'Kopie van ' + src.name, starts_on: null, ends_on: null, lines: src.lines.map((l) => ({ ...l, id: undefined })) } : src;
  const namen = [...new Set([...NAMEN.filter((n) => n !== 'Sluiting'), 'Sluiting', ...items.map((i) => parseSoort(i.soort).naam).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'nl'));
  const available = items.filter((i) => i.status === 'beschikbaar');
  const st = { name: p?.name || '', werkbon: copyOf ? '' : p?.werkbon || '', location_text: p?.location_text || '', starts_on: p?.starts_on || new Date().toISOString().slice(0, 10), ends_on: p?.ends_on || '', notes: p?.notes || '',
    address: p?.address || '', lat: p?.lat ?? null, lng: p?.lng ?? null, geoFor: p?.lat != null ? (p?.address || '') : null, geoLabel: '',
    members: new Set(p?.members || []),
    lines: (p?.lines || []).map((l) => { const lp = lineParts(l); return { id: l.id, kind: l.kind, naam: lp.naam, wll: numIn(lp.wll_t), wl: numIn(lp.wl_m), qty: l.qty, description: l.description || '' }; }) };
  if (isNew && !copyOf && !st.lines.length) st.lines.push({ kind: 'soort', naam: '', wll: '', wl: '', qty: 1 });
  const tplLines = (t) => (t.lines || []).map((l) => ({ kind: l.kind, naam: l.naam || '', wll: numIn(l.wll_t), wl: numIn(l.wl_m), qty: l.qty || 1, description: l.description || '' }));
  let err = '', dragFrom = null;
  view.innerHTML = `
    <form id="pf" class="card">
      <label class="field"><span>Projectnaam</span><input class="input" name="name" required maxlength="80" value="${esc(st.name)}" placeholder="Bijv. Hijswerk haven Moerdijk"></label>
      <label class="field"><span>Werkbonnummer Cleverdesk (optioneel)</span><input class="input" name="werkbon" maxlength="40" value="${esc(st.werkbon)}" placeholder="Bijv. WB-24581" autocomplete="off"></label>
      <label class="field"><span>Klant / locatie</span><input class="input" name="location_text" maxlength="120" value="${esc(st.location_text)}"></label>
      <label class="field"><span>Adres (optioneel, voor de kaart en route)</span><input class="input" name="address" id="addr" maxlength="200" value="${esc(st.address)}" placeholder="Bijv. Middenweg 2, Moerdijk" autocomplete="off"></label>
      <div class="small" id="geo" style="margin:-6px 2px 12px"></div>
      <div class="two-col">
        <label class="field"><span>Begindatum</span><input class="input" type="date" name="starts_on" value="${esc(st.starts_on)}"></label>
        <label class="field"><span>Einddatum (optioneel)</span><input class="input" type="date" name="ends_on" value="${esc(st.ends_on)}"></label>
      </div>
      <label class="field"><span>Notitie voor de machinist (optioneel)</span><textarea class="input" name="notes" maxlength="500" placeholder="Bijv. nieuwe banden meenemen, oude zijn rafelig">${esc(st.notes)}</textarea></label>
    </form>
    <h3 class="section">Wie gaat er mee?</h3>
    <div id="members"></div>
    <h3 class="section">Paklijst</h3>
    ${templates ? `<div class="tpl-row">
      <select class="input" id="tpl"><option value="">Standaard-paklijst laden…</option>${templates.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} (${(t.lines || []).length} regels)</option>`).join('')}</select>
      <button type="button" class="btn ghost small" id="tplSave">Bewaar als standaard</button>
      ${templates.length ? '<button type="button" class="btn ghost small danger" id="tplDel" hidden>Verwijder standaard</button>' : ''}</div>` : ''}
    <datalist id="namen">${namen.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
    <div id="lines"></div>
    <div class="scan-row" style="margin-top:10px">
      <button type="button" class="btn ghost" id="addS">${I.plus} Artikel</button>
      <button type="button" class="btn ghost" id="addK">${I.plus} Krat</button>
    </div>
    <div id="err"></div>
    <button id="save" class="btn red big" style="margin-top:18px">${isNew ? 'Project aanmaken' : 'Opslaan'}</button>`;
  const f = $('#pf', view);
  f.oninput = () => { const d = new FormData(f); st.name = d.get('name'); st.werkbon = d.get('werkbon'); st.location_text = d.get('location_text'); st.starts_on = d.get('starts_on'); st.ends_on = d.get('ends_on'); st.notes = d.get('notes'); st.address = d.get('address'); };
  const geoInfo = () => { const g = $('#geo', view); if (!g) return;
    g.innerHTML = !st.address.trim() ? '' : st.geoFor === st.address.trim() && st.lat != null ? `<span class="${st.geoExact === false ? 'warn-text' : 'ok-text'}">${st.geoExact === false ? 'Ongeveer gevonden' : 'Gevonden op de kaart'}</span>${st.geoLabel ? ` <span class="muted">· ${esc(st.geoLabel)}${st.geoExact === false ? ' (huisnummer niet gevonden; de pin staat op de straat of plaats)' : ''}</span>` : ''}`
      : st.geoFor === st.address.trim() ? '<span class="warn-text">Adres niet gevonden op de kaart.</span> <span class="muted">Opslaan kan wel; controleer straat en plaats.</span>' : '<span class="muted">Wordt bij opslaan op de kaart gezet.</span>'; };
  const doGeo = async () => {
    const q = st.address.trim(); if (!q || st.geoFor === q) return geoInfo();
    $('#geo', view).innerHTML = '<span class="muted">Adres zoeken…</span>';
    try { const g = await geocode(q); st.geoFor = q; if (g) { st.lat = g.lat; st.lng = g.lng; st.geoLabel = g.label; st.geoExact = g.exact; } else { st.lat = null; st.lng = null; st.geoLabel = ''; st.geoExact = null; } }
    catch { st.geoFor = null; $('#geo', view).innerHTML = '<span class="warn-text">Adres zoeken lukt nu niet (geen internet?).</span>'; return; }
    geoInfo();
  };
  $('#addr', view).onchange = doGeo; geoInfo();
  const tpl = $('#tpl', view), tDel = $('#tplDel', view);
  if (tpl) tpl.onchange = () => {
    const t = templates.find((x) => x.id === tpl.value); if (tDel) tDel.hidden = !t; if (!t) return;
    const has = st.lines.some((l) => (l.kind === 'krat' ? l.description?.trim() : l.naam?.trim()));
    if (has && !confirm(`Regels uit "${t.name}" onderaan de paklijst toevoegen?`)) return;
    st.lines = [...st.lines.filter((l) => (l.kind === 'krat' ? l.description?.trim() : l.naam?.trim())), ...tplLines(t)];
    drawLines(); toast(`"${t.name}" geladen`);
  };
  if (tDel) tDel.onclick = async () => {
    const t = templates.find((x) => x.id === tpl.value); if (!t || !confirm(`Standaard-paklijst "${t.name}" verwijderen? Projecten blijven zoals ze zijn.`)) return;
    try { await store.deleteTemplate(t.id); toast('Verwijderd'); templates.splice(templates.indexOf(t), 1); tpl.querySelector(`option[value="${CSS.escape(t.id)}"]`)?.remove(); tpl.value = ''; tDel.hidden = true; } catch (e) { toast(errMsg(e)); }
  };
  const ts = $('#tplSave', view);
  if (ts) ts.onclick = async () => {
    const lines = collectLines(); if (typeof lines === 'string') return showErr(lines);
    if (!lines.length) return showErr('De paklijst is nog leeg.');
    const name = prompt('Naam van de standaard-paklijst (bestaat hij al, dan wordt hij bijgewerkt):', st.name || ''); if (!name?.trim()) return;
    try { await store.saveTemplate(name.trim(), lines.map(({ id: _i, ...l }) => l)); toast(`Standaard "${name.trim()}" opgeslagen`);
      const fresh = await store.listTemplates().catch(() => null); if (fresh && tpl) { templates.splice(0, templates.length, ...fresh); tpl.innerHTML = `<option value="">Standaard-paklijst laden…</option>${fresh.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} (${(t.lines || []).length} regels)</option>`).join('')}`; } }
    catch (e) { showErr('Opslaan mislukt. ' + errMsg(e)); }
  };
  membersPicker($('#members', view), users, st.members);

  const metaFor = (l, k) => {
    if (l.kind !== 'soort') return '<span class="muted">Krat / losse spullen (foto bij meenemen)</span>';
    const out = [];
    const w = parseWll(l.wll);
    if (w.bad) out.push('<span class="warn-text">WLL in tonnen, bijv. 9,5</span>');
    else if (w.fromKg != null) out.push(`<span class="muted">${esc(w.fromKg.toLocaleString('nl-NL'))} kg = ${esc(fmtT(w.t))}</span>`);
    else if (w.suggestKg != null) out.push(`<span class="warn-text">Bedoel je ${esc(w.suggestKg.toLocaleString('nl-NL'))} kg = ${esc(fmtT(w.suggestKg / 1000))}?</span> <button type="button" class="linkbtn" data-conv="${k}">Omrekenen</button>`);
    if (Number.isNaN(parseMeters(l.wl))) out.push('<span class="warn-text">Werklengte in meters, bijv. 6</span>');
    if (l.naam && !w.bad) {
      const probe = { naam: l.naam, wll_t: w.t, wl_m: Number.isNaN(parseMeters(l.wl)) ? null : parseMeters(l.wl) };
      const n = available.filter((i) => itemMatchesLine(i, probe)).length;
      out.push(n ? `<span class="muted">${n} beschikbaar in de voorraad</span>` : '<span class="muted">Geen beschikbare met SP-nummer in de voorraad; meenemen met alleen een foto kan altijd.</span>');
    } else if (!l.naam) out.push('<span class="muted">Machinist kiest welke (SP scannen of alleen foto)</span>');
    return out.join(' · ');
  };
  const drawLines = () => {
    const n = st.lines.length;
    $('#lines', view).innerHTML = `<div class="lines">${st.lines.map((l, k) => `
      <div class="line-row card ${l.kind === 'krat' ? 'is-krat' : ''}" data-row="${k}">
        <span class="grip" draggable="true" data-grip="${k}" title="Sleep om de volgorde te veranderen" aria-hidden="true">⋮⋮</span>
        <div class="line-fields">
          ${l.kind === 'soort' ? `
            <label class="lf lf-name"><span>Naam</span><input class="input" list="namen" data-n="${k}" value="${esc(l.naam)}" placeholder="Bijv. MBH-sluiting" autocomplete="off"></label>
            <label class="lf lf-qty"><span>Aantal</span><input class="input" type="number" min="1" max="99" inputmode="numeric" data-q="${k}" value="${esc(l.qty)}"></label>
            <label class="lf lf-wll"><span>WLL</span><span class="unit"><input class="input" inputmode="decimal" data-w="${k}" value="${esc(l.wll)}" placeholder="9,5"><i>t</i></span></label>
            <label class="lf lf-wl"><span>WL</span><span class="unit"><input class="input" inputmode="decimal" data-l="${k}" value="${esc(l.wl)}" placeholder="opt." title="Werklengte in meters (optioneel)"><i>m</i></span></label>`
          : `
            <label class="lf lf-name"><span>Krat</span><input class="input" data-d="${k}" value="${esc(l.description)}" placeholder="Bijv. grijze krat"></label>
            <label class="lf lf-qty"><span>Aantal</span><input class="input" type="number" min="1" max="99" inputmode="numeric" data-q="${k}" value="${esc(l.qty)}"></label>`}
        </div>
        <div class="line-side">
          <button type="button" class="iconbtn move" data-up="${k}" ${k === 0 ? 'disabled' : ''} aria-label="Omhoog">▲</button>
          <button type="button" class="iconbtn move" data-down="${k}" ${k === n - 1 ? 'disabled' : ''} aria-label="Omlaag">▼</button>
          <button type="button" class="iconbtn" data-del="${k}" aria-label="Regel verwijderen">✕</button>
        </div>
        <div class="line-meta small" id="meta${k}">${metaFor(l, k)}</div>
      </div>`).join('') || '<div class="card empty">Nog geen regels.</div>'}</div>`;
    const L = (el, attr) => st.lines[+el.dataset[attr]];
    const meta = (k) => { const m = $('#meta' + k, view); if (m) { m.innerHTML = metaFor(st.lines[k], k); bindConv(); } };
    const bindConv = () => $$('[data-conv]', view).forEach((b) => (b.onclick = () => { const l = st.lines[+b.dataset.conv]; l.wll = numIn(parseWll(l.wll).suggestKg / 1000); drawLines(); }));
    bindConv();
    $$('[data-q]', view).forEach((i) => (i.oninput = () => (L(i, 'q').qty = i.value)));
    $$('[data-d]', view).forEach((i) => (i.oninput = () => (L(i, 'd').description = i.value)));
    $$('[data-n]', view).forEach((i) => {
      i.oninput = () => (L(i, 'n').naam = i.value);
      i.onchange = () => {
        const l = L(i, 'n'), nn = normalizeNaam(i.value);
        l.naam = nn.naam;
        if (nn.wll_t != null && !l.wll) l.wll = numIn(nn.wll_t);
        if (nn.wl_m != null && !l.wl) l.wl = numIn(nn.wl_m);
        drawLines();
      };
    });
    $$('[data-w]', view).forEach((i) => { i.oninput = () => { L(i, 'w').wll = i.value; meta(+i.dataset.w); }; i.onchange = () => {
      const l = L(i, 'w'), w = parseWll(l.wll);
      if (w.fromKg != null) { l.wll = numIn(w.t); i.value = l.wll; meta(+i.dataset.w); const m = $('#meta' + i.dataset.w, view); if (m) m.insertAdjacentHTML('afterbegin', `<span class="ok-text">${esc(w.fromKg.toLocaleString('nl-NL'))} kg omgerekend naar ${esc(fmtT(w.t))}</span> · `); }
    }; });
    $$('[data-l]', view).forEach((i) => (i.oninput = () => { L(i, 'l').wl = i.value; meta(+i.dataset.l); }));
    $$('[data-del]', view).forEach((b) => (b.onclick = () => { st.lines.splice(+b.dataset.del, 1); drawLines(); }));
    const move = (from, to) => { if (to < 0 || to >= st.lines.length || from === to) return; const [x] = st.lines.splice(from, 1); st.lines.splice(to, 0, x); drawLines(); };
    $$('[data-up]', view).forEach((b) => (b.onclick = () => move(+b.dataset.up, +b.dataset.up - 1)));
    $$('[data-down]', view).forEach((b) => (b.onclick = () => move(+b.dataset.down, +b.dataset.down + 1)));
    $$('[data-grip]', view).forEach((g) => (g.ondragstart = (e) => { dragFrom = +g.dataset.grip; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragFrom)); e.dataTransfer.setDragImage(g.closest('.line-row'), 20, 20); } catch {} g.closest('.line-row').classList.add('dragging'); }));
    $$('[data-row]', view).forEach((r) => {
      r.ondragover = (e) => { if (dragFrom == null) return; e.preventDefault(); $$('.line-row', view).forEach((x) => x.classList.toggle('drop-target', x === r)); };
      r.ondragleave = () => r.classList.remove('drop-target');
      r.ondrop = (e) => { e.preventDefault(); const from = dragFrom; dragFrom = null; move(from, +r.dataset.row); };
      r.ondragend = () => { dragFrom = null; $$('.line-row', view).forEach((x) => x.classList.remove('dragging', 'drop-target')); };
    });
  };
  drawLines();
  $('#addS', view).onclick = () => { st.lines.push({ kind: 'soort', naam: '', wll: '', wl: '', qty: 1 }); drawLines(); $(`[data-n="${st.lines.length - 1}"]`, view)?.focus(); };
  $('#addK', view).onclick = () => { st.lines.push({ kind: 'krat', description: 'Grijze krat', qty: 1 }); drawLines(); };
  function showErr(m) { $('#err', view).innerHTML = notice('error', m); $('#err', view).scrollIntoView({ block: 'center' }); }
  function collectLines() {
    const lines = [];
    for (const l of st.lines) {
      const qty = Math.max(1, parseInt(l.qty, 10) || 1);
      if (l.kind === 'krat') { if (l.description?.trim()) lines.push({ id: l.id, kind: 'krat', description: l.description.trim(), qty }); continue; }
      const naam = normalizeNaam(l.naam).naam;
      if (!naam) continue;
      const w = parseWll(l.wll), wl = parseMeters(l.wl);
      if (w.bad) return `WLL bij "${naam}" is geen getal. Vul tonnen in, bijv. 9,5.`;
      if (Number.isNaN(wl)) return `Werklengte bij "${naam}" is geen getal. Vul meters in, bijv. 6.`;
      lines.push({ id: l.id, kind: 'soort', naam, wll_t: w.t, wl_m: wl, soort: lineSoort(naam, w.t), qty });
    }
    return lines;
  }
  $('#save', view).onclick = async () => {
    if (!String(st.name || '').trim()) return showErr('Geef het project een naam.');
    if (st.ends_on && st.starts_on && st.ends_on < st.starts_on) return showErr('De einddatum ligt vóór de begindatum.');
    const lines = collectLines(); if (typeof lines === 'string') return showErr(lines);
    $('#save', view).disabled = true;
    if (st.address.trim() && st.geoFor !== st.address.trim()) await doGeo();
    const hasPos = st.address.trim() && st.geoFor === st.address.trim() && st.lat != null;
    try {
      const pid = await store.saveProject({ id: isNew ? null : id, name: st.name, werkbon: (st.werkbon || '').trim(), _hadWerkbon: !!p?.werkbon && !copyOf, location_text: st.location_text, starts_on: st.starts_on, ends_on: st.ends_on || null, notes: st.notes,
        address: st.address.trim() || null, lat: hasPos ? st.lat : null, lng: hasPos ? st.lng : null, members: [...st.members], lines });
      toast(isNew ? 'Project aangemaakt' : 'Project opgeslagen');
      location.hash = `#/project/${pid}`;
    } catch (e) { $('#save', view).disabled = false; showErr('Opslaan mislukt. ' + errMsg(e)); }
  };
}

async function viewProject(id) {
  const view = layout({ tab: 'projecten', back: '#/projecten' });
  const p = await store.getProject(id);
  if (!p) { view.innerHTML = notice('error', 'Project niet gevonden.'); return; }
  const [items, loose, names, spots, notes] = await Promise.all([store.listProjectItems(id), store.listLoose({ projectId: id }), store.userNames().catch(() => ({})),
    store.listSpots(id).catch(() => null), store.listNotes(id).catch(() => null)]);
  const s = projectState(p, items, loose);
  const open = p.status === 'open';
  const late = open && isLate(p) && s.outstanding;
  const allBack = isAdmin() && open && !s.outstanding && (loose.length || await store.projectHadActivity(id).catch(() => false));
  const dmgLoose = loose.filter((x) => x.returned_at && x.return_condition && x.return_condition !== 'in_orde');
  const canDel = (by) => by === store.user.id || isAdmin();
  const chip = (i) => `<a class="sp-chip" href="#/item/${esc(i.id)}">${esc(displaySp(i))}</a>`;
  const lphoto = (x) => `<span class="thumb-sm" data-lphoto="${esc(x.photo_path)}" title="${esc(x.description)}"></span>`;
  const fotoChip = (x) => `<span class="foto-chip"><span class="thumb-sm" data-lphoto="${esc(x.photo_path)}"></span><span>alleen foto${x.qty > 1 ? ' × ' + x.qty : ''}</span>${isAdmin() ? `<button class="linkbtn" data-link="${esc(x.id)}">SP koppelen</button>` : ''}</span>`;
  const setupMissing = spots === null || notes === null;
  view.innerHTML = `
    <div class="proj-head">
      <div class="small muted">${esc(fmtDay(p.starts_on))}${p.ends_on ? ' – ' + esc(fmtDay(p.ends_on)) : ''}${p.location_text ? ` · ${esc(p.location_text)}` : ''}${open ? '' : ' · <b>afgerond</b>'}</div>
      <h2 class="page" style="margin:2px 0 4px">${esc(p.name)}</h2>
      ${p.werkbon ? `<div class="wb-tag">Werkbon ${esc(p.werkbon)}</div>` : ''}
      <div class="small muted">${p.members.map((m) => esc(names[m] || '?')).join(', ') || 'Nog niemand ingepland'}</div>
      ${p.address ? `<div class="addr-row">${I.pin}<span>${esc(p.address)}</span><a class="btn ghost small" href="${esc(routeUrl(p))}" target="_blank" rel="noopener">Route</a></div>
        ${p.lat != null ? '<div class="map-box mini" id="pmini"></div>' : ''}` : ''}
    </div>
    ${late ? notice('error', 'Te laat terug.', ` De einddatum was ${fmtDay(p.ends_on || p.starts_on)}; er staan nog ${s.outstanding} stuks uit.`) : ''}
    ${allBack ? `<div class="card allback">${notice('ok', 'Alles is terug.', ' Wil je het project afronden?')}<button class="btn red" id="finish">${I.check} Project afronden</button></div>` : ''}
    ${p.notes ? `<div class="plan-note"><div class="label">Notitie van planning</div><p>${esc(p.notes)}</p></div>` : ''}
    ${(() => { const tot = s.lines.reduce((n, l) => n + l.qty, 0), got = s.lines.reduce((n, l) => n + Math.min(l.done, l.qty), 0), pct = tot ? Math.round(got / tot * 100) : 0;
      return `<div class="card proj-status">
        ${tot ? `<div class="pbar-top"><b>${got === tot ? '✓ Paklijst compleet' : `Ingepakt ${got} van ${tot}`}</b><span class="muted">${s.outstanding ? `${s.outstanding} uitstaand` : 'niets uitstaand'}</span></div>
        <div class="pbar ${got === tot ? 'ok' : ''}"><span style="width:${pct}%"></span></div>` : `<div class="pbar-top"><b>Geen paklijst</b><span class="muted">${s.outstanding ? `${s.outstanding} uitstaand` : 'niets uitstaand'}</span></div>`}
        ${s.outstanding ? `<button class="btn red big" id="ret">${I.check} Retour melden (${s.outstanding})</button>` : ''}
      </div>`; })()}
    <h3 class="section">Paklijst</h3>
    <div class="pack">${s.lines.map((l) => `
      <div class="card pack-line">
        <div class="pack-top"><span class="item-name">${l.qty}× ${esc(lineTitle(l))}</span>
          <span class="count ${l.done >= l.qty ? 'ok' : ''}">${l.done >= l.qty ? '✓ ' : ''}${l.done} / ${l.qty}</span></div>
        ${l.got.length || l.fotos.length ? `<div class="pack-got">${l.kind === 'soort' ? l.got.map(chip).join('') + l.fotos.map(fotoChip).join('') : l.got.map(lphoto).join('')}</div>` : ''}
        ${open && l.done < l.qty ? (l.kind === 'soort'
          ? `<div class="pack-btns"><button class="btn outline-red small" data-scan="${esc(l.id)}">${I.scanText} Scan SP</button>
             <button class="btn ghost small" data-foto="${esc(l.id)}">${I.camera} Alleen foto</button></div>`
          : `<button class="btn outline-red small" data-krat="${esc(l.id)}">${I.camera} Foto + meenemen</button>`) : ''}
      </div>`).join('') || '<div class="card empty">Geen paklijst. Je kunt wel artikelen of extra spullen meenemen.</div>'}
    </div>
    ${s.extraItems.length || s.extraLoose.length ? `<h3 class="section">Extra meegenomen</h3>
      <div class="card pack-line"><div class="pack-got">${s.extraItems.map(chip).join('')}${s.extraLoose.map(lphoto).join('')}</div>
      <div class="small muted" style="margin-top:6px">${[...s.extraItems.map((i) => itemName(i)), ...s.extraLoose.map((x) => x.description + (x.qty > 1 ? ' × ' + x.qty : ''))].map(esc).join(' · ')}</div></div>` : ''}
    ${open ? `<div class="scan-row" style="margin-top:14px">
      <button class="btn ghost" id="addSp">${I.scanText} Ander artikel scannen</button>
      <button class="btn ghost" id="addExtra">${I.camera} Iets extra (foto)</button></div>` : ''}
    ${setupMissing ? (isAdmin() ? notice('warn', 'Database nog niet bijgewerkt.', ' Voer migratie_003_paklijst.sql uit in Supabase om plekken en notities te gebruiken.') : '') : `
    <h3 class="section">Waar staat het?</h3>
    <div class="spots">${spots.map((x) => `
      <div class="card spot">
        ${x.photo_path ? `<span class="thumb-lg" data-lphoto="${esc(x.photo_path)}"></span>` : `<span class="thumb-lg nophoto">${I.box}</span>`}
        <div class="main"><span class="place-tag">${esc(PLACES[x.place] || x.place)}</span>
          ${x.note ? `<div class="spot-note">${esc(x.note)}</div>` : ''}
          <div class="small muted">${esc(x.created_by_name)} · ${esc(fmtDateTime(x.created_at))}</div></div>
        ${canDel(x.created_by) ? `<button class="iconbtn" data-delspot="${esc(x.id)}" aria-label="Plek weghalen">✕</button>` : ''}
      </div>`).join('') || '<div class="card empty small">Nog niet vastgelegd waar de spullen staan.</div>'}</div>
    ${open ? `<button class="btn ghost" id="addSpot" style="margin-top:10px">${I.camera} Plek vastleggen</button>` : ''}
    <h3 class="section">Notities</h3>
    <div class="notes">${notes.map((n) => `
      <div class="card note"><div class="main"><div class="small muted">${esc(n.user_name)} · ${esc(fmtDateTime(n.created_at))}</div><div class="note-text">${esc(n.text)}</div></div>
        ${canDel(n.user_id) ? `<button class="iconbtn" data-delnote="${esc(n.id)}" aria-label="Notitie weghalen">✕</button>` : ''}</div>`).join('')}</div>
    <button class="btn ghost" id="noteOpen" style="margin-top:8px">${I.plus} Notitie schrijven</button>
    <div class="note-add" id="noteBox" hidden><textarea class="input" id="noteText" maxlength="1000" placeholder="Bijv. 1 sluiting pen loopt stroef"></textarea>
      <button class="btn red" id="addNote" disabled>Notitie plaatsen</button></div>`}
    ${isAdmin() && dmgLoose.length ? `<h3 class="section">Retour met schade of twijfel</h3><div class="spots">${dmgLoose.map((x) => `
      <div class="card spot"><span class="thumb-lg" data-lphoto="${esc(x.damage_photo_path || x.return_photo_path)}"></span>
        <div class="main"><span class="place-tag">${x.return_condition === 'twijfel' ? 'Twijfel' : 'Kapot'}</span><div class="spot-note">${esc(x.description)}</div>
        <div class="small">${esc(x.damage_note || x.return_note || (x.return_group && !x.damage_photo_path ? 'Schadefoto nog niet gemaakt' : ''))}</div>
        <div class="small muted">${esc(x.returned_by_name || '')} · ${esc(fmtDateTime(x.returned_at))}</div></div></div>`).join('')}</div>` : ''}
    ${isAdmin() ? `<h3 class="section">Planning</h3><div class="scan-row">
      <a class="btn ghost" href="#/project-bewerk/${esc(p.id)}">Bewerken</a>
      <a class="btn ghost" href="#/project-bewerk/kopie-${esc(p.id)}">Kopiëren</a>
      <a class="btn ghost" href="#/labels/${esc(p.id)}">${I.qr} QR-labels</a>
      <button class="btn ghost" id="status">${open ? 'Project afronden' : 'Heropenen'}</button></div>` : ''}`;
  if (p.lat != null && $('#pmini', view)) loadLeaflet().then((L) => { const el = $('#pmini', view); if (!el) return; const m = makeMap(L, el); L.marker([p.lat, p.lng], { icon: pinIcon(L, late) }).addTo(m); const b = addBase(L, m); b && (Math.abs(b[0] - p.lat) + Math.abs(b[1] - p.lng) > 0.002) ? m.fitBounds([b, [p.lat, p.lng]], { padding: [24, 24], maxZoom: 13 }) : m.setView([p.lat, p.lng], 13); setTimeout(() => m.invalidateSize(), 50); }).catch(() => { const el = $('#pmini', view); if (el) el.remove(); });
  const fin = $('#finish', view); if (fin) fin.onclick = async () => { try { await store.setProjectStatus(p.id, 'afgerond'); toast('Project afgerond'); viewProject(p.id); } catch (err) { toast(errMsg(err)); } };
  bindLoosePhotos(view);
  const lineById = (lid) => s.lines.find((l) => l.id === lid);
  $$('[data-scan]', view).forEach((b) => (b.onclick = () => projectScan(view, p, lineById(b.dataset.scan))));
  $$('[data-foto]', view).forEach((b) => (b.onclick = () => { const l = lineById(b.dataset.foto); looseForm(view, p, l, { kind: 'foto', remaining: l.qty - l.done }); }));
  $$('[data-krat]', view).forEach((b) => (b.onclick = () => looseForm(view, p, lineById(b.dataset.krat), { kind: 'krat' })));
  $$('[data-link]', view).forEach((b) => (b.onclick = () => { const x = loose.find((y) => y.id === b.dataset.link); linkForm(view, p, x, p.lines.find((l) => l.id === x.line_id)); }));
  const a = $('#addSp', view); if (a) a.onclick = () => projectScan(view, p, null);
  const e = $('#addExtra', view); if (e) e.onclick = () => looseForm(view, p, null, { kind: 'extra' });
  const sp = $('#addSpot', view); if (sp) sp.onclick = () => spotForm(view, p);
  $$('[data-delspot]', view).forEach((b) => (b.onclick = async () => {
    if (!confirm('Deze plek weghalen?')) return;
    try { await store.deleteSpot(b.dataset.delspot); viewProject(p.id); } catch (err) { toast(errMsg(err)); }
  }));
  $$('[data-delnote]', view).forEach((b) => (b.onclick = async () => {
    if (!confirm('Deze notitie weghalen?')) return;
    try { await store.deleteNote(b.dataset.delnote); viewProject(p.id); } catch (err) { toast(errMsg(err)); }
  }));
  const no = $('#noteOpen', view); if (no) no.onclick = () => { $('#noteBox', view).hidden = false; no.hidden = true; $('#noteText', view).focus(); };
  const nt = $('#noteText', view), nb = $('#addNote', view);
  if (nt && nb) {
    nt.oninput = () => (nb.disabled = !nt.value.trim());
    nb.onclick = async () => {
      nb.disabled = true;
      try { await store.addNote(p.id, nt.value); toast('Notitie geplaatst'); viewProject(p.id); }
      catch (err) { toast(errMsg(err)); nb.disabled = false; }
    };
  }
  const r = $('#ret', view);
  if (r) r.onclick = () => {
    view.innerHTML = `<h3 class="section" style="margin-top:4px">Uitstaand voor ${esc(p.name)}</h3><div id="picker"></div>`;
    returnPicker($('#picker', view), { entries: [...items.map((item) => ({ item })), ...loose.filter((x) => !x.returned_at).map((l) => ({ loose: l }))], emptyText: 'Niets uitstaand.', backTo: `#/project/${p.id}` });
  };
  const sb = $('#status', view);
  if (sb) sb.onclick = async () => {
    if (open && s.outstanding && !confirm(`Er staan nog ${s.outstanding} stuks uit voor dit project. Toch afronden?`)) return;
    try { await store.setProjectStatus(p.id, open ? 'afgerond' : 'open'); toast(open ? 'Project afgerond' : 'Project heropend'); viewProject(p.id); }
    catch (err) { toast(errMsg(err)); }
  };
}

// SP-artikel scannen voor een project (regel = verwachte soort, of null = vrij)
function projectScan(view, p, line) {
  view.innerHTML = `<h3 class="section" style="margin-top:4px">${esc(p.name)}</h3>
    <p class="step">${line ? `Scan een <b>${esc(lineTitle(line))}</b>.` : 'Scan het artikel dat mee gaat.'}</p><div id="f"></div>
    ${line ? `<button class="btn ghost" id="foto">${I.camera} SP niet leesbaar? Alleen foto</button>` : ''}
    <button class="btn ghost" id="back">Terug naar project</button>`;
  $('#back', view).onclick = () => viewProject(p.id);
  const fb = $('#foto', view); if (fb) fb.onclick = () => looseForm(view, p, line, { kind: 'foto', remaining: 1 });
  findStep($('#f', view), { onFound: (item, meta) => projectConfirm(view, p, line, item, meta) });
}

function projectConfirm(view, p, line, item, meta) {
  const wrongSoort = line && !itemMatchesLine(item, line);
  const blocked = item.status !== 'beschikbaar';
  view.innerHTML = `${scanNote(meta)}${itemCard(item)}
    ${item.status === 'uitgegeven' && item.holder_id === store.user.id ? notice('info', 'Staat al op jouw naam.', item.project_id === p.id ? ' En hoort al bij dit project.' : '') : ''}
    ${takeOverBlock(item)}
    ${item.status === 'quarantaine' ? notice('error', 'In quarantaine — niet uitleenbaar.', '') : ''}
    ${!blocked && wrongSoort ? notice('warn', `Dit is een ${itemName(item)}.`, ` De regel vraagt ${lineTitle(line)}. Je kunt het toch meenemen; het komt dan bij "Extra meegenomen".`) : ''}
    <div id="err"></div>
    <button id="ok" class="btn red big" ${blocked ? 'disabled' : ''}>${I.check} ${wrongSoort ? 'Toch meenemen' : 'Meenemen voor dit project'}</button>
    <button id="other" class="btn ghost">Ander nummer</button>
    <button id="back" class="btn ghost">Terug naar project</button>`;
  $('#other', view).onclick = () => projectScan(view, p, line);
  $('#back', view).onclick = () => viewProject(p.id);
  bindTakeOver(view, item, p.id, () => { toast(`${displaySp(item)} overgenomen`); viewProject(p.id); });
  $('#ok', view).onclick = async () => {
    $('#ok', view).disabled = true;
    try { await store.issueItem(item.id, { projectId: p.id }); toast(`${displaySp(item)} meegenomen`); viewProject(p.id); }
    catch (e) { $('#err', view).innerHTML = notice('error', 'Niet geregistreerd.', ' ' + errMsg(e)); $('#ok', view).disabled = false; }
  };
}

// Meenemen met een foto: krat, iets extra, of een paklijstartikel zonder (leesbaar) SP-nummer
function looseForm(view, p, line, { kind, remaining = 1, onBack = null, onDone = null }) {
  const askDesc = kind !== 'foto' || !line;
  const st = { description: kind === 'foto' ? (line ? lineTitle(line) : '') : line?.description || '', qty: Math.max(1, remaining), photoBlob: null, photoUrl: null, busy: false, progress: '', error: '' };
  const step = kind === 'foto' && !line ? 'Geen nummer bij de hand? Maak een foto en schrijf erbij wat het is. De foto wordt bewaard bij wat je meeneemt.'
    : kind === 'foto' ? `Maak een foto van de <b>${esc(lineTitle(line))}</b>. Geen SP-nummer nodig: de foto is genoeg. Kantoor kan het SP-nummer later koppelen.`
    : kind === 'krat' ? 'Maak een foto van de krat (liefst open, zodat je ziet wat erin zit).'
    : 'Iets zonder SP-nummer meenemen: foto, omschrijving en aantal.';
  const render = () => {
    const ready = st.photoBlob && st.description.trim() && !st.busy;
    view.innerHTML = `<h3 class="section" style="margin-top:4px">${p ? esc(p.name) : 'Meenemen met alleen een foto'}</h3>
      <p class="step">${step}</p>
      ${st.photoUrl ? `<img class="photo-preview" src="${st.photoUrl}" alt="Foto"><label class="btn ghost" for="lp" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
        : `<label class="photo-btn" for="lp">${I.camera}Maak foto<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
      <input id="lp" class="sr-only" type="file" accept="image/*" capture="environment">
      ${askDesc ? `<label class="field" style="margin-top:14px"><span>Omschrijving <span class="muted small">(verplicht)</span></span><input class="input" id="ld" maxlength="120" value="${esc(st.description)}" placeholder="${kind === 'krat' ? 'Bijv. grijze krat' : kind === 'foto' ? 'Bijv. rondstrop 2 t, 3 m, groen' : 'Bijv. 4 spanbanden geel'}"></label>` : ''}
      ${kind === 'krat' ? '' : `<label class="field" style="margin-top:${askDesc ? 0 : 14}px"><span>Aantal op deze foto</span><input class="input" id="lq" type="number" min="1" max="999" inputmode="numeric" value="${esc(st.qty)}"></label>`}
      ${st.error}
      ${st.busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(st.progress || 'Opslaan…')}</strong></div></div>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Meenemen</button>
      <button id="back" class="btn ghost">${p ? 'Terug naar project' : 'Terug'}</button>`;
    $('#lp', view).onchange = async (ev) => {
      const f = ev.target.files?.[0]; if (!f) return;
      try { st.photoBlob = await compressImage(f); st.photoUrl && URL.revokeObjectURL(st.photoUrl); st.photoUrl = URL.createObjectURL(st.photoBlob); st.error = ''; }
      catch (e) { st.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    };
    const d = $('#ld', view); if (d) d.oninput = (e) => { st.description = e.target.value; $('#ok', view).disabled = !(st.photoBlob && st.description.trim()); };
    const q = $('#lq', view); if (q) q.oninput = (e) => (st.qty = e.target.value);
    $('#back', view).onclick = () => (onBack ? onBack() : viewProject(p.id));
    $('#ok', view).onclick = async () => {
      st.busy = true; st.error = ''; render();
      try {
        const rec = await store.registerLoose({ projectId: p?.id || null, lineId: line?.id || null, kind, description: st.description, qty: kind === 'krat' ? 1 : parseInt(st.qty, 10) || 1, photoBlob: st.photoBlob, onProgress: (m) => { st.progress = m; render(); } });
        if (onDone) return onDone(rec);
        toast('Meegenomen'); viewProject(p.id);
      } catch (e) { st.busy = false; st.error = notice('error', 'Niet geregistreerd.', ' ' + errMsg(e)); render(); }
    };
  };
  render();
}

// Kantoor koppelt achteraf een SP-nummer aan iets dat met alleen een foto is meegenomen
function linkForm(view, p, x, line, back = () => viewProject(p.id)) {
  view.innerHTML = `<h3 class="section" style="margin-top:4px">SP koppelen</h3>
    <p class="step">${esc(x.issued_by_name)} nam dit mee met alleen een foto${line ? ` (${esc(lineTitle(line))})` : ''}${x.qty > 1 ? `, ${x.qty} stuks op de foto` : ''}. Welk SP-nummer is het?</p>
    <div id="ph" class="photo-wrap"></div><div id="f"></div>
    <button class="btn ghost" id="back">${p ? 'Terug naar project' : 'Terug'}</button>`;
  store.getLoosePhotoUrl(x.photo_path).then((url) => { $('#ph', view).innerHTML = `<img class="photo-preview" src="${esc(url)}" alt="Foto">`; }).catch(() => {});
  $('#back', view).onclick = back;
  findStep($('#f', view), { onFound: (item, meta) => {
    const wrong = line && !itemMatchesLine(item, line);
    view.innerHTML = `${scanNote(meta)}${itemCard(item)}
      ${item.status !== 'beschikbaar' ? notice('error', `${displaySp(item)} staat niet als beschikbaar.`, ` Status: ${STATUS_LABEL[item.status] || item.status}${item.holder_name ? ', bij ' + item.holder_name : ''}. Eerst corrigeren.`) : ''}
      ${wrong ? notice('warn', `Dit is een ${itemName(item)}.`, ` De regel vraagt ${lineTitle(line)}.`) : ''}
      ${item.status === 'beschikbaar' ? notice('info', `Komt op naam van ${x.issued_by_name}.`, x.qty > 1 ? ' De foto telt daarna één stuk minder.' : ' De foto-registratie wordt dan gesloten.') : ''}
      <div id="err"></div>
      <button id="ok" class="btn red big" ${item.status === 'beschikbaar' ? '' : 'disabled'}>${I.check} Koppelen</button>
      <button id="other" class="btn ghost">Ander nummer</button>
      <button id="back" class="btn ghost">${p ? 'Terug naar project' : 'Terug'}</button>`;
    $('#other', view).onclick = () => linkForm(view, p, x, line, back);
    $('#back', view).onclick = back;
    $('#ok', view).onclick = async () => {
      $('#ok', view).disabled = true;
      try { await store.linkLoose(x.id, item.id); toast(`${displaySp(item)} gekoppeld`); back(); }
      catch (e) { $('#err', view).innerHTML = notice('error', 'Koppelen mislukt.', ' ' + errMsg(e)); $('#ok', view).disabled = false; }
    };
  } });
}

// Waar staat het? Plek kiezen + foto en/of korte omschrijving
function spotForm(view, p) {
  const st = { place: '', note: '', photoBlob: null, photoUrl: null, busy: false, progress: '', error: '' };
  const render = () => {
    const ready = st.place && (st.photoBlob || st.note.trim()) && !st.busy;
    view.innerHTML = `<h3 class="section" style="margin-top:4px">${esc(p.name)}</h3>
      <p class="step">Waar staan de spullen? Dan kan een collega ze makkelijk terugvinden.</p>
      <div class="place-pick">${Object.entries(PLACES).map(([k, v]) => `<button type="button" data-place="${k}" class="${st.place === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${st.photoUrl ? `<img class="photo-preview" src="${st.photoUrl}" alt="Foto"><label class="btn ghost" for="sp" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
        : `<label class="photo-btn" for="sp">${I.camera}Foto van de plek<span class="small muted" style="font-weight:400">Aanrader</span></label>`}
      <input id="sp" class="sr-only" type="file" accept="image/*" capture="environment">
      <label class="field" style="margin-top:14px"><span>Waar precies?</span><input class="input" id="sn" maxlength="200" value="${esc(st.note)}" placeholder="Bijv. achter in hal 2, naast stelling B"></label>
      ${st.error}
      ${st.busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(st.progress || 'Opslaan…')}</strong></div></div>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Plek opslaan</button>
      <button id="back" class="btn ghost">Terug naar project</button>`;
    $$('[data-place]', view).forEach((b) => (b.onclick = () => { st.place = b.dataset.place; render(); }));
    $('#sp', view).onchange = async (ev) => {
      const f = ev.target.files?.[0]; if (!f) return;
      try { st.photoBlob = await compressImage(f); st.photoUrl && URL.revokeObjectURL(st.photoUrl); st.photoUrl = URL.createObjectURL(st.photoBlob); st.error = ''; }
      catch (e) { st.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    };
    $('#sn', view).oninput = (e) => { st.note = e.target.value; $('#ok', view).disabled = !(st.place && (st.photoBlob || st.note.trim())); };
    $('#back', view).onclick = () => viewProject(p.id);
    $('#ok', view).onclick = async () => {
      st.busy = true; st.error = ''; render();
      try { await store.addSpot({ projectId: p.id, place: st.place, note: st.note, photoBlob: st.photoBlob, onProgress: (m) => { st.progress = m; render(); } }); toast('Plek opgeslagen'); viewProject(p.id); }
      catch (e) { st.busy = false; st.error = notice('error', 'Niet opgeslagen.', ' ' + errMsg(e)); render(); }
    };
  };
  render();
}

// ---------- Kaart (Leaflet + OpenStreetMap) en adres zoeken ----------
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return (leafletP ||= new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
    sc.onload = () => res(window.L); sc.onerror = () => { leafletP = null; rej(new Error('De kaart kon niet laden. Controleer de internetverbinding.')); };
    document.head.appendChild(sc);
  }));
}
const BASE = CONFIG.BASE || null;
// Vestiging: getekend als cirkel (geen stijlbestand nodig) met vast naamlabel
function addBase(L, map) {
  if (!BASE) return null;
  const ll = [BASE.lat, BASE.lng];
  L.circleMarker(ll, { radius: 11, color: '#ffffff', weight: 3, fillColor: '#C8102E', fillOpacity: 1 }).addTo(map)
    .bindPopup(`<b>${esc(BASE.name)}</b><br>${esc(BASE.address)}<br><span style="color:#777">Vestiging</span>`)
    .bindTooltip('Heros Moerdijk', { permanent: true, direction: 'right', offset: [12, 0], className: 'base-label' });
  L.circleMarker(ll, { radius: 4, color: '#ffffff', weight: 0, fillColor: '#ffffff', fillOpacity: 1, interactive: false }).addTo(map);
  return ll;
}
const pinIcon = (L, late) => L.divIcon({ className: '', html: `<span class="map-pin ${late ? 'late' : ''}"></span>`, iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -24] });
function makeMap(L, el) {
  const map = L.map(el, { scrollWheelZoom: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  return map;
}
const routeUrl = (p) => (p.lat != null && p.lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address || '')}`);

// Adres -> coördinaten. Eerst PDOK (officieel Nederlands adresregister), daarna OpenStreetMap (België/Duitsland).
async function geocode(q) {
  const get = async (url) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
    try { const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } }); return await r.json(); } finally { clearTimeout(t); }
  };
  let pdok = null;
  try {
    const j = await get('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=1&fl=weergavenaam,centroide_ll,type&q=' + encodeURIComponent(q));
    const d = j.response?.docs?.[0], m = d?.centroide_ll?.match(/POINT\(([-\d.]+) ([-\d.]+)\)/);
    if (m) pdok = { lat: +m[2], lng: +m[1], label: d.weergavenaam, exact: d.type === 'adres' || d.type === 'postcode', rough: d.type === 'gemeente' || d.type === 'woonplaats' || d.type === 'provincie' };
  } catch {}
  if (pdok && !pdok.rough) return pdok;
  try {
    const j = await get('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=nl,be,de&accept-language=nl&q=' + encodeURIComponent(q));
    if (j[0]) return { lat: +j[0].lat, lng: +j[0].lon, label: j[0].display_name, exact: !!j[0].address?.house_number || j[0].addresstype === 'building' };
  } catch {}
  return pdok;
}

async function projectsMap(el, list, names, outCount) {
  const withPos = list.filter((p) => p.lat != null && p.lng != null);
  const without = list.filter((p) => p.lat == null || p.lng == null);
  el.innerHTML = `<div class="map-box" id="pmap"></div>
    <div class="map-legend">${BASE ? '<span><i class="lg-base"></i>Vestiging Heros Moerdijk</span>' : ''}<span><i class="lg-pin"></i>Klus</span><span><i class="lg-late"></i>Te laat terug</span></div>
    ${without.length ? `<p class="small muted" style="margin:10px 2px">Zonder adres: ${without.map((p) => `<a href="#/project/${esc(p.id)}">${esc(p.name)}</a>`).join(', ')}</p>` : ''}`;
  if (!withPos.length && !BASE) { $('#pmap', el).innerHTML = '<div class="map-empty">Nog geen projecten met een adres. Vul bij "Bewerken" een adres in.</div>'; return; }
  try {
    const L = await loadLeaflet();
    const map = makeMap(L, $('#pmap', el));
    const base = addBase(L, map);
    const pts = withPos.map((p) => {
      const late = isLate(p) && outCount[p.id];
      L.marker([p.lat, p.lng], { icon: pinIcon(L, late) }).addTo(map).bindPopup(`<b>${esc(p.name)}</b><br>${p.werkbon ? 'Werkbon ' + esc(p.werkbon) + '<br>' : ''}${esc(fmtDay(p.starts_on))}${p.ends_on ? ' – ' + esc(fmtDay(p.ends_on)) : ''}<br>
        ${esc(p.members.map((m) => names[m] || '?').join(', ') || 'Nog niemand ingepland')}<br>${outCount[p.id] ? `${outCount[p.id]} uitstaand${late ? ' · <b style="color:#C8102E">te laat</b>' : ''}<br>` : ''}
        <a href="#/project/${esc(p.id)}">Open project</a> · <a href="${esc(routeUrl(p))}" target="_blank" rel="noopener">Route</a>`);
      return [p.lat, p.lng];
    });
    const all = base ? [base, ...pts] : pts;
    all.length === 1 ? map.setView(all[0], 11) : map.fitBounds(all, { padding: [30, 30], maxZoom: 13 });
    if (!withPos.length) el.insertAdjacentHTML('beforeend', '<p class="small muted" style="margin:10px 2px">Nog geen open klussen met een adres. Vul bij een project een adres in om het hier te zien.</p>');
    setTimeout(() => map.invalidateSize(), 50);
  } catch (e) { $('#pmap', el).innerHTML = `<div class="map-empty">${esc(errMsg(e))}</div>`; }
}

// ---------- Vind item (route #/waar) ----------
function viewWhere() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Vind item' });
  findStep(view, {
    stepText: 'Scan of typ het SP-nummer. Je ziet waar het nu is.',
    onFound: async (item, meta) => {
      let p = null, spots = [];
      if (item.project_id) { p = await store.getProject(item.project_id).catch(() => null); spots = p ? await store.listSpots(p.id).catch(() => []) : []; }
      const sp = spots[0];
      view.innerHTML = `${scanNote(meta)}${itemCard(item)}
        ${item.status === 'beschikbaar' ? notice('ok', `Beschikbaar in ${item.location || store.location}.`, '') : ''}
        ${item.status === 'quarantaine' ? notice('warn', 'In quarantaine bij kantoor.', ' Wacht op controle.') : ''}
        ${item.status === 'uitgegeven' ? notice('info', `Bij ${item.holder_name || 'onbekend'}`, ` sinds ${fmtDateTime(item.status_since)}${p ? `, voor project ${p.name}` : ''}.`) : ''}
        ${p ? `<a class="proj-card" href="#/project/${esc(p.id)}" style="margin-top:12px"><div class="item-name">${esc(p.name)}</div><div class="item-sub">${p.werkbon ? 'Werkbon ' + esc(p.werkbon) + ' · ' : ''}${esc(fmtDay(p.starts_on))}${p.address ? ' · ' + esc(p.address) : p.location_text ? ' · ' + esc(p.location_text) : ''}</div></a>` : ''}
        ${sp ? `<h3 class="section">Laatst gezien</h3><div class="card spot">${sp.photo_path ? `<span class="thumb-lg" data-lphoto="${esc(sp.photo_path)}"></span>` : ''}<div class="main"><span class="place-tag">${esc(PLACES[sp.place] || sp.place)}</span>${sp.note ? `<div class="spot-note">${esc(sp.note)}</div>` : ''}<div class="small muted">${esc(sp.created_by_name)} · ${esc(fmtDateTime(sp.created_at))}</div></div></div>` : ''}
        <button class="btn red big" id="again" style="margin-top:16px">${I.search} Ander nummer zoeken</button>
        <a class="btn ghost" href="#/item/${esc(item.id)}">Geschiedenis van dit artikel</a>`;
      bindLoosePhotos(view);
      $('#again', view).onclick = () => viewWhere();
    },
  });
  whoHasList(view);
}

// "Wie heeft wat mee?": per collega de artikelen en losse spullen die op zijn naam staan
async function whoHasList(view) {
  const box = document.createElement('div'); box.className = 'who-has'; view.appendChild(box);
  box.innerHTML = '<h3 class="section">Wie heeft wat mee?</h3><div class="card empty small"><span class="spinner"></span> Laden…</div>';
  try {
    const [out, loose, pm] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ open: true }).catch(() => []), projectMap()]);
    const people = new Map();
    const add = (id, name, e) => { const k = id || name || '?'; const p = people.get(k) || people.set(k, { id, name: name || 'Onbekend', list: [] }).get(k); p.list.push(e); };
    out.forEach((i) => add(i.holder_id, i.holder_name, { item: i, pid: i.project_id, since: i.status_since }));
    loose.forEach((l) => add(l.issued_by, l.issued_by_name, { loose: l, pid: l.project_id, since: l.issued_at }));
    const list = [...people.values()].sort((a, b) => (a.id === store.user.id ? -1 : b.id === store.user.id ? 1 : b.list.length - a.list.length || a.name.localeCompare(b.name, 'nl')));
    if (!list.length) { box.innerHTML = '<h3 class="section">Wie heeft wat mee?</h3><div class="card empty">Er staat niets uit. Alles is binnen.</div>'; return; }
    const total = list.reduce((n, p) => n + p.list.length, 0);
    const row = (e) => {
      const p = pm[e.pid], late = p && isLate(p);
      const sub = [p ? esc(p.name) : 'geen project', 'sinds ' + esc(fmtDate(e.since))].join(' · ');
      return e.item
        ? `<a class="who-row" href="#/item/${esc(e.item.id)}"><span class="who-main"><b>${esc(itemName(e.item))}</b><span class="who-code">${esc(displaySp(e.item))}</span><span class="who-sub">${sub}</span></span>${late ? lateTag() : ''}</a>`
        : `<a class="who-row" href="#/project/${esc(e.pid || '')}"><span class="who-main"><b>${esc(e.loose.description)}${e.loose.qty > 1 ? ' × ' + e.loose.qty : ''}</b><span class="who-code">${e.loose.kind === 'krat' ? 'krat' : e.loose.kind === 'foto' ? 'alleen foto' : 'los'}</span><span class="who-sub">${sub}</span></span>${late ? lateTag() : ''}</a>`;
    };
    box.innerHTML = `<h3 class="section">Wie heeft wat mee? <span class="muted">${total} ${total === 1 ? 'stuk' : 'stuks'} bij ${list.length} ${list.length === 1 ? 'collega' : 'collega\'s'}</span></h3>
      <input class="input who-filter" id="whoQ" type="search" placeholder="Filter op naam, artikel of nummer">
      <div class="who-list">${list.map((p, k) => { const nLate = p.list.filter((e) => pm[e.pid] && isLate(pm[e.pid])).length;
        return `<details class="card who-person" data-k="${k}" ${p.id === store.user.id ? 'open' : ''}>
          <summary><span class="avatar">${esc(initials(p.name))}</span><span class="who-name"><b>${esc(p.name)}${p.id === store.user.id ? ' (jij)' : ''}</b><span class="muted small">${p.list.length} ${p.list.length === 1 ? 'stuk' : 'stuks'}${nLate ? ` · <span class="late-text">${nLate} te laat</span>` : ''}</span></span></summary>
          <div class="who-items">${p.list.sort((a, b) => (a.since || '').localeCompare(b.since || '')).map(row).join('')}</div></details>`; }).join('')}</div>`;
    $('#whoQ', box).oninput = (ev) => {
      const q = ev.target.value.trim().toLowerCase();
      $$('.who-person', box).forEach((d) => {
        const p = list[+d.dataset.k];
        const hitName = p.name.toLowerCase().includes(q);
        let any = false;
        $$('.who-row', d).forEach((r) => { const ok = !q || hitName || r.textContent.toLowerCase().includes(q); r.hidden = !ok; any ||= ok; });
        d.hidden = !any; if (q && any) d.open = true;
      });
    };
  } catch (e) { box.innerHTML = `<h3 class="section">Wie heeft wat mee?</h3>${notice('error', 'Kon de lijst niet laden.', ' ' + errMsg(e))}`; }
}

// ---------- QR-labels voor kratten (Dymo) ----------
let qrP = null;
function loadQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return (qrP ||= new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
    sc.onload = () => res(window.qrcode); sc.onerror = () => { qrP = null; rej(new Error('QR-code kon niet laden. Controleer de internetverbinding.')); };
    document.head.appendChild(sc);
  }));
}
const LABEL_SIZES = { '99012': { w: 89, h: 36, name: 'Dymo 99012 — 89 × 36 mm' }, '11354': { w: 57, h: 32, name: 'Dymo 11354 — 57 × 32 mm' }, '11352': { w: 54, h: 25, name: 'Dymo 11352 — 54 × 25 mm' } };
async function viewLabels(id) {
  const view = layout({ tab: 'projecten', back: `#/project/${id}`, title: 'Labels printen' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/planning.'); return; }
  const p = await store.getProject(id);
  if (!p) { view.innerHTML = notice('error', 'Project niet gevonden.'); return; }
  const krat = p.lines.filter((l) => l.kind === 'krat').reduce((n, l) => n + l.qty, 0) || 1;
  const st = { n: krat, size: localStorage.getItem('heros.label') || '99012' };
  const url = location.origin + location.pathname + '#/project/' + p.id;
  view.innerHTML = `
    <p class="step">Plak een label op elke krat. Scannen met de camera van de telefoon opent dit project, met paklijst en waar het staat.</p>
    <div class="card">
      <label class="field"><span>Labelrol</span><select class="input" id="lsize">${Object.entries(LABEL_SIZES).map(([k, v]) => `<option value="${k}" ${st.size === k ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Aantal labels</span><input class="input" id="ln" type="number" min="1" max="50" inputmode="numeric" value="${st.n}"></label>
    </div>
    <div id="lprev" class="label-sheet"></div>
    <div id="lerr"></div>
    <button class="btn red big" id="print">${I.qr} Printen</button>
    <p class="small muted">Tip: kies in het printvenster de Dymo-printer en het juiste labelformaat, schaal 100%.</p>`;
  const draw = async () => {
    try {
      const qrcode = await loadQr();
      const q = qrcode(0, 'M'); q.addData(url); q.make();
      const svg = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      const sz = LABEL_SIZES[st.size];
      $('#lprev', view).innerHTML = Array.from({ length: st.n }, (_, i) => `
        <div class="qr-label" style="width:${sz.w}mm;height:${sz.h}mm"><div class="qr">${svg}</div>
          <div class="qr-tx"><div class="qr-brand">HEROS · krat</div><div class="qr-name">${esc(p.name)}</div><div class="qr-sub">${p.werkbon ? 'WB ' + esc(p.werkbon) + ' · ' : ''}${esc(fmtDay(p.starts_on))}${st.n > 1 ? ` · ${i + 1}/${st.n}` : ''}</div></div></div>`).join('');
      let ps = document.getElementById('label-page'); if (!ps) { ps = document.createElement('style'); ps.id = 'label-page'; document.head.appendChild(ps); }
      ps.textContent = `@media print { @page { size: ${sz.w}mm ${sz.h}mm; margin: 0; } }`;
    } catch (e) { $('#lerr', view).innerHTML = notice('error', errMsg(e)); }
  };
  $('#lsize', view).onchange = (e) => { st.size = e.target.value; try { localStorage.setItem('heros.label', st.size); } catch {} draw(); };
  $('#ln', view).oninput = (e) => { st.n = Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)); draw(); };
  $('#print', view).onclick = () => { document.body.classList.add('printing-labels'); window.print(); setTimeout(() => document.body.classList.remove('printing-labels'), 500); };
  draw();
}

// ---------- App op het beginscherm ----------
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
function a2hsSteps() {
  return `<div class="a2hs-steps">
    <div><b>iPhone (Safari)</b><ol><li>Tik onderin op de deelknop (vierkant met pijl omhoog).</li><li>Kies <b>Zet op beginscherm</b>.</li><li>Tik op <b>Voeg toe</b>.</li></ol></div>
    <div><b>Android (Chrome)</b><ol><li>Tik rechtsboven op ⋮.</li><li>Kies <b>App installeren</b> of <b>Toevoegen aan startscherm</b>.</li><li>Bevestig.</li></ol></div></div>`;
}
function a2hsBanner(el) {
  if (!el || isStandalone() || !window.matchMedia?.('(pointer: coarse)').matches) return;
  try { if (localStorage.getItem('heros.a2hs') === 'weg') return; } catch {}
  el.innerHTML = `<div class="card a2hs"><div class="a2hs-top"><b>Zet de app op je beginscherm</b><button class="iconbtn" id="a2x" aria-label="Niet meer tonen">✕</button></div>
    <p class="small muted" style="margin:4px 0 8px">Dan opent hij als een echte app, zonder adresbalk.</p>
    <details><summary>Zo doe je dat${IS_IOS ? ' op je iPhone' : ''}</summary>${a2hsSteps()}</details></div>`;
  $('#a2x', el).onclick = () => { try { localStorage.setItem('heros.a2hs', 'weg'); } catch {} el.innerHTML = ''; };
}

// ---------- Kantoor: uitstaand per medewerker ----------
async function viewOutstanding() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Uitstaand per medewerker', wide: true });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  const [out, loose, pm] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ open: true }).catch(() => []), projectMap()]);
  const lateOf = (pid) => (pid && isLate(pm[pid]) ? ' ' + lateTag() : '');
  const nLate = [...out, ...loose].filter((x) => x.project_id && isLate(pm[x.project_id])).length;
  const groups = new Map();
  out.forEach((i) => { const k = i.holder_name || 'Onbekend'; (groups.get(k) || groups.set(k, []).get(k)).push(i); });
  loose.forEach((l) => { const k = l.issued_by_name || 'Onbekend'; (groups.get(k) || groups.set(k, []).get(k)).push({ loose: l }); });
  const names = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  view.innerHTML = `
    <p class="sub">${out.length + loose.length} stuks uitstaand, bij ${names.length} medewerker${names.length === 1 ? '' : 's'}.${nLate ? ` <b class="late-text">${nLate} te laat terug.</b>` : ''}</p>
    <a class="btn ghost small" href="#/activiteit" style="margin-bottom:16px">Retourfoto's controleren (Activiteit → Retour)</a>
    ${names.length ? names.map((n) => { const g0 = groups.get(n)[0], uidOf = g0.loose ? g0.loose.issued_by : g0.holder_id; return `
      <div class="out-head"><h3 class="section">${esc(n)} <span class="muted">(${groups.get(n).length})</span></h3>${uidOf ? `<a class="btn ghost small" href="#/overzetten/${esc(uidOf)}">${I.swap} Overzetten</a>` : ''}</div>
      <div class="list">${groups.get(n).sort((a, b) => (a.status_since || a.loose?.issued_at || '').localeCompare(b.status_since || b.loose?.issued_at || '')).map((i) => i.loose
        ? `${pm[i.loose.project_id] ? `<a href="#/project/${esc(i.loose.project_id)}">` : '<div class="row">'}<div class="main"><div class="item-name">${esc(i.loose.description)}${i.loose.qty > 1 ? ' × ' + i.loose.qty : ''}</div><div class="item-sub">${i.loose.kind === 'krat' ? 'Krat' : i.loose.kind === 'foto' ? 'Alleen foto' : 'Los'} · sinds ${esc(fmtDate(i.loose.issued_at))}${pm[i.loose.project_id] ? ' · ' + esc(pm[i.loose.project_id].name) : ''}${lateOf(i.loose.project_id)}</div>${i.loose.kind === 'foto' ? `<button type="button" class="btn ghost small link-sp" data-link="${esc(i.loose.id)}">SP koppelen</button>` : ''}</div><span class="thumb-sm" data-lphoto="${esc(i.loose.photo_path)}"></span>${pm[i.loose.project_id] ? '</a>' : '</div>'}`
        : `<a href="#/item/${esc(i.id)}">${itemLine(i, `${esc(fmtKg(i.wll_kg))} · sinds ${esc(fmtDate(i.status_since))}${pm[i.project_id] ? ' · ' + esc(pm[i.project_id].name) : ''}${lateOf(i.project_id)}`)}</a>`).join('')}
      </div>`; }).join('') : '<div class="card empty">Er staat niets uit.</div>'}`;
  bindLoosePhotos(view);
  $$('[data-link]', view).forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const x = loose.find((y) => y.id === b.dataset.link); linkForm(view, pm[x.project_id] || null, x, null, () => viewOutstanding()); }));
}

// ---------- Doorgeven met akkoord ----------
// De houder (of kantoor/planning) kiest een collega; het blijft op de oude naam
// staan tot de ontvanger op "Akkoord" tikt (beginscherm → Doorgeven).
const hoName = (h) => (h.item ? `${itemName(h.item)} · ${displaySp(h.item)}` : h.loose ? `${h.loose.description}${h.loose.qty > 1 ? ' × ' + h.loose.qty : ''} · ${h.loose.kind === 'krat' ? 'krat' : 'los'}` : 'Onbekend');
async function handoverForm(view, entries, { backTo }) {
  const back = () => (location.hash === backTo ? route() : (location.hash = backTo));
  const users = (await store.listUsers()).filter((u) => u.active !== false && !u.deleted);
  const holders = [...new Set(entries.map((e) => (e.item ? e.item.holder_id : e.loose.issued_by)))];
  const holderNames = [...new Set(entries.map((e) => (e.item ? e.item.holder_name : e.loose.issued_by_name) || 'onbekend'))];
  const choices = users.filter((u) => !(holders.length === 1 && u.id === holders[0]));
  let to = null, q = '', busy = false, err = '';
  let officeOpen = false;
  const userBtn = (u) => `<button type="button" class="pick-user ${to?.id === u.id ? 'on' : ''}" data-u="${esc(u.id)}"><span class="avatar">${esc(initials(u.name))}</span><span class="pu-name">${esc(u.name)}</span>${to?.id === u.id ? `<span class="pu-check">${I.check}</span>` : ''}</button>`;
  const list = () => {
    const ql = q.trim().toLowerCase();
    const shown = choices.filter((u) => !ql || u.name.toLowerCase().includes(ql)).sort((a, b) => a.name.localeCompare(b.name, 'nl'));
    const floor = shown.filter((u) => u.role !== 'admin'), office = shown.filter((u) => u.role === 'admin');
    if (!shown.length) return '<div class="card empty small">Geen collega gevonden.</div>';
    const open = officeOpen || !!ql || office.some((u) => u.id === to?.id);
    return `<div class="pick-users">${floor.length ? floor.map(userBtn).join('') : '<div class="pick-empty muted small">Geen collega op de werkvloer gevonden.</div>'}</div>
      ${office.length ? `<details class="pick-office" ${open ? 'open' : ''}><summary><span>Kantoor / planning</span><span class="muted">${office.length}</span></summary><div class="pick-users">${office.map(userBtn).join('')}</div></details>` : ''}`;
  };
  const bindList = () => {
    $$('[data-u]', view).forEach((b) => (b.onclick = () => { to = choices.find((u) => u.id === b.dataset.u); const n = $('#hoNote', view)?.value || ''; render(); $('#hoNote', view).value = n; }));
    const d = $('.pick-office', view); if (d) d.ontoggle = () => { if (!q) officeOpen = d.open; };
  };
  const render = () => {
    view.innerHTML = `
      <p class="step">${entries.length} ${entries.length === 1 ? 'stuk' : 'stuks'} doorgeven. Aan wie?</p>
      <input class="input" id="hoQ" type="search" placeholder="Zoek collega" value="${esc(q)}" autocomplete="off">
      <div id="hoList">${list()}</div>
      <label class="field" style="margin-top:12px"><span>Notitie voor ${to ? esc(to.name.split(' ')[0]) : 'de collega'} (optioneel)</span><input class="input" id="hoNote" placeholder="Bijv. ligt in de bus" maxlength="200"></label>
      ${notice('info', `Het blijft op naam van ${holderNames.join(', ')} tot ${to ? to.name : 'de collega'} op Akkoord tikt.`, ' Het verzoek staat bovenaan het beginscherm van de ontvanger.')}
      <div class="small muted" style="margin:6px 2px 0">${entries.map((e) => esc(entryName(e))).join(' · ')}</div>
      ${err}
      <div style="margin-top:16px">
        <button class="btn red big" id="hoGo" ${!to || busy ? 'disabled' : ''}>${busy ? '<span class="spinner"></span> Versturen…' : `${I.swap} ${to ? `Doorgeven aan ${esc(to.name.split(' ')[0])}` : 'Kies eerst een collega'} (${entries.length})`}</button>
        <button class="btn ghost" id="hoBack">Terug</button>
      </div>`;
    const qi = $('#hoQ', view);
    qi.oninput = () => { q = qi.value; $('#hoList', view).innerHTML = list(); bindList(); };
    bindList();
    $('#hoBack', view).onclick = back;
    $('#hoGo', view).onclick = async () => {
      const note = $('#hoNote', view).value;
      busy = true; err = ''; render(); $('#hoNote', view).value = note;
      try {
        await store.offerHandover({ items: entries.filter((e) => e.item).map((e) => e.item.id), loose: entries.filter((e) => e.loose).map((e) => e.loose.id), to: to.id, note });
        view.innerHTML = `
          <div class="success"><div class="big-ic ok">${I.swap}</div><h2>Wacht op akkoord van ${esc(to.name)}</h2>
            <p class="muted" style="margin:4px 0">${entries.length} ${entries.length === 1 ? 'stuk' : 'stuks'} aangeboden. Zodra ${esc(to.name.split(' ')[0])} op Akkoord tikt, staat het op zijn naam.</p>
            <p class="muted" style="margin:4px 0">Tot die tijd blijft het op naam van ${esc(holderNames.join(', '))}.</p></div>
          <div style="margin-top:18px"><a class="btn red big" href="#/doorgeven">Openstaande verzoeken</a><a class="btn ghost" href="#/home">Naar start</a></div>`;
      } catch (e) { busy = false; err = notice('error', 'Niet doorgegeven.', ' ' + errMsg(e)); render(); }
    };
  };
  render();
}

async function viewHandovers() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Doorgeven' });
  view.innerHTML = '<div class="card empty"><span class="spinner"></span> Laden…</div>';
  const [all, pm] = await Promise.all([store.listHandovers(), projectMap()]);
  const me = store.user.id;
  const inc = all.filter((h) => h.to_id === me);
  const outg = all.filter((h) => h.to_id !== me && (h.from_id === me || h.created_by === me));
  const rest = isAdmin() ? all.filter((h) => h.to_id !== me && h.from_id !== me && h.created_by !== me) : [];
  const sel = new Set(inc.map((h) => h.id));
  const proj = (h) => { const pid = h.item?.project_id || h.loose?.project_id; return pm[pid] ? ' · ' + esc(pm[pid].name) : ''; };
  const outRow = (h) => `<div class="ho-row"><span class="main"><span class="item-name">${esc(hoName(h))}</span><span class="item-sub">aan <b>${esc(h.to_name)}</b>${h.from_id !== me ? ` · van ${esc(h.from_name)}` : ''} · ${esc(fmtDateTime(h.created_at))}${proj(h)}</span></span><button class="btn ghost small" data-cancel="${esc(h.id)}">Intrekken</button></div>`;
  const byFrom = new Map(); inc.forEach((h) => { const k = h.from_name + (h.created_by !== h.from_id ? ` (via ${h.created_by_name})` : ''); (byFrom.get(k) || byFrom.set(k, []).get(k)).push(h); });
  view.innerHTML = `
    <div id="hoMsg"></div>
    <button class="btn red big" id="hoNew">${I.swap} Iets doorgeven aan een collega</button>
    <h3 class="section" style="margin-top:18px">Voor jou <span class="muted">(${inc.length})</span></h3>
    ${inc.length ? `${[...byFrom.entries()].map(([from, list]) => `
      <div class="card ho-group"><div class="ho-from"><span class="avatar">${esc(initials(from))}</span><b>${esc(from)}</b><span class="muted small">wil ${list.length} ${list.length === 1 ? 'stuk' : 'stuks'} aan je doorgeven</span></div>
        ${list.map((h) => `<label class="row ho-in"><input type="checkbox" data-hs="${esc(h.id)}" checked><span class="main"><span class="item-name">${esc(hoName(h))}</span><span class="item-sub">${esc(fmtDateTime(h.created_at))}${proj(h)}</span>${h.note ? `<span class="ho-note">“${esc(h.note)}”</span>` : ''}</span></label>`).join('')}
      </div>`).join('')}
      <button class="btn red big" id="hoAcc">${I.check} Akkoord (${inc.length})</button>
      <button class="btn ghost" id="hoDec">Weigeren</button>` : '<div class="card empty">Er staat niets voor je klaar.</div>'}
    ${outg.length ? `<h3 class="section">Wacht op akkoord <span class="muted">(${outg.length})</span></h3><div class="card ho-list">${outg.map(outRow).join('')}</div>` : ''}
    ${rest.length ? `<h3 class="section">Alle andere verzoeken <span class="muted">(${rest.length})</span></h3><div class="card ho-list">${rest.map(outRow).join('')}</div>` : ''}`;
  $('#hoNew', view).onclick = async () => {
    view.innerHTML = '<div class="card empty"><span class="spinner"></span> Laden…</div>';
    const [items, loose] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: me, open: true }).catch(() => [])]);
    const hoOf = (k) => all.find((h) => (h.item_id || 'L:' + h.loose_id) === k);
    const entries = [...items.filter((i) => i.holder_id === me).map((item) => ({ item, ho: hoOf(item.id) })), ...loose.map((l) => ({ loose: l, ho: hoOf('L:' + l.id) }))];
    view.innerHTML = `<p class="step">Wat geef je door? Vink aan en kies daarna de collega.</p><div id="picker"></div><button class="btn ghost" id="hoBackList">Terug</button>`;
    $('#hoBackList', view).onclick = () => viewHandovers();
    returnPicker($('#picker', view), { entries, emptyText: 'Er staat niets op jouw naam om door te geven.', backTo: '#/doorgeven', mode: 'handover', preselect: false });
  };
  const acc = $('#hoAcc', view), dec = $('#hoDec', view);
  const sync = () => { if (acc) { acc.disabled = !sel.size; acc.innerHTML = `${I.check} Akkoord (${sel.size})`; } if (dec) { dec.disabled = !sel.size; dec.textContent = `Weigeren${sel.size ? ` (${sel.size})` : ''}`; } };
  $$('[data-hs]', view).forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.dataset.hs) : sel.delete(c.dataset.hs); sync(); }));
  const act = async (fn, okText) => {
    acc.disabled = dec.disabled = true;
    try { const n = await fn([...sel]); toast(okText(n)); await viewHandovers(); }
    catch (e) { $('#hoMsg', view).innerHTML = notice('error', 'Niet gelukt.', ' ' + errMsg(e)); sync(); }
  };
  if (acc) acc.onclick = () => act((ids) => store.acceptHandover(ids), (n) => n === sel.size ? `${n} ${n === 1 ? 'stuk staat' : 'stuks staan'} nu op jouw naam` : `${n} overgenomen; ${sel.size - n} was intussen al retour of verplaatst`);
  if (dec) dec.onclick = () => { if (confirm(`${sel.size} ${sel.size === 1 ? 'stuk' : 'stuks'} weigeren? Het blijft dan op naam van de collega.`)) act((ids) => store.closeHandover(ids, 'weigeren'), (n) => `${n} geweigerd`); };
  $$('[data-cancel]', view).forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { await store.closeHandover([b.dataset.cancel], 'intrekken'); toast('Ingetrokken'); await viewHandovers(); }
    catch (e) { b.disabled = false; $('#hoMsg', view).innerHTML = notice('error', 'Niet ingetrokken.', ' ' + errMsg(e)); }
  }));
}

// Kantoor: alles (of een deel) van één medewerker aan een ander doorgeven
async function viewTransfer(uid) {
  const view = layout({ tab: 'profiel', back: '#/admin/uitstaand', title: 'Overzetten' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  const [items, loose, hos, users] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: uid, open: true }).catch(() => []), store.listHandovers().catch(() => []), store.listUsers()]);
  const who = users.find((u) => u.id === uid);
  const hoOf = (k) => hos.find((h) => (h.item_id || 'L:' + h.loose_id) === k);
  const entries = [...items.filter((i) => i.holder_id === uid).map((item) => ({ item, ho: hoOf(item.id) })), ...loose.map((l) => ({ loose: l, ho: hoOf('L:' + l.id) }))];
  view.innerHTML = `<p class="sub">Alles van <b>${esc(who?.name || 'deze medewerker')}</b> staat aangevinkt. Vink uit wat niet mee moet en kies daarna de collega. Het project blijft hetzelfde.</p><div id="picker"></div>`;
  returnPicker($('#picker', view), { entries, emptyText: `Er staat niets op naam van ${who?.name || 'deze medewerker'}.`, backTo: '#/overzetten/' + uid, mode: 'handover' });
}

// ---------- Telronde in de hal ----------
// Alleen tellen: er verandert niets in de voorraad. De stand blijft op dit
// toestel bewaard, zodat je over meerdere dagen kunt tellen.
const trKey = () => 'heros.telronde.' + store.user.id;
const trLoad = () => { try { return JSON.parse(localStorage.getItem(trKey()) || 'null'); } catch { return null; } };
const trSave = (s) => { try { localStorage.setItem(trKey(), JSON.stringify(s)); } catch {} };
async function viewCount() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Telronde hal', wide: true });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  view.innerHTML = '<div class="card empty"><span class="spinner"></span> Voorraad laden…</div>';
  const all = await store.listItems({});
  const byId = new Map(all.map((i) => [i.id, i]));
  const expected = all.filter((i) => i.status !== 'uitgegeven');
  let st = trLoad();
  if (!st) {
    view.innerHTML = `
      <div class="card count-intro">${I.clipboard}<div><b>Tel alles wat in de hal ligt</b>
        <p class="muted">Scan of typ elk artikel dat je ziet. De app houdt bij wat al geteld is en laat aan het eind zien wat er volgens de voorraad had moeten liggen maar niet gescand is.</p>
        <p class="muted">Er verandert niets in de voorraad: je krijgt alleen een lijst. De stand blijft op dit toestel bewaard, dus je kunt stoppen en later verdergaan.</p>
        <p><b>${expected.length}</b> artikelen horen in de hal te liggen (alles wat niet uitgegeven is).</p></div></div>
      <button class="btn red big" id="cStart">${I.scanText} Telronde starten</button>`;
    $('#cStart', view).onclick = () => { trSave({ started: new Date().toISOString(), seen: {}, odd: {} }); viewCount(); };
    return;
  }
  const seenN = () => expected.filter((i) => st.seen[i.id]).length;
  view.innerHTML = `
    <div class="card count-head">
      <div class="count-num"><b id="cSeen">${seenN()}</b><span>van ${expected.length} geteld</span><span class="muted small">gestart ${esc(fmtDateTime(st.started))}</span></div>
      <div class="count-bar"><span id="cBar" style="width:${(100 * seenN() / Math.max(1, expected.length)).toFixed(1)}%"></span></div>
      <div class="row-actions"><button class="btn outline-red small" id="cRes">Wat mist er nog?</button><button class="btn ghost small" id="cNew">Opnieuw beginnen</button></div>
    </div>
    <div id="cLast"></div>
    <div id="cFind"></div>`;
  const last = $('#cLast', view);
  const onFound = (it) => {
    const now = new Date().toISOString();
    let html;
    if (it.status === 'uitgegeven') {
      st.odd[it.id] = { holder: it.holder_name || 'onbekend', at: now };
      html = notice('warn', `${displaySp(it)} staat op naam van ${it.holder_name || 'een collega'}`, ` ${itemName(it)}. Ligt het hier? Dan moet ${it.holder_name || 'de houder'} het nog retour melden. Het staat op je lijst.`);
    } else if (st.seen[it.id]) {
      html = notice('info', `${displaySp(it)} was al geteld`, ` ${itemName(it)}`);
    } else {
      st.seen[it.id] = now;
      html = `<div class="count-ok">${I.check}<span><b>${esc(displaySp(it))} geteld</b><span>${esc(itemName(it))}${it.status === 'quarantaine' ? ' · in quarantaine' : ''}</span></span></div>`;
      navigator.vibrate?.(40);
    }
    trSave(st);
    last.innerHTML = html;
    const n = seenN(); $('#cSeen', view).textContent = n; $('#cBar', view).style.width = (100 * n / Math.max(1, expected.length)).toFixed(1) + '%';
    const inp = $('#spInput', view); if (inp) { inp.value = ''; }
    const tr = $('#typeResult', view); if (tr) tr.innerHTML = '';
    const sr = $('#scanResult', view); if (sr) sr.innerHTML = '';
  };
  findStep($('#cFind', view), { keepLive: true, stepText: 'Scan of typ elk artikel dat je in de hal ziet. De camera blijft aan.', onFound });
  $('#spf', view).addEventListener('submit', () => { last.innerHTML = ''; });
  $('#cNew', view).onclick = () => { if (confirm('Telronde wissen en opnieuw beginnen? De huidige stand gaat verloren.')) { localStorage.removeItem(trKey()); viewCount(); } };
  $('#cRes', view).onclick = () => countResults(view, { expected, st, byId });
}
function countResults(view, { expected, st, byId }) {
  const missing = expected.filter((i) => !st.seen[i.id]);
  const odd = Object.entries(st.odd).map(([id, o]) => ({ item: byId.get(id), ...o })).filter((x) => x.item);
  const groups = new Map();
  missing.forEach((i) => { const k = categoryOf(i); (groups.get(k) || groups.set(k, []).get(k)).push(i); });
  const order = [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length);
  view.innerHTML = `
    <p class="step">${expected.length - missing.length} van ${expected.length} geteld · <b>${missing.length} niet gezien</b></p>
    <p class="sub">Er is niets veranderd in de voorraad. Kantoor beslist zelf wat er met deze lijst gebeurt.</p>
    <div class="row-actions" style="margin-bottom:14px"><button class="btn red" id="cBack">${I.scanText} Verder tellen</button><button class="btn ghost" id="cCsv">${I.down} Lijst downloaden</button></div>
    ${odd.length ? `<h3 class="section">Gescand, maar staat uitgegeven <span class="muted">(${odd.length})</span></h3>
      <div class="list">${odd.map((o) => `<a href="#/item/${esc(o.item.id)}">${itemLine(o.item, `op naam van ${esc(o.holder)} · gescand ${esc(fmtDateTime(o.at))}`)}</a>`).join('')}</div>` : ''}
    <h3 class="section">Niet gezien <span class="muted">(${missing.length})</span></h3>
    ${missing.length ? order.map((k) => `<details class="card count-cat"><summary><b>${esc(categoryName(k))}</b><span class="muted">${groups.get(k).length}</span></summary>
      <div class="list">${groups.get(k).sort((a, b) => itemName(a).localeCompare(itemName(b), 'nl')).map((i) => `<a href="#/item/${esc(i.id)}">${itemLine(i, `${esc(fmtKg(i.wll_kg))}${i.status === 'quarantaine' ? ' · in quarantaine' : ''}`)}</a>`).join('')}</div></details>`).join('')
      : '<div class="card empty">Alles is geteld. Top!</div>'}`;
  $('#cBack', view).onclick = () => viewCount();
  $('#cCsv', view).onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Code', 'Omschrijving', 'Categorie', 'Status', 'Toelichting'],
      ...odd.map((o) => [displaySp(o.item), itemName(o.item), categoryName(categoryOf(o.item)), 'uitgegeven', `gescand in de hal, staat op naam van ${o.holder}`]),
      ...missing.map((i) => [displaySp(i), itemName(i), categoryName(categoryOf(i)), STATUS_LABEL[i.status] || i.status, 'niet gezien in telronde'])];
    const csv = '\ufeff' + rows.map((r) => r.map(q).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `heros-telronde-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
}

// ---------- Schade melden ----------
function viewDamage() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Meld schade' });
  findStep(view, { stepText: 'Zoek het artikel dat apart moet voor controle', onFound: (item, meta) => damageForm(view, item, meta) });
}
function damageForm(view, item, meta) {
  const st = { photoBlob: null, photoUrl: null, note: '', busy: false, progress: '', error: '' };
  const render = () => {
    const ready = st.photoBlob && st.note.trim() && !st.busy;
    view.innerHTML = `
      ${scanNote(meta)}
      ${itemCard(item)}
      ${item.status === 'quarantaine' ? notice('info', 'Dit artikel staat al in quarantaine.', ' Je melding wordt toegevoegd aan de historie.') : ''}
      <h3 class="section">Foto van de schade</h3>
      ${photoStep(st, view, 'Maak foto van de schade')}
      <label class="field" style="margin-top:14px"><span>Wat is er aan de hand?</span><textarea id="note" class="input" maxlength="500" placeholder="Bijv. sluiting verbogen, tag onleesbaar…">${esc(st.note)}</textarea></label>
      ${st.error}
      ${st.busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(st.progress || 'Opslaan…')}</strong></div></div>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.alert} Apart zetten (quarantaine)</button>
      <button id="other" class="btn ghost">Annuleren</button>`;
    bindPhoto(st, view, render);
    $('#note', view).oninput = (e) => { st.note = e.target.value; const b = $('#ok', view); b.disabled = !(st.photoBlob && st.note.trim()); };
    $('#other', view).onclick = () => viewDamage();
    $('#ok', view).onclick = async () => {
      st.busy = true; st.error = ''; render();
      try {
        const { tx, item: upd } = await store.reportDamage(item.id, { note: st.note, photoBlob: st.photoBlob, onProgress: (m) => { st.progress = m; render(); } });
        done(view, { ok: false, title: 'In quarantaine gezet', item: upd, lines: ['Kantoor controleert de foto en melding.', `${fmtDateTime(tx.created_at)} · ${tx.user_name}`], again: '#/schade', againText: 'Nog een schade melden' });
      } catch (e) { st.busy = false; st.error = notice('error', 'Schademelding NIET geregistreerd.', ' ' + errMsg(e)); render(); }
    };
  };
  render();
}

// ---------- Voorraad ----------
let invState = { q: '', status: '', view: 'soort', cat: '' };
const invOpen = new Map(); // soort-key -> gekozen variant (opengeklapt)
async function viewInventory() {
  const view = layout({ tab: 'voorraad', title: 'Voorraad', wide: true });
  view.innerHTML = '<div class="card empty"><span class="spinner"></span> Voorraad laden…</div>';
  const all = await store.listItems({});
  const anyTest = all.some((i) => i.is_test);
  all.forEach((i) => { i._cat = categoryOf(i); i._sp = soortParts(i); });
  const cats = [...CATEGORIES.map((c) => c[0]), 'overig'];
  const STATUS = [['', 'Alle statussen'], ['beschikbaar', 'Beschikbaar'], ['uitgegeven', 'Uitgegeven'], ['quarantaine', 'Quarantaine']];
  const kgExtra = (i) => (/\d\s*t$/.test(itemName(i)) ? '' : esc(fmtKg(i.wll_kg)));
  const row = (i) => `<a href="#/item/${esc(i.id)}">${itemLine(i, `${kgExtra(i)}${i.status === 'uitgegeven' && i.holder_name ? `${kgExtra(i) ? ' · ' : ''}${esc(i.holder_name)}` : ''}`, { noTest: true })}${statusBadge(i.status)}</a>`;
  const statusNote = (list) => { const u = list.filter((i) => i.status === 'uitgegeven').length, q = list.filter((i) => i.status === 'quarantaine').length;
    return `${u ? ` · <span class="st-u">${u} uit</span>` : ''}${q ? ` · <span class="st-q">${q} quarantaine</span>` : ''}`; };

  view.innerHTML = `
    <p class="sub" style="margin-bottom:12px">${esc(store.location)} · ${all.length} artikelen${anyTest ? ' · <span class="tag">PROEF</span>' : ''}</p>
    ${all.length === 0 ? notice('info', 'Nog geen artikelen.', isAdmin() ? ' Laad artikelen via Profiel → Artikelen importeren.' : ' Vraag kantoor om de artikelen te laden.') : ''}
    <div class="inv-search"><input id="q" class="input" type="search" placeholder="Zoek op nummer, code, naam of omschrijving" value="${esc(invState.q)}">
      <a class="btn ghost inv-scan" href="#/waar" aria-label="Scan een nummer">${I.scanText}</a></div>
    <div id="results"></div>`;
  const el = $('#results', view);

  const paintList = (items, { title = '' } = {}) => {
    let shown = 200;
    const paint = () => {
      el.innerHTML = `${title}<div class="list">${items.slice(0, shown).map(row).join('') || '<div class="empty">Geen artikelen gevonden.</div>'}</div>
        ${items.length > shown ? `<button class="btn ghost" id="more" style="margin-top:10px">Toon meer (${items.length - shown} over)</button>` : ''}`;
      const m = $('#more', el); if (m) m.onclick = () => { shown += 500; paint(); };
    };
    paint();
  };

  const draw = () => {
    const q = invState.q.trim();
    // Zoeken: altijd losse artikelen, alle categorieën
    if (q) {
      const nq = normalizeCode(q), tq = q.toLowerCase();
      const hits = all.filter((i) => (!invState.status || i.status === invState.status)
        && ((i.sp_norm || '').includes(nq) || (i.sp_norm || '').includes(nq.replace(/^SP/, '')) || (i.sp_original || '').toLowerCase().includes(tq) || itemName(i).toLowerCase().includes(tq) || (i.description || '').toLowerCase().includes(tq)));
      return paintList(hits, { title: `<p class="small muted inv-count">${hits.length} gevonden${invState.status ? ' · ' + esc(STATUS.find((x) => x[0] === invState.status)[1].toLowerCase()) : ''}</p>` });
    }
    // Geen categorie gekozen: tegels
    if (!invState.cat) {
      const per = {}; all.filter((i) => !invState.status || i.status === invState.status).forEach((i) => (per[i._cat] ||= []).push(i));
      el.innerHTML = `${invState.status ? `<div class="inv-filter">Alleen <b>${esc(STATUS.find((x) => x[0] === invState.status)[1].toLowerCase())}</b> <button class="linkbtn" id="clrSt">alles tonen</button></div>` : ''}
        ${Object.keys(per).length ? '' : '<div class="card empty">Niets met deze status.</div>'}<div class="cat-tiles">${cats.filter((k) => per[k]).map((k) => `
        <button class="cat-tile" data-cat="${k}"><b>${esc(categoryName(k))}</b><span>${per[k].length} stuks${statusNote(per[k])}</span></button>`).join('')}</div>`;
      $$('[data-cat]', el).forEach((b) => (b.onclick = () => { invState.cat = b.dataset.cat; window.scrollTo(0, 0); draw(); }));
      const cs = $('#clrSt', el); if (cs) cs.onclick = () => { invState.status = ''; draw(); };
      return;
    }
    // Binnen een categorie
    const inCat = all.filter((i) => i._cat === invState.cat && (!invState.status || i.status === invState.status));
    const head = `<div class="inv-head">
        <button class="backbtn inv-back" id="catBack">${I.back} Alle categorieën</button>
        <h3 class="inv-cat">${esc(categoryName(invState.cat))} <span class="muted">${inCat.length}</span></h3>
        <div class="inv-tools">
          <select class="input inv-status" id="st">${STATUS.map(([v, l]) => `<option value="${v}" ${invState.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <div class="seg inv-view"><button type="button" data-v="soort" class="${invState.view === 'soort' ? 'sel' : ''}">Per soort</button><button type="button" data-v="sp" class="${invState.view === 'sp' ? 'sel' : ''}">Per nummer</button></div>
        </div></div>`;
    const bindHead = () => {
      $('#catBack', el).onclick = () => { invState.cat = ''; invOpen.clear(); draw(); };
      $('#st', el).onchange = (e) => { invState.status = e.target.value; draw(); };
      $$('[data-v]', el).forEach((b) => (b.onclick = () => { invState.view = b.dataset.v; draw(); }));
    };
    if (invState.view === 'sp') { paintList(inCat, { title: head }); return bindHead(); }
    // Eén kaart per familie (bijv. "Kettingleng"), knopjes per werklast/lengte
    const groups = new Map();
    inCat.forEach((i) => { const k = familyOf(i._sp.base); const g = groups.get(k) || groups.set(k, { bases: {}, items: [] }).get(k); g.items.push(i); g.bases[i._sp.base] = (g.bases[i._sp.base] || 0) + 1; });
    const list = [...groups.entries()].map(([key, g]) => {
      const bases = Object.keys(g.bases);
      const name = bases.length === 1 ? bases[0] : commonPrefix(bases) || Object.entries(g.bases).sort((a, b) => b[1] - a[1])[0][0];
      return { key, name: name.charAt(0).toUpperCase() + name.slice(1), items: g.items, multi: bases.length > 1, bases: bases.length };
    }).sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name, 'nl', { numeric: true }));
    const MAXV = 8;
    const sub = (name, base) => { const rest = base.slice(name.length).replace(/^[\s,:-]+/, ''); return rest || 'standaard'; };
    el.innerHTML = head + (list.length ? `<div class="soort-cards">${list.map((g) => {
      const vars = new Map(); g.items.forEach((i) => { const vk = i._sp.variant === 'zonder WLL' ? 'overig' : i._sp.variant; const v = vars.get(vk) || vars.set(vk, { sort: vk === 'overig' ? Infinity : i._sp.sortVal, items: [] }).get(vk); v.items.push(i); });
      let vlist = [...vars.entries()].sort((a, b) => a[1].sort - b[1].sort);
      const open = invOpen.get(g.key), showAllV = invOpen.get(g.key + '|v');
      let hidden = 0;
      if (!showAllV && vlist.length > MAXV + 1) {
        const keep = new Set([...vlist].sort((a, b) => b[1].items.length - a[1].items.length).slice(0, MAXV).map((x) => x[0]));
        if (open) keep.add(open);
        hidden = vlist.filter((x) => !keep.has(x[0])).length;
        vlist = vlist.filter((x) => keep.has(x[0]));
      }
      const openItems = open && vars.get(open)?.items;
      const chipsFor = (arr) => arr.slice(0, invOpen.get(g.key + '|all') ? 9999 : 60).map((i) => `<a class="sp-chip st-${esc(i.status)}" href="#/item/${esc(i.id)}" title="${esc(i.description || '')}${i.holder_name ? ' · ' + esc(i.holder_name) : ''}">${esc(displaySp(i))}${i.status === 'uitgegeven' && i.holder_name ? ` <small>${esc(i.holder_name.split(' ')[0])}</small>` : ''}</a>`).join('');
      let itemsHtml = '';
      if (openItems) {
        const byBase = new Map(); openItems.forEach((i) => (byBase.get(i._sp.base) || byBase.set(i._sp.base, []).get(i._sp.base)).push(i));
        itemsHtml = byBase.size > 1 || open === 'overig'
          ? [...byBase.entries()].sort((a, b) => b[1].length - a[1].length).map(([base, arr]) => `<div class="sc-sub"><span class="sc-subname">${esc(sub(g.name, base))} <span class="muted">${arr.length}</span></span><div class="sc-chips">${chipsFor(arr)}</div></div>`).join('')
          : `<div class="sc-chips">${chipsFor(openItems)}</div>`;
        if (openItems.length > 60 && !invOpen.get(g.key + '|all')) itemsHtml += `<button class="linkbtn" data-all="${esc(g.key)}">toon alle ${openItems.length}</button>`;
      }
      return `<div class="card soort-card">
        <div class="sc-top"><b>${esc(g.name)}</b><span class="muted small">${g.items.length} stuks${statusNote(g.items)}</span></div>
        ${g.multi ? `<div class="small muted sc-kinds">${g.bases} uitvoeringen</div>` : ''}
        <div class="sc-vars">${vlist.map(([v, d]) => `<button class="var-chip ${open === v ? 'on' : ''} ${v === 'overig' ? 'other' : ''}" data-k="${esc(g.key)}" data-var="${esc(v)}">${v === 'overig' ? 'zonder werklast' : esc(v)} <span>${d.items.length}</span></button>`).join('')}
          ${hidden ? `<button class="var-chip more" data-morev="${esc(g.key)}">+${hidden} meer</button>` : ''}</div>
        ${openItems ? `<div class="sc-items">${itemsHtml}</div>` : ''}
      </div>`; }).join('')}</div>` : '<div class="card empty">Niets gevonden met deze status.</div>');
    bindHead();
    const keep = (fn) => () => { const y = window.scrollY; fn(); draw(); window.scrollTo(0, y); };
    $$('[data-var]', el).forEach((b) => (b.onclick = keep(() => { const k = b.dataset.k; invOpen.get(k) === b.dataset.var ? invOpen.delete(k) : invOpen.set(k, b.dataset.var); invOpen.delete(k + '|all'); })));
    $$('[data-all]', el).forEach((b) => (b.onclick = keep(() => invOpen.set(b.dataset.all + '|all', true))));
    $$('[data-morev]', el).forEach((b) => (b.onclick = keep(() => invOpen.set(b.dataset.morev + '|v', true))));
  };
  let t;
  $('#q', view).oninput = (e) => { invState.q = e.target.value; clearTimeout(t); t = setTimeout(draw, 150); };
  draw();
}

function txRow(t, { showSp = false } = {}) {
  const canPhoto = t.photo_ref && store.canViewPhoto(t);
  const status = t.prev_status !== t.new_status && t.new_status ? ` · ${STATUS_LABEL[t.prev_status] || '—'} → ${STATUS_LABEL[t.new_status]}` : '';
  return `<div class="ev">
    <span class="ic">${TYPE_ICON[t.type] || I.info}</span>
    <div class="body">
      <b>${esc(TYPE_LABEL[t.type] || t.type)}</b>${t.condition ? ` · ${esc(CONDITION_LABEL[t.condition])}` : ''}
      ${showSp ? `<div><a href="#/item/${esc(t.item_id)}" style="font-family:ui-monospace,monospace;font-weight:700">${esc(normalizeSp(t.sp_original))}</a></div>` : ''}
      <div class="meta">${esc(fmtDateTime(t.created_at))} · ${esc(t.user_name)} · ${esc(t.location)}${esc(status)}</div>
      ${t.note && t.type !== 'import' ? `<div class="note">“${esc(t.note)}”</div>` : ''}
      ${t.photo_ref && !canPhoto ? '<div class="meta">📷 Foto vastgelegd (alleen zichtbaar voor kantoor)</div>' : ''}
    </div>
    ${canPhoto ? `<button class="thumb" data-photo="${esc(t.id)}" aria-label="Foto bekijken"></button>` : ''}
  </div>`;
}
async function bindPhotos(root, txs) {
  for (const b of $$('[data-photo]', root)) {
    const t = txs.find((x) => x.id === b.dataset.photo);
    try {
      const url = await store.getPhotoUrl(t);
      b.innerHTML = `<img class="thumb" src="${esc(url)}" alt="Retourfoto">`;
      b.onclick = () => openPhoto(url);
    } catch (e) { b.textContent = '!'; b.title = errMsg(e); }
  }
}
function openPhoto(url) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<img src="${esc(url)}" alt="Foto"><button class="iconbtn" aria-label="Sluiten">✕</button>`;
  m.onclick = () => m.remove();
  document.body.appendChild(m);
}

async function viewItem(id) {
  const view = layout({ tab: 'voorraad', back: 'history' });
  const item = await store.getItem(id);
  if (!item) { view.innerHTML = notice('error', 'Artikel niet gevonden.'); return; }
  const txs = await store.listTransactions({ itemId: id });
  const extra = Object.entries(item.extra || {});
  view.innerHTML = `
    ${itemCard(item, { full: true })}
    ${extra.length ? `<div class="card"><b>Overige velden uit import</b><table class="mini">${extra.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table></div>` : ''}
    ${isAdmin() ? `
      <h3 class="section">Naam / soort (kantoor)</h3>
      <div class="card">
        <label class="field"><span>Vaste naam in voorraad en paklijst</span><input id="soort" class="input" maxlength="80" value="${esc(item.soort || soortFromDescription(item.description, item.wll_kg))}"></label>
        <p class="small muted" style="margin:-6px 0 12px">Formaat: soort + werklast, bijv. MBH-sluiting 9,5 t. De originele omschrijving blijft bewaard.</p>
        <div id="soerr"></div>
        <button id="saveSoort" class="btn ghost">Naam opslaan</button>
      </div>
      <h3 class="section">Status corrigeren (kantoor)</h3>
      <div class="card">
        <label class="field"><span>Nieuwe status</span><select id="ns" class="input">${['beschikbaar', 'uitgegeven', 'quarantaine'].map((s) => `<option value="${s}" ${s === item.status ? 'selected' : ''}>${STATUS_LABEL[s]}</option>`).join('')}</select></label>
        <label class="field"><span>Reden (verplicht, komt in logboek)</span><textarea id="reason" class="input" maxlength="500" placeholder="Bijv. foto gecontroleerd, in orde bevonden"></textarea></label>
        <div id="serr"></div>
        <button id="save" class="btn red">Status opslaan</button>
      </div>` : ''}
    <h3 class="section">Historie</h3>
    <div class="list timeline">${txs.length ? txs.map((t) => txRow(t)).join('') : '<div class="empty">Nog geen registraties.</div>'}</div>`;
  bindPhotos(view, txs);
  if (isAdmin()) {
    $('#saveSoort', view).onclick = async () => {
      try { await store.setSoort([{ id, soort: $('#soort', view).value }]); toast('Naam opgeslagen'); viewItem(id); }
      catch (e) { $('#soerr', view).innerHTML = notice('error', errMsg(e)); }
    };
    $('#save', view).onclick = async () => {
      try { await store.setStatus(id, $('#ns', view).value, $('#reason', view).value); toast('Status aangepast en vastgelegd'); viewItem(id); }
      catch (e) { $('#serr', view).innerHTML = notice('error', errMsg(e)); }
    };
  }
}

// ---------- Activiteit ----------
async function viewActivity() {
  const view = layout({ tab: 'activiteit', title: isAdmin() ? 'Alle activiteit' : 'Mijn activiteit', wide: true });
  let filter = '';
  const txs = await store.listTransactions(isAdmin() ? { limit: 500 } : { userId: store.user.id, limit: 200 });
  const draw = () => {
    const list = filter ? txs.filter((t) => t.type === filter) : txs;
    $('#al', view).innerHTML = list.length ? list.map((t) => txRow(t, { showSp: true })).join('') : '<div class="empty">Nog geen activiteit.</div>';
    bindPhotos(view, list);
  };
  view.innerHTML = `
    <p class="sub" style="margin-bottom:12px">${isAdmin() ? 'Alle registraties van alle medewerkers.' : 'Jouw registraties.'}</p>
    <div class="chips">${[['', 'Alles'], ['uitgifte', 'Uitgifte'], ['retour', 'Retour'], ['schademelding', 'Schade'], ['statuswijziging', 'Correcties']]
      .map(([v, l]) => `<button data-f="${v}" class="${filter === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${isAdmin() ? '<button id="csv" class="btn ghost small" style="margin-bottom:12px">Exporteer als CSV</button>' : ''}
    <div id="al" class="list timeline"></div>`;
  $$('[data-f]', view).forEach((b) => (b.onclick = () => { filter = b.dataset.f; $$('[data-f]', view).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  if (isAdmin()) $('#csv', view).onclick = () => exportCsv(txs);
  draw();
}
function exportCsv(txs) {
  const cols = ['created_at', 'type', 'sp_original', 'user_name', 'location', 'condition', 'prev_status', 'new_status', 'note', 'photo_ref'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [cols.join(';'), ...txs.map((t) => cols.map((c) => q(t[c])).join(';'))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `heros-transacties-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// ---------- Profiel / admin ----------
function viewProfile() {
  const view = layout({ tab: 'profiel', title: 'Profiel' });
  view.innerHTML = `
    <div class="card" style="display:flex;gap:14px;align-items:center">
      <span class="avatar" style="width:56px;height:56px;font-size:1.2rem">${esc(initials(store.user.name))}</span>
      <div><b style="font-size:1.15rem">${esc(store.user.name)}</b><div class="muted">${isAdmin() ? 'Kantoor / admin' : 'Medewerker'} · ${esc(store.location)}</div></div>
    </div>
    <div class="card"><b>Omgeving</b><div class="muted small" style="margin-top:4px">${store.mode === 'local'
      ? 'Lokale demo: gegevens en foto\'s staan alleen in deze browser op dit toestel. Andere telefoons zien dit niet.'
      : 'Gedeelde database (Supabase): gegevens en foto\'s zijn zichtbaar voor alle bevoegde accounts.'}</div></div>
    ${isAdmin() ? `<div id="profOffice"></div>
      <h3 class="section">Kantoor / admin</h3>
      <div class="list">
        <a href="#/admin/gebruikers"><div class="main"><b style="font-family:inherit">Gebruikers</b><div>Accounts en rollen beheren</div></div>${I.chev}</a>
        <a href="#/admin/uitstaand"><div class="main"><b style="font-family:inherit">Uitstaand per medewerker</b><div>Wie heeft wat meegenomen · overzetten</div></div>${I.chev}</a>
        <a href="#/telronde"><div class="main"><b style="font-family:inherit">Telronde hal</b><div>Tel wat er ligt en zie wat mist</div></div>${I.chev}</a>
        <a href="#/doorgeven"><div class="main"><b style="font-family:inherit">Doorgeven</b><div>Openstaande verzoeken</div></div>${I.chev}</a>
        <a href="#/admin/import"><div class="main"><b style="font-family:inherit">Artikelen importeren</b><div>Excel-bestand of proefdata laden</div></div>${I.chev}</a>
        <a href="#/activiteit"><div class="main"><b style="font-family:inherit">Alle transacties en foto's</b><div>Uitgifte, retour, schade, correcties</div></div>${I.chev}</a>
      </div>` : ''}
    <details class="card a2hs-card" ${isStandalone() ? '' : ''}><summary><b>App op je beginscherm zetten</b></summary>${a2hsSteps()}</details>
    ${store.mode !== 'local' ? `<div class="list" style="margin-top:12px"><a href="#/wachtwoord"><div class="main"><b style="font-family:inherit">Wachtwoord wijzigen</b></div>${I.chev}</a></div>` : ''}
    <div style="margin-top:22px">
      <button id="logout" class="btn outline-red">${store.mode === 'local' ? 'Wissel van account' : 'Uitloggen'}</button>
      ${store.mode === 'local' && isAdmin() ? '<button id="reset" class="btn ghost">Demo volledig wissen</button>' : ''}
    </div>
    <p class="small muted" style="text-align:center;margin-top:18px">Testversie ${esc(APP_VERSION)} · niet voor productiegebruik</p>`;
  if (isAdmin()) officeStrip($('#profOffice', view));
  $('#logout', view).onclick = async () => { await store.logout(); location.hash = '#/login'; route(); };
  const r = $('#reset', view);
  if (r) r.onclick = async () => {
    if (!confirm('Alle lokale demogegevens (artikelen, transacties, foto\'s, accounts) op dit toestel wissen?')) return;
    await store.resetDemo(); location.hash = '#/login'; location.reload();
  };
}

function viewPassword(forced) {
  if (store.mode === 'local') { location.hash = '#/profiel'; return; }
  const view = forced ? null : layout({ tab: 'profiel', back: '#/profiel', title: 'Wachtwoord wijzigen' });
  const body = `
    ${forced ? `<div class="brand"><img src="assets/heros-logo.png" alt="Heros"><div><div class="muted">Welkom, ${esc(store.user.name)}</div><h1 style="margin:0;font-size:1.5rem">Kies je eigen wachtwoord</h1></div></div>
      <p class="sub">Je bent ingelogd met een tijdelijk wachtwoord. Kies nu een eigen wachtwoord dat alleen jij weet.</p>` : ''}
    <form id="pf">
      <label class="field"><span>Nieuw wachtwoord (minimaal 8 tekens)</span><input class="input" type="password" name="p1" autocomplete="new-password" minlength="8" required></label>
      <label class="field"><span>Nogmaals</span><input class="input" type="password" name="p2" autocomplete="new-password" minlength="8" required></label>
      <div id="perr"></div>
      <button class="btn red big" type="submit">Wachtwoord opslaan</button>
    </form>
    ${forced ? '<button id="lo" class="btn ghost" style="margin-top:12px">Uitloggen</button>' : ''}`;
  if (forced) { app.innerHTML = `<div class="login">${body}</div>`; } else { view.innerHTML = body; }
  const root = forced ? app : view;
  const lo = $('#lo', root); if (lo) lo.onclick = async () => { await store.logout(); location.hash = '#/login'; route(); };
  $('#pf', root).onsubmit = async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    if (f.get('p1') !== f.get('p2')) { $('#perr', root).innerHTML = notice('error', 'De wachtwoorden zijn niet gelijk.'); return; }
    const btn = $('#pf button', root); btn.disabled = true;
    try { await store.changePassword(f.get('p1')); toast('Wachtwoord opgeslagen'); location.hash = '#/home'; route(); }
    catch (e) { btn.disabled = false; $('#perr', root).innerHTML = notice('error', errMsg(e)); }
  };
}

async function viewUsers() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Gebruikers' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  const local = store.mode === 'local';
  const draw = async (msg = '') => {
    const users = await store.listUsers();
    view.innerHTML = `
      ${msg}
      <h3 class="section" style="margin-top:4px">Nieuwe collega</h3>
      <form id="uf" class="card">
        <label class="field"><span>Naam</span><input class="input" name="name" required maxlength="60" placeholder="Voornaam Achternaam"></label>
        ${local ? '' : `<label class="field"><span>Gebruikersnaam (om mee in te loggen)</span><input class="input" name="username" maxlength="60" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="voornaam.achternaam"></label>
        <label class="field"><span>Tijdelijk wachtwoord (min. 8 tekens)</span><input class="input" name="password" type="text" minlength="8" autocomplete="off" spellcheck="false"></label>
        <p class="small muted" style="margin:-6px 0 12px">De collega kiest bij de eerste keer inloggen zelf een nieuw wachtwoord.</p>`}
        <label class="field"><span>Rol</span><select class="input" name="role"><option value="medewerker">Medewerker</option><option value="admin">Kantoor / planning (admin)</option></select></label>
        <button class="btn red">${I.plus} Collega aanmaken</button>
      </form>
      <h3 class="section">Collega's (${users.length})</h3>
      <div class="list users">${users.map((u) => `
        <div class="row user-row">
          <span class="avatar">${esc(initials(u.name))}</span>
          <div class="main"><div class="item-name">${esc(u.name)}${u.active ? '' : ' <span class="tag">INACTIEF</span>'}</div><div class="item-sub">${u.role === 'admin' ? 'Kantoor / planning' : 'Medewerker'}</div></div>
          ${u.id !== store.user.id ? `<div class="user-actions">
            <button class="btn ghost small" data-role="${esc(u.id)}" data-to="${u.role === 'admin' ? 'medewerker' : 'admin'}">${u.role === 'admin' ? 'Maak medewerker' : 'Maak admin'}</button>
            <button class="btn ghost small" data-act="${esc(u.id)}" data-to="${u.active ? '0' : '1'}">${u.active ? 'Deactiveer' : 'Activeer'}</button>
            ${local ? '' : `<button class="btn ghost small" data-pw="${esc(u.id)}" data-name="${esc(u.name)}">Nieuw wachtwoord</button>`}
            <button class="btn ghost small danger" data-del="${esc(u.id)}" data-name="${esc(u.name)}">Verwijderen</button></div>` : '<span class="small muted">jij</span>'}
        </div>`).join('')}</div>
      <p class="small muted" style="margin-top:10px">Verwijderen: een collega die nog nooit iets heeft geregistreerd wordt helemaal gewist. Heeft iemand wel iets uitgegeven of teruggebracht, dan wordt het account voorgoed uitgezet en blijft de naam in de historie staan.</p>`;
    $$('[data-role]', view).forEach((b) => (b.onclick = async () => { try { await store.updateUser(b.dataset.role, { role: b.dataset.to }); draw(notice('ok', 'Rol aangepast.')); } catch (e) { draw(notice('error', errMsg(e))); } }));
    $$('[data-act]', view).forEach((b) => (b.onclick = async () => { try { await store.updateUser(b.dataset.act, { active: b.dataset.to === '1' }); draw(notice('ok', 'Account bijgewerkt.')); } catch (e) { draw(notice('error', errMsg(e))); } }));
    $$('[data-del]', view).forEach((b) => (b.onclick = async () => {
      if (!confirm(`${b.dataset.name} verwijderen? Dit kan niet ongedaan worden gemaakt.`)) return;
      try { const r = await store.deleteUser(b.dataset.del); draw(notice('ok', r === 'gewist' ? `${b.dataset.name} is verwijderd.` : `${b.dataset.name} is voorgoed uitgezet.`, r === 'gewist' ? '' : ' De naam blijft in de historie staan omdat er registraties zijn.')); }
      catch (e) { draw(notice('error', 'Verwijderen mislukt.', ' ' + errMsg(e))); }
    }));
    $$('[data-pw]', view).forEach((b) => (b.onclick = async () => {
      const pw = prompt(`Nieuw tijdelijk wachtwoord voor ${b.dataset.name} (min. 8 tekens). Geef het persoonlijk door.`);
      if (pw == null) return;
      try { await store.resetPassword(b.dataset.pw, pw); draw(notice('ok', `Nieuw wachtwoord ingesteld voor ${b.dataset.name}.`, ' Bij de volgende keer inloggen kiest hij/zij een eigen wachtwoord.')); }
      catch (e) { draw(notice('error', 'Wachtwoord niet gewijzigd.', ' ' + errMsg(e))); }
    }));
    const f = $('#uf', view);
    f.name.oninput = () => { if (f.username && !f.username.dataset.touched) f.username.value = cleanUsername(f.name.value.trim().replace(/\s+/, '.')); };
    if (f.username) f.username.oninput = () => (f.username.dataset.touched = '1');
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = new FormData(f);
      const btn = $('button', f); btn.disabled = true;
      try {
        const r = await store.createUser({ name: d.get('name'), username: d.get('username'), role: d.get('role'), password: d.get('password') });
        draw(notice('ok', `${d.get('name')} is aangemaakt.`, local ? '' : ` Inloggen met: ${r?.username || d.get('username')} en het tijdelijke wachtwoord.`));
      } catch (e) { btn.disabled = false; $('#uf', view).insertAdjacentHTML('afterbegin', notice('error', 'Niet aangemaakt.', ' ' + errMsg(e))); }
    };
  };
  draw();
}

async function viewImport() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Artikelen importeren' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  let preview = null, out = '';
  const items = await store.listItems({});
  const testCount = items.filter((i) => i.is_test).length;
  const draw = () => {
    view.innerHTML = `
      <p class="sub">Nieuwe artikelen worden toegevoegd als "beschikbaar". Bestaande SP-nummers worden nooit overschreven. De rood/groen-kolom "Status" wordt genegeerd.</p>
      ${out}
      <div class="card">
        <b>Proefdata (21 items, Moerdijk)</b>
        <p class="small muted">Uit Certificaten_hijsmiddelen_proefdata.xlsx. Wordt gemarkeerd als PROEF.</p>
        <button id="seed" class="btn red">Proefdata laden</button>
      </div>
      <div class="card">
        <b>Excel-bestand (.xlsx)</b>
        <p class="small muted">Eerste werkblad, eerste rij = kolomkoppen. Minimaal kolom "Certificaat" (SP-nummer).</p>
        <label class="btn ghost" for="xf">Kies bestand…</label>
        <input id="xf" class="sr-only" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">
        <label style="display:flex;gap:10px;align-items:center;margin-top:12px"><input id="istest" type="checkbox" checked style="width:22px;height:22px"> Markeer als tijdelijke proefdata</label>
      </div>
      ${preview ? previewHtml(preview) : ''}
      <h3 class="section">Vaste namen</h3>
      <div class="card">
        <p class="small muted" style="margin-top:0">${items.filter((i) => !i.soort).length} artikelen hebben nog geen vaste naam (bijv. "MBH-sluiting 9,5 t"). De app maakt die uit omschrijving + werklast; de originele omschrijving blijft bewaard. Per artikel aan te passen bij Voorraad.</p>
        <button id="soorten" class="btn ghost" ${items.some((i) => !i.soort) ? '' : 'disabled'}>Namen automatisch invullen</button>
      </div>
      <h3 class="section">Proefdata verwijderen</h3>
      <div class="card">
        <p class="small muted" style="margin-top:0">${testCount} artikelen gemarkeerd als PROEF. Verwijdert ook hun transacties en foto's.</p>
        <button id="del" class="btn outline-red" ${testCount ? '' : 'disabled'}>Verwijder alle proefdata</button>
      </div>`;
    $('#soorten', view).onclick = async () => {
      try {
        const list = items.filter((i) => !i.soort).map((i) => ({ id: i.id, soort: soortFromDescription(i.description, i.wll_kg) })).filter((x) => x.soort);
        await store.setSoort(list);
        out = notice('ok', `${list.length} vaste namen ingevuld.`); viewImportRefresh();
      } catch (e) { out = notice('error', 'Niet gelukt.', ' ' + errMsg(e)); draw(); }
    };
    $('#seed', view).onclick = async () => {
      try {
        const res = await fetch('seed/proefdata.json', { cache: 'no-store' });
        if (!res.ok) throw new Error('De proefdata zit niet in deze (online) versie. Gebruik hieronder "Excel-bestand" met Certificaten_hijsmiddelen_proefdata.xlsx.');
        const json = await res.json();
        await analyse(json.rows, 'proefdata: ' + json.bron, true);
      } catch (e) { out = notice('error', 'Laden mislukt.', ' ' + errMsg(e)); draw(); }
    };
    $('#xf', view).onchange = async (ev) => {
      const f = ev.target.files?.[0];
      if (!f) return;
      try {
        const { readXlsxFirstSheet } = await import('./xlsx.js?v=1.0.4');
        const { rows } = await readXlsxFirstSheet(await f.arrayBuffer());
        await analyse(rows, 'excel: ' + f.name, $('#istest', view).checked);
      } catch (e) { out = notice('error', 'Bestand kon niet worden gelezen.', ' ' + errMsg(e)); draw(); }
    };
    const c = $('#doimport', view);
    if (c) c.onclick = async () => {
      c.disabled = true;
      try {
        // In porties van 500, zodat ook duizenden artikelen in één keer lukken
        const all = preview.items, size = 500; let added = 0;
        try {
          for (let i = 0; i < all.length; i += size) {
            c.innerHTML = `<span class="spinner"></span> Importeren… ${Math.min(i + size, all.length)} van ${all.length}`;
            added += (await store.importItems(all.slice(i, i + size), { isTest: preview.isTest, source: preview.source })).added;
          }
        } catch (e) { e.message = `${added} van ${all.length} geïmporteerd, daarna fout: ${e.message} Start de import opnieuw; wat er al in staat wordt overgeslagen.`; throw e; }
        out = notice('ok', `${added} artikelen geïmporteerd.`, preview.skipped.length ? ` ${preview.skipped.length} overgeslagen (bestonden al).` : '');
        preview = null; viewImportRefresh();
      } catch (e) { out = notice('error', 'Import mislukt.', ' ' + errMsg(e)); draw(); }
    };
    const x = $('#cancelimport', view);
    if (x) x.onclick = () => { preview = null; draw(); };
    $('#del', view).onclick = async () => {
      if (!confirm(`Alle ${testCount} proefartikelen met hun historie en foto's verwijderen?`)) return;
      try { const r = await store.deleteTestData(); out = notice('ok', `${r.removed} proefartikelen verwijderd.`); viewImportRefresh(); }
      catch (e) { out = notice('error', errMsg(e)); draw(); }
    };
  };
  const viewImportRefresh = async () => { const it = await store.listItems({}); items.length = 0; items.push(...it); draw(); };
  async function analyse(rows, source, isTest) {
    const { mapRows } = await import('./importer.js?v=1.0.4');
    const res = mapRows(rows, await store.existingSpNorms());
    preview = { ...res, source, isTest };
    out = ''; draw();
    $('#preview', view)?.scrollIntoView({ behavior: 'smooth' });
  }
  draw();
}
function previewHtml(p) {
  const fields = { sp: 'SP-nummer (tekst)', inspected_on: 'Laatste keuring', wll_kg: 'Werklast (kg)', description: 'Omschrijving', debtor: 'Debiteur', customer_ref: 'Klant referentie', __ignore: 'genegeerd', extra: 'extra veld' };
  return `<div id="preview" class="card">
    <b>Controle vóór import</b>
    <table class="mini" style="margin:10px 0">${p.mapping.filter((m) => m.header).map((m) => `<tr><td>${esc(m.header)}</td><td>→ ${esc(fields[m.field] || m.field)}</td></tr>`).join('')}</table>
    ${notice(p.items.length ? 'ok' : 'warn', `${p.items.length} nieuwe artikelen klaar om te importeren.`)}
    ${p.skipped.length ? notice('info', `${p.skipped.length} overgeslagen`, ' ' + p.skipped.map((s) => `${s.sp} (rij ${s.row})`).join(', ') + ' — bestaan al.') : ''}
    ${p.errors.length ? notice('error', `${p.errors.length} rijen met fouten (worden niet geïmporteerd)`, ' ' + p.errors.map((e) => `Rij ${e.row}${e.sp ? ' ' + e.sp : ''}: ${e.message}`).join(' · ')) : ''}
    ${p.warnings.length ? notice('warn', 'Let op', ' ' + p.warnings.map((w) => `Rij ${w.row}: ${w.message}`).join(' · ')) : ''}
    ${p.items.length ? `<table class="mini" style="margin:6px 0 12px"><tr><th>SP</th><th>Naam in app</th><th>WLL</th><th>Keuring</th></tr>${p.items.slice(0, 8).map((i) => `<tr><td>${esc(i.sp_original)}</td><td>${esc(i.soort || i.description || '')}<div class="muted" style="font-size:.8rem">${esc(i.description || '')}</div></td><td>${esc(fmtKg(i.wll_kg))}</td><td>${esc(fmtDate(i.inspected_on))}</td></tr>`).join('')}${p.items.length > 8 ? `<tr><td colspan="4" class="muted">… en ${p.items.length - 8} meer</td></tr>` : ''}</table>
      <button id="doimport" class="btn red">Importeer ${p.items.length} artikelen${p.isTest ? ' als proefdata' : ''}</button>` : ''}
    <button id="cancelimport" class="btn ghost">Annuleren</button>
  </div>`;
}

// ---------- Router ----------
async function route() {
  const hash = location.hash.replace(/^#\/?/, '') || 'home';
  if (!store.user) {
    if (hash !== 'login') { if (hash !== 'home') { try { sessionStorage.setItem('heros.next', '#/' + hash); } catch {} } history.replaceState(null, '', '#/login'); }
    return viewLogin();
  }
  const [name, arg] = hash.split('/');
  if (store.mustChangePassword && name !== 'wachtwoord') { history.replaceState(null, '', '#/wachtwoord'); return viewPassword(true); }
  try {
    switch (name) {
      case 'login': case 'home': case '': return viewHome();
      case 'uitgeven': basket = []; return viewIssue();
      case 'projecten': return await viewProjects(arg);
      case 'project': return await viewProject(arg);
      case 'project-bewerk': return await viewProjectEdit(arg);
      case 'retour': return await viewReturn();
      case 'doorgeven': return await viewHandovers();
      case 'overzetten': return await viewTransfer(arg);
      case 'telronde': return await viewCount();
      case 'waar': return viewWhere();
      case 'labels': return await viewLabels(arg);
      case 'schade': return viewDamage();
      case 'voorraad': return await viewInventory();
      case 'item': return await viewItem(arg);
      case 'activiteit': return await viewActivity();
      case 'profiel': return viewProfile();
      case 'wachtwoord': return viewPassword(!!store.mustChangePassword);
      case 'admin': return arg === 'gebruikers' ? await viewUsers() : arg === 'uitstaand' ? await viewOutstanding() : await viewImport();
      default: return viewHome();
    }
  } catch (e) {
    layout({ tab: 'home', body: notice('error', 'Er ging iets mis.', ' ' + errMsg(e)) });
  }
}

async function boot() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.has('demo')) { try { sessionStorage.setItem('heros.demo', params.get('demo') === '0' ? '' : '1'); } catch {} }
    let demo = false; try { demo = sessionStorage.getItem('heros.demo') === '1'; } catch {}
    if (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && !demo) {
      const { SupabaseStore } = await import('./store/supabase.js?v=1.0.4');
      store = new SupabaseStore({ url: CONFIG.SUPABASE_URL, anonKey: CONFIG.SUPABASE_ANON_KEY, location: CONFIG.LOCATION, bucket: CONFIG.PHOTO_BUCKET, loginDomain: CONFIG.LOGIN_DOMAIN, usersFunction: CONFIG.USERS_FUNCTION || 'gebruikers' });
    } else {
      store = new LocalStore({ location: CONFIG.LOCATION || 'Moerdijk' });
    }
    await store.init();
  } catch (e) {
    app.innerHTML = `<div class="login">${notice('error', 'App kon niet starten.', ' ' + errMsg(e))}</div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}
boot();
