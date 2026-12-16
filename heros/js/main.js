// HEROS Materiaalbeheer — testversie (web-app voor iPhone en Android)
import { CONFIG } from './config.js?v=0.5.3';
import { LocalStore } from './store/local.js?v=0.5.3';
import { esc, fmtDate, fmtDateTime, fmtKg, greeting, compressImage, loadImage, STATUS_LABEL, TYPE_LABEL, CONDITION_LABEL } from './util.js?v=0.5.3';
import { normalizeSp, displaySp, spDigits, matchScanText } from './sp.js?v=0.5.3';

export const APP_VERSION = '0.5.3';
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
          ${[['home', 'Home', I.home], ['voorraad', 'Voorraad', I.box], ['activiteit', 'Activiteit', I.clock], ['profiel', 'Profiel', I.user]]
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
      <div class="desc">${esc(it.description || 'Geen omschrijving')}${testTag(it)}</div>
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

// Lijstregel: naam van het artikel groot, SP-nummer (en extra info) eronder
function itemLine(i, extra = '') {
  return `<div class="main"><div class="item-name">${esc(i.description || 'Geen omschrijving')}</div>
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
  store.listItems({ status: 'uitgegeven' }).then((l) => {
    const n = l.filter((x) => x.holder_id === store.user.id).length;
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
      const { readText, toCanvas } = await import('./paddle.js?v=0.5.3');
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
      const { readText, loadEngine } = await import('./paddle.js?v=0.5.3');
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
// Bovenaan: "Mijn meegenomen artikelen" (op naam van de ingelogde medewerker).
// Eén of meer aanvinken -> per artikel foto + staat -> samen bevestigen.
// Staat het artikel er niet bij: scannen of typen. Staat het op naam van een
// ander, dan wordt dat duidelijk getoond en is een extra bevestiging nodig.
async function viewReturn() {
  const view = layout({ tab: 'home', back: '#/home', title: 'Retour melden' });
  const mine = (await store.listItems({ status: 'uitgegeven' })).filter((i) => i.holder_id === store.user.id)
    .sort((a, b) => (a.status_since || '').localeCompare(b.status_since || ''));
  const sel = new Set();
  view.innerHTML = `
    <h3 class="section" style="margin-top:8px">Mijn meegenomen artikelen <span class="muted">(${mine.length})</span></h3>
    ${mine.length ? `
      <div class="list checklist">${mine.map((i) => `
        <label class="row">
          <input type="checkbox" data-sel="${esc(i.id)}">
          ${itemLine(i, `${esc(fmtKg(i.wll_kg))} · uitgegeven ${esc(fmtDate(i.status_since))}`)}
        </label>`).join('')}
      </div>
      <div class="row-actions">
        <button type="button" class="btn ghost small" id="selAll">Alles selecteren</button>
      </div>
      <button id="goReturn" class="btn red big" disabled>${I.check} Retour melden</button>`
    : '<div class="card empty">Er staan geen artikelen op jouw naam.</div>'}
    <h3 class="section">Staat het artikel er niet bij?</h3>
    <div id="otherFind"></div>`;
  const go = $('#goReturn', view);
  const sync = () => { if (go) { go.disabled = !sel.size; go.innerHTML = `${I.check} Retour melden${sel.size ? ` (${sel.size})` : ''}`; } };
  $$('[data-sel]', view).forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); sync(); }));
  const all = $('#selAll', view);
  if (all) all.onclick = () => { const on = sel.size !== mine.length; $$('[data-sel]', view).forEach((c) => { c.checked = on; on ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); }); sync(); };
  if (go) go.onclick = () => returnBatch(view, mine.filter((i) => sel.has(i.id)).map((item) => ({ item })));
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
  if (item.holder_id === store.user.id) return returnBatch(view, [{ item, meta }]);
  view.innerHTML = `${scanNote(meta)}${itemCard(item)}
    ${notice('warn', `Dit artikel staat op naam van ${item.holder_name || 'een andere medewerker'}.`, ` Uitgegeven op ${fmtDateTime(item.status_since)}. Breng je het namens die collega terug? Dan wordt vastgelegd dat jij het hebt teruggebracht.`)}
    <label class="confirm-line"><input type="checkbox" id="onBehalf"> Ik breng dit artikel terug namens ${esc(item.holder_name || 'deze collega')}</label>
    <button id="cont" class="btn red big" disabled>Verder met retour</button>
    ${back}`;
  $('#onBehalf', view).onchange = (e) => ($('#cont', view).disabled = !e.target.checked);
  $('#cont', view).onclick = () => returnBatch(view, [{ item, meta, onBehalfOf: item.holder_name || 'onbekend' }]);
  $('#other', view).onclick = () => viewReturn();
}

function returnBatch(view, entries) {
  const st = entries.map((e) => ({ ...e, photoBlob: null, photoUrl: null, condition: null, note: '', result: null, error: '' }));
  let busy = false, progress = '';
  const pending = () => st.filter((s) => !s.result);
  const complete = (s) => s.photoBlob && s.condition && (s.condition === 'in_orde' || s.note.trim());
  const render = () => {
    const open = pending();
    if (!open.length) return finish();
    const ready = open.every(complete) && !busy;
    view.innerHTML = `
      <p class="step">Per artikel: maak een foto en geef aan of het in orde is.</p>
      ${st.map((s, k) => s.result ? '' : `
        <div class="ret-block" data-k="${k}">
          ${scanNote(s.meta)}
          ${itemCard(s.item, { showHolder: false })}
          ${s.onBehalfOf ? notice('info', `Retour namens ${s.onBehalfOf}`, '') : ''}
          <div class="card">
            ${s.photoUrl ? `<img class="photo-preview" src="${s.photoUrl}" alt="Foto ${esc(displaySp(s.item))}"><label class="btn ghost" for="ph${k}" style="margin-top:10px">${I.camera} Nieuwe foto</label>`
              : `<label class="photo-btn" for="ph${k}">${I.camera}Foto van ${esc(displaySp(s.item))}<span class="small muted" style="font-weight:400">Verplicht</span></label>`}
            <input id="ph${k}" class="sr-only" type="file" accept="image/*" capture="environment" data-ph="${k}">
            <p class="label" style="margin-top:16px;font-weight:600;color:var(--ink)">Is het artikel in orde?</p>
            <div class="choice">${[['in_orde', 'In orde', 'Direct weer beschikbaar'], ['beschadigd', 'Beschadigd', 'Gaat in quarantaine'], ['twijfel', 'Twijfel', 'Gaat in quarantaine, kantoor controleert']]
              .map(([v, l, d]) => `<button type="button" data-c="${k}:${v}" class="${s.condition === v ? 'sel' : ''}"><span class="dot"></span><span>${l}<small>${d}</small></span></button>`).join('')}</div>
            ${s.condition && s.condition !== 'in_orde' ? `<label class="field" style="margin-top:12px"><span>Wat is er aan de hand? (verplicht)</span><textarea class="input" data-note="${k}" maxlength="500">${esc(s.note)}</textarea></label>` : ''}
            ${s.error}
          </div>
        </div>`).join('')}
      ${busy ? `<div class="notice info"><span class="spinner"></span><div><strong>${esc(progress)}</strong></div></div>` : ''}
      ${!ready && !busy ? `<p class="small muted">Nog nodig: ${open.filter((s) => !complete(s)).map((s) => `${displaySp(s.item)} (${[!s.photoBlob && 'foto', !s.condition && 'staat', s.condition && s.condition !== 'in_orde' && !s.note.trim() && 'omschrijving'].filter(Boolean).join(', ')})`).join('; ')}</p>` : ''}
      <button id="ok" class="btn red big" ${ready ? '' : 'disabled'}>${I.check} Retour bevestigen${open.length > 1 ? ` (${open.length})` : ''}</button>
      <button id="cancel" class="btn ghost" ${busy ? 'disabled' : ''}>Annuleren</button>`;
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
    $('#cancel', view).onclick = () => viewReturn();
    $('#ok', view).onclick = async () => {
      busy = true;
      for (const s of pending()) {
        progress = `${displaySp(s.item)}: opslaan…`; render();
        try {
          const note = [s.onBehalfOf ? `Teruggebracht namens ${s.onBehalfOf}` : '', s.note.trim()].filter(Boolean).join(' — ');
          s.result = await store.returnItem(s.item.id, { condition: s.condition, note, photoBlob: s.photoBlob, onProgress: (m) => { progress = `${displaySp(s.item)}: ${m}`; render(); } });
        } catch (e) {
          s.error = notice('error', 'Retour NIET geregistreerd.', ' ' + errMsg(e));
          s.item = (await store.getItem(s.item.id).catch(() => null)) || s.item;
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
        const okRet = s.result.tx.new_status === 'beschikbaar';
        return `<div class="row"><div class="main"><b>${esc(displaySp(s.item))}</b><div>${esc(s.item.description || '')}</div><div>${okRet ? 'Direct weer beschikbaar' : 'In quarantaine — kantoor controleert'}</div></div>${statusBadge(s.result.item.status)}</div>`;
      }).join('')}</div>
      <div style="margin-top:18px"><a class="btn red big" href="#/retour" id="again">Nog een retour melden</a><a class="btn ghost" href="#/home">Naar start</a></div>`;
    $('#again', view).onclick = (e) => { e.preventDefault(); viewReturn(); };
  };
  render();
}

// ---------- Kantoor: uitstaand per medewerker ----------
async function viewOutstanding() {
  const view = layout({ tab: 'profiel', back: '#/profiel', title: 'Uitstaand per medewerker', wide: true });
  if (!isAdmin()) { view.innerHTML = notice('error', 'Alleen voor kantoor/admin.'); return; }
  const out = await store.listItems({ status: 'uitgegeven' });
  const groups = new Map();
  out.forEach((i) => { const k = i.holder_name || 'Onbekend'; (groups.get(k) || groups.set(k, []).get(k)).push(i); });
  const names = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  view.innerHTML = `
    <p class="sub">${out.length} artikelen uitgegeven, bij ${names.length} medewerker${names.length === 1 ? '' : 's'}.</p>
    <a class="btn ghost small" href="#/activiteit" style="margin-bottom:16px">Retourfoto's controleren (Activiteit → Retour)</a>
    ${names.length ? names.map((n) => `
      <h3 class="section">${esc(n)} <span class="muted">(${groups.get(n).length})</span></h3>
      <div class="list">${groups.get(n).sort((a, b) => (a.status_since || '').localeCompare(b.status_since || '')).map((i) => `
        <a href="#/item/${esc(i.id)}">${itemLine(i, `${esc(fmtKg(i.wll_kg))} · sinds ${esc(fmtDate(i.status_since))}`)}</a>`).join('')}
      </div>`).join('') : '<div class="card empty">Er staat niets uit.</div>'}`;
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
  const draw = async (msg = '') => {
    const users = await store.listUsers();
    view.innerHTML = `
      ${msg}
      <div class="list">${users.map((u) => `
        <div class="row">
          <span class="avatar">${esc(initials(u.name))}</span>
          <div class="main"><b style="font-family:inherit">${esc(u.name)}</b>${u.active ? '' : ' <span class="tag">INACTIEF</span>'}<div>${u.role === 'admin' ? 'Kantoor / admin' : 'Medewerker'}</div></div>
          ${u.id !== store.user.id ? `<button class="btn ghost small" data-role="${esc(u.id)}" data-to="${u.role === 'admin' ? 'medewerker' : 'admin'}">${u.role === 'admin' ? 'Maak medewerker' : 'Maak admin'}</button>
          <button class="btn ghost small" data-act="${esc(u.id)}" data-to="${u.active ? '0' : '1'}">${u.active ? 'Deactiveer' : 'Activeer'}</button>` : '<span class="small muted">jij</span>'}
        </div>`).join('')}</div>
      ${store.mode === 'local' ? `
        <h3 class="section">Demo-account toevoegen</h3>
        <form id="uf" class="card">
          <label class="field"><span>Naam</span><input class="input" name="name" required maxlength="60" placeholder="Bijv. Medewerker Magazijn 3"></label>
          <label class="field"><span>Rol</span><select class="input" name="role"><option value="medewerker">Medewerker</option><option value="admin">Kantoor / admin</option></select></label>
          <button class="btn red">Toevoegen</button>
        </form>`
      : notice('info', 'Nieuwe medewerker toevoegen', ' Zet de medewerker in de Excel-accountlijst (07_Accounts_PRIVE) en draai tools/maak_accounts.py op de Mac. Daarna staat hij hier. Rol en actief/inactief kun je hier wijzigen.')}`;
    $$('[data-role]', view).forEach((b) => (b.onclick = async () => { try { await store.updateUser(b.dataset.role, { role: b.dataset.to }); draw(notice('ok', 'Rol aangepast.')); } catch (e) { draw(notice('error', errMsg(e))); } }));
    $$('[data-act]', view).forEach((b) => (b.onclick = async () => { try { await store.updateUser(b.dataset.act, { active: b.dataset.to === '1' }); draw(notice('ok', 'Account bijgewerkt.')); } catch (e) { draw(notice('error', errMsg(e))); } }));
    const f = $('#uf', view);
    if (f) f.onsubmit = async (ev) => { ev.preventDefault(); const d = new FormData(f); try { await store.addUser({ name: d.get('name'), role: d.get('role') }); draw(notice('ok', 'Account toegevoegd.')); } catch (e) { draw(notice('error', errMsg(e))); } };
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
      <h3 class="section">Proefdata verwijderen</h3>
      <div class="card">
        <p class="small muted" style="margin-top:0">${testCount} artikelen gemarkeerd als PROEF. Verwijdert ook hun transacties en foto's.</p>
        <button id="del" class="btn outline-red" ${testCount ? '' : 'disabled'}>Verwijder alle proefdata</button>
      </div>`;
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
        const { readXlsxFirstSheet } = await import('./xlsx.js?v=0.5.3');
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
    const { mapRows } = await import('./importer.js?v=0.5.3');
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
    ${p.items.length ? `<table class="mini" style="margin:6px 0 12px"><tr><th>SP</th><th>Omschrijving</th><th>WLL</th><th>Keuring</th></tr>${p.items.slice(0, 8).map((i) => `<tr><td>${esc(i.sp_original)}</td><td>${esc(i.description || '')}</td><td>${esc(fmtKg(i.wll_kg))}</td><td>${esc(fmtDate(i.inspected_on))}</td></tr>`).join('')}${p.items.length > 8 ? `<tr><td colspan="4" class="muted">… en ${p.items.length - 8} meer</td></tr>` : ''}</table>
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
      const { SupabaseStore } = await import('./store/supabase.js?v=0.5.3');
      store = new SupabaseStore({ url: CONFIG.SUPABASE_URL, anonKey: CONFIG.SUPABASE_ANON_KEY, location: CONFIG.LOCATION, bucket: CONFIG.PHOTO_BUCKET, loginDomain: CONFIG.LOGIN_DOMAIN });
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
