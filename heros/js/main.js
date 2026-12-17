// HEROS Materiaalbeheer — testversie (web-app voor iPhone en Android)
import { CONFIG } from './config.js?v=0.7.0';
import { LocalStore } from './store/local.js?v=0.7.0';
import { esc, fmtDate, fmtDateTime, fmtKg, greeting, compressImage, loadImage, STATUS_LABEL, TYPE_LABEL, CONDITION_LABEL } from './util.js?v=0.7.0';
import { normalizeSp, displaySp, spDigits, matchScanText, cleanUsername } from './sp.js?v=0.7.0';
import { soortFromDescription, NAMEN, normalizeNaam, parseWll, parseMeters, fmtT, fmtM, lineSoort, lineParts, parseSoort, itemMatchesLine } from './soort.js?v=0.7.0';

export const APP_VERSION = '0.7.0';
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
  import: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>',
};
const TYPE_ICON = { uitgifte: I.plus, retour: I.check, schademelding: I.alert, statuswijziging: I.wrench, import: I.import };

// ---------- Hulpjes ----------
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
const isAdmin = () => store.user?.role === 'admin';
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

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
        <a class="iconbtn" href="#/profiel" aria-label="Profiel en account">${I.chevDown}</a>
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
function itemLine(i, extra = '') {
  return `<div class="main"><div class="item-name">${esc(itemName(i))}</div>
    <div class="item-sub"><span class="sp">${esc(displaySp(i))}</span>${testTag(i)}${extra ? ` · ${extra}` : ''}</div></div>`;
}

function errMsg(e) { console.error(e); return e?.message || 'Er ging iets mis.'; }

// ---------- Inloggen ----------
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
    $$('.userpick button').forEach((b) => (b.onclick = async () => { await store.loginDemo(b.dataset.id); location.hash = '#/home'; route(); }));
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
      try { await store.loginPassword(f.get('email'), f.get('password')); location.hash = store.mustChangePassword ? '#/wachtwoord' : '#/home'; route(); }
      catch (e) { viewLogin(errMsg(e)); }
    };
  }
}

// ---------- Startscherm ----------
function viewHome() {
  const first = store.user.name.replace(/\(.*\)/, '').trim();
  layout({ tab: 'home', wide: true, body: `
    <p class="label">Locatie</p>
    <div class="card locpick" title="Eerste proef: alleen Moerdijk"><span class="dot"></span>${esc(store.location)}<span class="chev small muted">alleen deze proef</span></div>
    <h2 class="hello">${greeting()}</h2>
    <p class="sub">${esc(first)}, wat wil je doen?</p>
    <div id="homeProjects"></div>
    <div class="home-actions">
    <a class="action primary" href="#/uitgeven">
      <span class="ic">${I.plus}</span>
      <span class="tx"><strong>Materiaal uitgeven</strong><span>Registreer wat er meegaat</span><span class="hint">Scan of typ het nummer om te starten</span></span>
      <span class="go">${I.chev}</span>
    </a>
    <a class="action secondary" href="#/retour">
      <span class="ic">${I.check}</span>
      <span class="tx"><strong style="color:var(--ink)">Retour melden</strong><span>Staat en foto vastleggen</span><span id="mineCount" class="mine-line"></span></span>
      <span class="chev">${I.chev}</span>
    </a>
    </div>
    <h3 class="section">Snel naar</h3>
    <div class="quick">
      <a href="#/voorraad"><span class="ic">${I.box}</span><strong>Voorraad</strong><span>Bekijk beschikbaar</span></a>
      <a href="#/schade"><span class="ic">${I.down}</span><strong>Meld schade</strong><span>Zet apart voor controle</span></a>
    </div>` });
  store.listProjects({ status: 'open' }).then((list) => {
    const mine = list.filter((p) => p.members.includes(store.user.id)).slice(0, 4);
    const el = $('#homeProjects'); if (!el || !mine.length) return;
    el.innerHTML = `<div class="home-proj"><div class="label" style="margin:0 0 8px">Mijn projecten</div>${mine.map((p) => `
      <a class="proj-card" href="#/project/${esc(p.id)}"><div class="item-name">${esc(p.name)}</div>
      <div class="item-sub">${esc(fmtDay(p.starts_on))}${p.location_text ? ` · ${esc(p.location_text)}` : ''} · ${p.lines.reduce((n, l) => n + l.qty, 0)} stuks op de paklijst</div></a>`).join('')}</div>`;
  }).catch(() => {});
  Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: store.user.id, open: true }).catch(() => [])]).then(([l, lo]) => {
    const n = l.filter((x) => x.holder_id === store.user.id).length + lo.length;
    const el = $('#mineCount'), ic = $('.action.secondary .ic');
    if (el && n) el.textContent = `${n} ${n === 1 ? 'artikel' : 'artikelen'} op jouw naam`;
    if (ic && n) ic.insertAdjacentHTML('beforeend', `<span class="ic-badge" aria-hidden="true">${n}</span>`);
  }).catch(() => {});
}

// ---------- SP-zoekstap (gedeeld door uitgifte, retour en schade) ----------
// Drie manieren om te scannen, allemaal in de app: live met de camera,
// foto maken, of foto uploaden. PaddleOCR (js/paddle.js) leest de tekst op
// het toestel; matchScanText() koppelt die aan de voorraad. Alleen bij precies
// één exacte match gaat de app door naar de controlekaart; opslaan pas na
// bevestigen. Anders: suggesties of handmatig typen.
const LIVE_OK = !!(navigator.mediaDevices?.getUserMedia) && window.isSecureContext;

function findStep(view, { stepText, onFound, compact = false }) {
  let items = null, stream = null, liveOn = false, busy = false, scanId = 0;
  const getItems = async () => (items ||= await store.listItems({}));
  view.innerHTML = `
    ${stepText ? `<p class="step">${esc(stepText)}</p>` : ''}
    <div class="find-grid">
      <div class="card scan-card">
        <div class="scan-title">${I.camera} Scan het SP-nummer</div>
        <div class="scan-btns">
          <button type="button" class="btn red" id="liveBtn">${I.scanText} Live scannen</button>
          <div class="scan-row">
            <label class="btn ghost" for="camInput">${I.camera} Foto maken</label>
            <label class="btn ghost" for="fileInput">${I.upload} Foto uploaden</label>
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
        <div class="or">of typ het nummer</div>
        <form id="spf" autocomplete="off">
          <label class="field"><span>SP-nummer</span>
            <div class="sp-input"><span class="prefix">SP</span><input id="spInput" class="input sp" name="sp" inputmode="numeric" pattern="[0-9]*" enterkeyhint="search" spellcheck="false" placeholder="02553" aria-label="Cijfers van het SP-nummer"></div>
          </label>
          <p class="small muted" style="margin:-6px 0 12px">Typ alleen de cijfers, inclusief nullen vooraan.</p>
          <div id="typeResult"></div>
          <button class="btn outline-red big" type="submit">Zoek artikel</button>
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
      const { readText, toCanvas } = await import('./paddle.js?v=0.7.0');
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
      const { readText, loadEngine } = await import('./paddle.js?v=0.7.0');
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
        if (await handleResult(res.lines, { final: false })) return;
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
  spInput.oninput = (e) => { const c = spDigits(e.target.value); if (c !== e.target.value) e.target.value = c; };
  $('#spf', view).onsubmit = async (ev) => {
    ev.preventDefault();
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
function viewIssue() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Materiaal uitgeven' });
  findStep(view, {
    stepText: 'Stap 1 van 2 — Zoek het artikel op SP-nummer',
    onFound: (item, meta) => confirmIssue(view, item, meta),
  });
}
function confirmIssue(view, item, meta) {
  let error = '', busy = false;
  const render = () => {
    const blocked = item.status !== 'beschikbaar';
    view.innerHTML = `
      <p class="step">Stap 2 van 2 — Controleer en bevestig</p>
      ${scanNote(meta)}
      ${itemCard(item)}
      ${item.status === 'uitgegeven' ? notice('error', 'Al uitgegeven — niet opnieuw uit te geven.', ` Uitgegeven door ${item.holder_name || 'onbekend'} op ${fmtDateTime(item.status_since)}. Eerst retour melden.`) : ''}
      ${item.status === 'quarantaine' ? notice('error', 'In quarantaine — niet uitleenbaar.', ' Kantoor moet het artikel eerst controleren en vrijgeven.') : ''}
      ${error}
      <div class="card" style="margin-top:14px"><div class="kv">
        <div><span>Medewerker</span><b>${esc(store.user.name)}</b></div>
        <div><span>Locatie</span><b>${esc(store.location)}</b></div>
      </div></div>
      <div style="margin-top:18px">
        <button id="ok" class="btn red big" ${blocked || busy ? 'disabled' : ''}>${busy ? '<span class="spinner"></span> Registreren…' : `${I.check} Uitgifte bevestigen`}</button>
        <button id="other" class="btn ghost">Ander nummer</button>
      </div>`;
    $('#other', view).onclick = () => viewIssue();
    $('#ok', view).onclick = async () => {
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
// "Mijn meegenomen artikelen": SP-artikelen én kratten/losse spullen op jouw naam.
// Eén of meer aanvinken -> per stuk foto + staat -> samen bevestigen.
const entryName = (e) => (e.item ? `${itemName(e.item)} (${displaySp(e.item)})` : e.loose.description);

function pickerRow(e, key) {
  if (e.item) return `<label class="row"><input type="checkbox" data-sel="${esc(key)}">${itemLine(e.item, `${esc(fmtKg(e.item.wll_kg))} · uitgegeven ${esc(fmtDate(e.item.status_since))}${e.item.holder_id !== store.user.id ? ` · ${esc(e.item.holder_name || '')}` : ''}`)}</label>`;
  const l = e.loose;
  return `<label class="row"><input type="checkbox" data-sel="${esc(key)}">
    <div class="main"><div class="item-name">${esc(l.description)}${l.qty > 1 ? ` <span class="muted">× ${l.qty}</span>` : ''}</div>
    <div class="item-sub">${l.kind === 'krat' ? 'Krat' : 'Los meegenomen'} · ${esc(fmtDate(l.issued_at))}${l.issued_by !== store.user.id ? ` · ${esc(l.issued_by_name)}` : ''}</div></div>
    <span class="thumb-sm" data-lphoto="${esc(l.photo_path)}"></span></label>`;
}

function returnPicker(view, { entries, emptyText, backTo }) {
  const sel = new Set();
  const keyOf = (e) => (e.item ? 'I:' + e.item.id : 'L:' + e.loose.id);
  view.innerHTML = entries.length ? `
      <div class="list checklist">${entries.map((e) => pickerRow(e, keyOf(e))).join('')}</div>
      <div class="row-actions"><button type="button" class="btn ghost small" id="selAll">Alles selecteren</button></div>
      <button id="goReturn" class="btn red big" disabled>${I.check} Retour melden</button>`
    : `<div class="card empty">${esc(emptyText)}</div>`;
  bindLoosePhotos(view);
  const go = $('#goReturn', view);
  const sync = () => { if (go) { go.disabled = !sel.size; go.innerHTML = `${I.check} Retour melden${sel.size ? ` (${sel.size})` : ''}`; } };
  $$('[data-sel]', view).forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); sync(); }));
  const all = $('#selAll', view);
  if (all) all.onclick = () => { const on = sel.size !== entries.length; $$('[data-sel]', view).forEach((c) => { c.checked = on; on ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); }); sync(); };
  if (go) go.onclick = () => returnBatch(view.closest('#view') || view, entries.filter((e) => sel.has(keyOf(e))), { backTo });
}

async function viewReturn() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Retour melden' });
  const [items, loose] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ userId: store.user.id, open: true }).catch(() => [])]);
  const mine = items.filter((i) => i.holder_id === store.user.id).sort((a, b) => (a.status_since || '').localeCompare(b.status_since || ''));
  const entries = [...mine.map((item) => ({ item })), ...loose.map((l) => ({ loose: l }))];
  view.innerHTML = `
    <h3 class="section" style="margin-top:8px">Mijn meegenomen artikelen <span class="muted">(${entries.length})</span></h3>
    <div id="picker"></div>
    <h3 class="section">Staat het artikel er niet bij?</h3>
    <div id="otherFind"></div>`;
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

async function viewProjects() {
  const view = layout({ tab: 'projecten', title: 'Projecten', wide: true });
  let status = 'open';
  const names = await store.userNames().catch(() => ({}));
  const draw = async () => {
    const list = await store.listProjects({ status });
    const mine = list.filter((p) => p.members.includes(store.user.id));
    const others = list.filter((p) => !p.members.includes(store.user.id));
    const card = (p) => `<a class="proj-card" href="#/project/${esc(p.id)}">
        <div class="item-name">${esc(p.name)}</div>
        <div class="item-sub">${esc(fmtDay(p.starts_on))}${p.location_text ? ` · ${esc(p.location_text)}` : ''}</div>
        <div class="item-sub">${p.members.map((m) => esc(names[m] || '?')).join(', ') || 'Nog niemand ingepland'} · ${p.lines.reduce((n, l) => n + l.qty, 0)} stuks op de paklijst</div></a>`;
    $('#plist', view).innerHTML = (status === 'open' && mine.length ? `<h3 class="section">Mijn projecten</h3><div class="proj-grid">${mine.map(card).join('')}</div>` : '')
      + (others.length || !mine.length ? `<h3 class="section">${status === 'open' && mine.length ? 'Andere projecten' : status === 'open' ? 'Open projecten' : 'Afgeronde projecten'}</h3>
        ${others.length ? `<div class="proj-grid">${others.map(card).join('')}</div>` : '<div class="card empty">Geen projecten.</div>'}` : '');
  };
  view.innerHTML = `
    ${isAdmin() ? `<a class="btn red" href="#/project-bewerk/nieuw" style="margin-bottom:14px">${I.plus} Nieuw project</a>` : ''}
    <div class="chips"><button data-s="open" class="on">Open</button><button data-s="afgerond">Afgerond</button></div>
    <div id="plist"></div>`;
  $$('[data-s]', view).forEach((b) => (b.onclick = () => { status = b.dataset.s; $$('[data-s]', view).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  draw();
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
  const isNew = id === 'nieuw';
  const view = layout({ tab: 'projecten', back: isNew ? '#/projecten' : `#/project/${id}`, title: isNew ? 'Nieuw project' : 'Project bewerken' });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen planning/kantoor kan projecten maken.'); return; }
  const [p, users, items] = await Promise.all([isNew ? null : store.getProject(id), store.listUsers(), store.listItems({})]);
  const namen = [...new Set([...NAMEN.filter((n) => n !== 'Sluiting'), 'Sluiting', ...items.map((i) => parseSoort(i.soort).naam).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'nl'));
  const available = items.filter((i) => i.status === 'beschikbaar');
  const st = { name: p?.name || '', location_text: p?.location_text || '', starts_on: p?.starts_on || new Date().toISOString().slice(0, 10), notes: p?.notes || '',
    members: new Set(p?.members || []),
    lines: (p?.lines || []).map((l) => { const lp = lineParts(l); return { id: l.id, kind: l.kind, naam: lp.naam, wll: numIn(lp.wll_t), wl: numIn(lp.wl_m), qty: l.qty, description: l.description || '' }; }) };
  if (isNew && !st.lines.length) st.lines.push({ kind: 'soort', naam: '', wll: '', wl: '', qty: 1 });
  let err = '', dragFrom = null;
  view.innerHTML = `
    <form id="pf" class="card">
      <label class="field"><span>Projectnaam</span><input class="input" name="name" required maxlength="80" value="${esc(st.name)}" placeholder="Bijv. Hijswerk haven Moerdijk"></label>
      <label class="field"><span>Klant / locatie</span><input class="input" name="location_text" maxlength="120" value="${esc(st.location_text)}"></label>
      <label class="field"><span>Datum</span><input class="input" type="date" name="starts_on" value="${esc(st.starts_on)}"></label>
      <label class="field"><span>Notitie voor de machinist (optioneel)</span><textarea class="input" name="notes" maxlength="500" placeholder="Bijv. nieuwe banden meenemen, oude zijn rafelig">${esc(st.notes)}</textarea></label>
    </form>
    <h3 class="section">Wie gaat er mee?</h3>
    <div id="members"></div>
    <h3 class="section">Paklijst</h3>
    <datalist id="namen">${namen.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
    <div id="lines"></div>
    <div class="scan-row" style="margin-top:10px">
      <button type="button" class="btn ghost" id="addS">${I.plus} Artikel</button>
      <button type="button" class="btn ghost" id="addK">${I.plus} Krat</button>
    </div>
    <div id="err"></div>
    <button id="save" class="btn red big" style="margin-top:18px">${isNew ? 'Project aanmaken' : 'Opslaan'}</button>`;
  const f = $('#pf', view);
  f.oninput = () => { const d = new FormData(f); st.name = d.get('name'); st.location_text = d.get('location_text'); st.starts_on = d.get('starts_on'); st.notes = d.get('notes'); };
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
  $('#save', view).onclick = async () => {
    const showErr = (m) => { $('#err', view).innerHTML = notice('error', m); $('#err', view).scrollIntoView({ block: 'center' }); };
    if (!String(st.name || '').trim()) return showErr('Geef het project een naam.');
    const lines = [];
    for (const l of st.lines) {
      const qty = Math.max(1, parseInt(l.qty, 10) || 1);
      if (l.kind === 'krat') { if (l.description?.trim()) lines.push({ id: l.id, kind: 'krat', description: l.description.trim(), qty }); continue; }
      const naam = normalizeNaam(l.naam).naam;
      if (!naam) continue;
      const w = parseWll(l.wll), wl = parseMeters(l.wl);
      if (w.bad) return showErr(`WLL bij "${naam}" is geen getal. Vul tonnen in, bijv. 9,5.`);
      if (Number.isNaN(wl)) return showErr(`Werklengte bij "${naam}" is geen getal. Vul meters in, bijv. 6.`);
      lines.push({ id: l.id, kind: 'soort', naam, wll_t: w.t, wl_m: wl, soort: lineSoort(naam, w.t), qty });
    }
    $('#save', view).disabled = true;
    try {
      const pid = await store.saveProject({ id: isNew ? null : id, name: st.name, location_text: st.location_text, starts_on: st.starts_on, notes: st.notes, members: [...st.members], lines });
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
  const canDel = (by) => by === store.user.id || isAdmin();
  const chip = (i) => `<a class="sp-chip" href="#/item/${esc(i.id)}">${esc(displaySp(i))}</a>`;
  const lphoto = (x) => `<span class="thumb-sm" data-lphoto="${esc(x.photo_path)}" title="${esc(x.description)}"></span>`;
  const fotoChip = (x) => `<span class="foto-chip"><span class="thumb-sm" data-lphoto="${esc(x.photo_path)}"></span><span>alleen foto${x.qty > 1 ? ' × ' + x.qty : ''}</span>${isAdmin() ? `<button class="linkbtn" data-link="${esc(x.id)}">SP koppelen</button>` : ''}</span>`;
  const setupMissing = spots === null || notes === null;
  view.innerHTML = `
    <div class="proj-head">
      <div class="small muted">${esc(fmtDay(p.starts_on))}${p.location_text ? ` · ${esc(p.location_text)}` : ''}${open ? '' : ' · <b>afgerond</b>'}</div>
      <h2 class="page" style="margin:2px 0 4px">${esc(p.name)}</h2>
      <div class="small muted">${p.members.map((m) => esc(names[m] || '?')).join(', ') || 'Nog niemand ingepland'}</div>
    </div>
    ${p.notes ? `<div class="plan-note"><div class="label">Notitie van planning</div><p>${esc(p.notes)}</p></div>` : ''}
    ${s.missing && open && s.outstanding ? notice('warn', `Nog ${s.missing} stuk${s.missing === 1 ? '' : 's'} van de paklijst niet meegenomen.`, '') : open && p.lines.length && !s.missing ? notice('ok', 'Paklijst compleet.', '') : ''}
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
    <div class="note-add"><textarea class="input" id="noteText" maxlength="1000" placeholder="Bijv. 1 sluiting pen loopt stroef"></textarea>
      <button class="btn ghost" id="addNote" disabled>Notitie plaatsen</button></div>`}
    <h3 class="section">Retour</h3>
    ${s.outstanding ? `<button class="btn red big" id="ret">${I.check} Retour melden (${s.outstanding} uitstaand)</button>` : '<div class="card empty">Niets uitstaand voor dit project.</div>'}
    ${isAdmin() ? `<h3 class="section">Planning</h3><div class="scan-row">
      <a class="btn ghost" href="#/project-bewerk/${esc(p.id)}">Bewerken</a>
      <button class="btn ghost" id="status">${open ? 'Project afronden' : 'Heropenen'}</button></div>` : ''}`;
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
    ${item.status === 'uitgegeven' ? notice('error', 'Al uitgegeven.', ` Staat op naam van ${item.holder_name || 'onbekend'}. Eerst retour melden.`) : ''}
    ${item.status === 'quarantaine' ? notice('error', 'In quarantaine — niet uitleenbaar.', '') : ''}
    ${!blocked && wrongSoort ? notice('warn', `Dit is een ${itemName(item)}.`, ` De regel vraagt ${lineTitle(line)}. Je kunt het toch meenemen; het komt dan bij "Extra meegenomen".`) : ''}
    <div id="err"></div>
    <button id="ok" class="btn red big" ${blocked ? 'disabled' : ''}>${I.check} ${wrongSoort ? 'Toch meenemen' : 'Meenemen voor dit project'}</button>
    <button id="other" class="btn ghost">Ander nummer</button>
    <button id="back" class="btn ghost">Terug naar project</button>`;
  $('#other', view).onclick = () => projectScan(view, p, line);
  $('#back', view).onclick = () => viewProject(p.id);
  $('#ok', view).onclick = async () => {
    $('#ok', view).disabled = true;
    try { await store.issueItem(item.id, { projectId: p.id }); toast(`${displaySp(item)} meegenomen`); viewProject(p.id); }
    catch (e) { $('#err', view).innerHTML = notice('error', 'Niet geregistreerd.', ' ' + errMsg(e)); $('#ok', view).disabled = false; }
  };
}

// Meenemen met een foto: krat, iets extra, of een paklijstartikel zonder (leesbaar) SP-nummer
function looseForm(view, p, line, { kind, remaining = 1 }) {
  const st = { description: kind === 'foto' ? lineTitle(line) : line?.description || '', qty: Math.max(1, remaining), photoBlob: null, photoUrl: null, busy: false, progress: '', error: '' };
  const step = kind === 'foto' ? `Maak een foto van de <b>${esc(lineTitle(line))}</b>. Geen SP-nummer nodig: de foto is genoeg. Kantoor kan het SP-nummer later koppelen.`
    : kind === 'krat' ? 'Maak een foto van de krat (liefst open, zodat je ziet wat erin zit).'
    : 'Iets zonder SP-nummer meenemen: foto, omschrijving en aantal.';
  const render = () => {
    const ready = st.photoBlob && st.description.trim() && !st.busy;
    view.innerHTML = `<h3 class="section" style="margin-top:4px">${esc(p.name)}</h3>
      <p class="step">${step}</p>
      ${st.photoUrl ? `<img class="photo-preview" src="${st.photoUrl}" alt="Foto"><label class="btn ghost" for="lp" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
        : `<label class="photo-btn" for="lp">${I.camera}Maak foto<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
      <input id="lp" class="sr-only" type="file" accept="image/*" capture="environment">
      ${kind === 'foto' ? '' : `<label class="field" style="margin-top:14px"><span>Omschrijving</span><input class="input" id="ld" maxlength="120" value="${esc(st.description)}" placeholder="${kind === 'krat' ? 'Bijv. grijze krat' : 'Bijv. 4 spanbanden geel'}"></label>`}
      ${kind === 'krat' ? '' : `<label class="field" style="margin-top:${kind === 'foto' ? 14 : 0}px"><span>Aantal op deze foto</span><input class="input" id="lq" type="number" min="1" max="999" inputmode="numeric" value="${esc(st.qty)}"></label>`}
      ${st.error}
      ${st.busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(st.progress || 'Opslaan…')}</strong></div></div>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Meenemen</button>
      <button id="back" class="btn ghost">Terug naar project</button>`;
    $('#lp', view).onchange = async (ev) => {
      const f = ev.target.files?.[0]; if (!f) return;
      try { st.photoBlob = await compressImage(f); st.photoUrl && URL.revokeObjectURL(st.photoUrl); st.photoUrl = URL.createObjectURL(st.photoBlob); st.error = ''; }
      catch (e) { st.error = notice('error', 'Foto kon niet worden verwerkt.', ' ' + errMsg(e)); }
      render();
    };
    const d = $('#ld', view); if (d) d.oninput = (e) => { st.description = e.target.value; $('#ok', view).disabled = !(st.photoBlob && st.description.trim()); };
    const q = $('#lq', view); if (q) q.oninput = (e) => (st.qty = e.target.value);
    $('#back', view).onclick = () => viewProject(p.id);
    $('#ok', view).onclick = async () => {
      st.busy = true; st.error = ''; render();
      try {
        await store.registerLoose({ projectId: p.id, lineId: line?.id || null, kind, description: st.description, qty: kind === 'krat' ? 1 : parseInt(st.qty, 10) || 1, photoBlob: st.photoBlob, onProgress: (m) => { st.progress = m; render(); } });
        toast('Meegenomen'); viewProject(p.id);
      } catch (e) { st.busy = false; st.error = notice('error', 'Niet geregistreerd.', ' ' + errMsg(e)); render(); }
    };
  };
  render();
}

// Kantoor koppelt achteraf een SP-nummer aan iets dat met alleen een foto is meegenomen
function linkForm(view, p, x, line) {
  view.innerHTML = `<h3 class="section" style="margin-top:4px">SP koppelen</h3>
    <p class="step">${esc(x.issued_by_name)} nam dit mee met alleen een foto${line ? ` (${esc(lineTitle(line))})` : ''}${x.qty > 1 ? `, ${x.qty} stuks op de foto` : ''}. Welk SP-nummer is het?</p>
    <div id="ph" class="photo-wrap"></div><div id="f"></div>
    <button class="btn ghost" id="back">Terug naar project</button>`;
  store.getLoosePhotoUrl(x.photo_path).then((url) => { $('#ph', view).innerHTML = `<img class="photo-preview" src="${esc(url)}" alt="Foto">`; }).catch(() => {});
  $('#back', view).onclick = () => viewProject(p.id);
  findStep($('#f', view), { onFound: (item, meta) => {
    const wrong = line && !itemMatchesLine(item, line);
    view.innerHTML = `${scanNote(meta)}${itemCard(item)}
      ${item.status !== 'beschikbaar' ? notice('error', `${displaySp(item)} staat niet als beschikbaar.`, ` Status: ${STATUS_LABEL[item.status] || item.status}${item.holder_name ? ', bij ' + item.holder_name : ''}. Eerst corrigeren.`) : ''}
      ${wrong ? notice('warn', `Dit is een ${itemName(item)}.`, ` De regel vraagt ${lineTitle(line)}.`) : ''}
      ${item.status === 'beschikbaar' ? notice('info', `Komt op naam van ${x.issued_by_name}.`, x.qty > 1 ? ' De foto telt daarna één stuk minder.' : ' De foto-registratie wordt dan gesloten.') : ''}
      <div id="err"></div>
      <button id="ok" class="btn red big" ${item.status === 'beschikbaar' ? '' : 'disabled'}>${I.check} Koppelen</button>
      <button id="other" class="btn ghost">Ander nummer</button>
      <button id="back" class="btn ghost">Terug naar project</button>`;
    $('#other', view).onclick = () => linkForm(view, p, x, line);
    $('#back', view).onclick = () => viewProject(p.id);
    $('#ok', view).onclick = async () => {
      $('#ok', view).disabled = true;
      try { await store.linkLoose(x.id, item.id); toast(`${displaySp(item)} gekoppeld`); viewProject(p.id); }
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

// ---------- Kantoor: uitstaand per medewerker ----------
async function viewOutstanding() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Uitstaand per medewerker', wide: true });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  const [out, loose] = await Promise.all([store.listItems({ status: 'uitgegeven' }), store.listLoose({ open: true }).catch(() => [])]);
  const groups = new Map();
  out.forEach((i) => { const k = i.holder_name || 'Onbekend'; (groups.get(k) || groups.set(k, []).get(k)).push(i); });
  loose.forEach((l) => { const k = l.issued_by_name || 'Onbekend'; (groups.get(k) || groups.set(k, []).get(k)).push({ loose: l }); });
  const names = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  view.innerHTML = `
    <p class="sub">${out.length + loose.length} stuks uitstaand, bij ${names.length} medewerker${names.length === 1 ? '' : 's'}.</p>
    <a class="btn ghost small" href="#/activiteit" style="margin-bottom:16px">Retourfoto's controleren (Activiteit → Retour)</a>
    ${names.length ? names.map((n) => `
      <h3 class="section">${esc(n)} <span class="muted">(${groups.get(n).length})</span></h3>
      <div class="list">${groups.get(n).sort((a, b) => (a.status_since || a.loose?.issued_at || '').localeCompare(b.status_since || b.loose?.issued_at || '')).map((i) => i.loose
        ? `<a href="#/project/${esc(i.loose.project_id || '')}"><div class="main"><div class="item-name">${esc(i.loose.description)}${i.loose.qty > 1 ? ' × ' + i.loose.qty : ''}</div><div class="item-sub">${i.loose.kind === 'krat' ? 'Krat' : i.loose.kind === 'foto' ? 'Alleen foto' : 'Los'} · sinds ${esc(fmtDate(i.loose.issued_at))}</div></div><span class="thumb-sm" data-lphoto="${esc(i.loose.photo_path)}"></span></a>`
        : `<a href="#/item/${esc(i.id)}">${itemLine(i, `${esc(fmtKg(i.wll_kg))} · sinds ${esc(fmtDate(i.status_since))}`)}</a>`).join('')}
      </div>`).join('') : '<div class="card empty">Er staat niets uit.</div>'}`;
  bindLoosePhotos(view);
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
let invState = { q: '', status: '' };
async function viewInventory() {
  const view = layout({ tab: 'voorraad', title: 'Voorraad', wide: true });
  const all = await store.listItems({});
  const counts = { '': all.length, beschikbaar: 0, uitgegeven: 0, quarantaine: 0 };
  all.forEach((i) => counts[i.status]++);
  const anyTest = all.some((i) => i.is_test);
  view.innerHTML = `
    <p class="sub" style="margin-bottom:12px">${esc(store.location)} · ${all.length} artikelen</p>
    ${anyTest ? notice('warn', 'Tijdelijke proefdata', ' Dit is een kleine testselectie, niet de volledige voorraad.') : ''}
    ${all.length === 0 ? notice('info', 'Nog geen artikelen.', isAdmin() ? ' Laad de proefdata via Profiel → Artikelen importeren.' : ' Vraag kantoor om de proefdata te laden.') : ''}
    <input id="q" class="input" type="search" placeholder="Zoek op SP-nummer of omschrijving" value="${esc(invState.q)}" style="margin-bottom:12px">
    <div class="chips">${[['', 'Alle'], ['beschikbaar', 'Beschikbaar'], ['uitgegeven', 'Uitgegeven'], ['quarantaine', 'Quarantaine']]
      .map(([v, l]) => `<button data-s="${v}" class="${invState.status === v ? 'on' : ''}">${l} (${counts[v]})</button>`).join('')}</div>
    <div id="results" class="list"></div>`;
  const draw = async () => {
    const items = await store.listItems(invState);
    $('#results', view).innerHTML = items.length
      ? items.map((i) => `<a href="#/item/${esc(i.id)}">${itemLine(i, `${esc(fmtKg(i.wll_kg))}`)}${statusBadge(i.status)}</a>`).join('')
      : '<div class="empty">Geen artikelen gevonden.</div>';
  };
  let t;
  $('#q', view).oninput = (e) => { invState.q = e.target.value; clearTimeout(t); t = setTimeout(draw, 150); };
  $$('[data-s]', view).forEach((b) => (b.onclick = () => { invState.status = b.dataset.s; $$('[data-s]', view).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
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
    ${isAdmin() ? `
      <h3 class="section">Kantoor / admin</h3>
      <div class="list">
        <a href="#/admin/gebruikers"><div class="main"><b style="font-family:inherit">Gebruikers</b><div>Accounts en rollen beheren</div></div>${I.chev}</a>
        <a href="#/admin/uitstaand"><div class="main"><b style="font-family:inherit">Uitstaand per medewerker</b><div>Wie heeft wat meegenomen</div></div>${I.chev}</a>
        <a href="#/admin/import"><div class="main"><b style="font-family:inherit">Artikelen importeren</b><div>Excel-bestand of proefdata laden</div></div>${I.chev}</a>
        <a href="#/activiteit"><div class="main"><b style="font-family:inherit">Alle transacties en foto's</b><div>Uitgifte, retour, schade, correcties</div></div>${I.chev}</a>
      </div>` : ''}
    ${store.mode !== 'local' ? `<div class="list" style="margin-top:12px"><a href="#/wachtwoord"><div class="main"><b style="font-family:inherit">Wachtwoord wijzigen</b></div>${I.chev}</a></div>` : ''}
    <div style="margin-top:22px">
      <button id="logout" class="btn outline-red">${store.mode === 'local' ? 'Wissel van account' : 'Uitloggen'}</button>
      ${store.mode === 'local' && isAdmin() ? '<button id="reset" class="btn ghost">Demo volledig wissen</button>' : ''}
    </div>
    <p class="small muted" style="text-align:center;margin-top:18px">Testversie ${esc(APP_VERSION)} · niet voor productiegebruik</p>`;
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
        const { readXlsxFirstSheet } = await import('./xlsx.js?v=0.7.0');
        const { rows } = await readXlsxFirstSheet(await f.arrayBuffer());
        await analyse(rows, 'excel: ' + f.name, $('#istest', view).checked);
      } catch (e) { out = notice('error', 'Bestand kon niet worden gelezen.', ' ' + errMsg(e)); draw(); }
    };
    const c = $('#doimport', view);
    if (c) c.onclick = async () => {
      c.disabled = true;
      try {
        const r = await store.importItems(preview.items, { isTest: preview.isTest, source: preview.source });
        out = notice('ok', `${r.added} artikelen geïmporteerd.`, preview.skipped.length ? ` ${preview.skipped.length} overgeslagen (bestonden al).` : '');
        preview = null; viewImportRefresh();
      } catch (e) { out = notice('error', 'Import mislukt — er is niets opgeslagen.', ' ' + errMsg(e)); draw(); }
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
    const { mapRows } = await import('./importer.js?v=0.7.0');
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
  if (!store.user) { if (hash !== 'login') history.replaceState(null, '', '#/login'); return viewLogin(); }
  const [name, arg] = hash.split('/');
  if (store.mustChangePassword && name !== 'wachtwoord') { history.replaceState(null, '', '#/wachtwoord'); return viewPassword(true); }
  try {
    switch (name) {
      case 'login': case 'home': case '': return viewHome();
      case 'uitgeven': return viewIssue();
      case 'projecten': return await viewProjects();
      case 'project': return await viewProject(arg);
      case 'project-bewerk': return await viewProjectEdit(arg);
      case 'retour': return await viewReturn();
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
      const { SupabaseStore } = await import('./store/supabase.js?v=0.7.0');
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
