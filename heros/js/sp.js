// SP-nummers (Smit Polyweb) — normalisatie en herkenning uit OCR-tekst.
//
// Regels uit de afspraken:
// - Het originele nummer (bijv. "S.P.02553") wordt altijd als tekst bewaard.
// - Voor zoeken gebruiken we een genormaliseerde kopie: hoofdletters, zonder
//   punten, spaties, streepjes of dubbele punten. Cijfers en voorloopnullen
//   blijven ALTIJD staan.
// - Typt iemand alleen cijfers ("02553"), dan zoeken we op "SP02553".
//   "2553" matcht dus NIET met "S.P.02553": voorloopnullen tellen mee.

export function normalizeSp(input) {
  if (input == null) return '';
  let s = String(input).toUpperCase().replace(/[\s.\-:,_/]/g, '');
  if (/^\d+$/.test(s)) s = 'SP' + s;
  return s;
}

// Andere codes (niet-SP, bijv. "AB 719-720", "4128-01"): hoofdletters, zonder scheidingstekens, GEEN "SP" ervoor.
export function normalizeCode(input) {
  return input == null ? '' : String(input).toUpperCase().replace(/[\s.\-:,_/]/g, '');
}
// Is de originele code een SP-nummer? "S.P.02553", "SP 02553", of alleen cijfers zonder streepje ("02553").
export function isSpOriginal(o) {
  const s = String(o ?? '').trim();
  return /^s\s*\.?\s*p\s*[.:]?\s*\d/i.test(s) || /^\d[\d\s.]*$/.test(s);
}
export const isSpNorm = (n) => /^SP\d+$/.test(String(n || ''));
// Zoekkopie bij import: SP-nummers als "SP…", andere codes houden hun eigen code
export function normalizeImportCode(original) {
  return isSpOriginal(original) ? normalizeSp(original) : normalizeCode(original);
}

// Weergave in de app: altijd "SP" + cijfers (bijv. SP02553), zoals de
// medewerkers het ook intypen. Het opgeslagen origineel uit de import
// (bijv. "S.P.02553") blijft ongewijzigd bewaard en is zichtbaar bij het artikel.
export function formatSpProposal(digits) {
  return 'SP' + digits;
}
export function displaySp(item) {
  if (isSpNorm(item?.sp_norm)) return item.sp_norm;
  return String(item?.sp_original || item?.sp_norm || '').trim();
}
// Alleen het cijferdeel (voor het invoerveld met vast "SP"-voorvoegsel)
export function spDigits(input) {
  const n = normalizeSp(input);
  return n.startsWith('SP') ? n.slice(2) : n.replace(/\D/g, '');
}

// Zoekt in ruwe OCR-tekst naar iets dat op een SP-nummer lijkt.
// Geeft { value, confidence: 'sp' | 'digits' } of null.
export function extractSpFromText(text) {
  if (!text) return null;
  const t = String(text).replace(/\r/g, ' ');
  // Veelvoorkomende OCR-verwarringen binnen het cijferdeel
  const fixDigits = (d) => d.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss](?=\d)/g, '5');

  // 1) "S.P.02553", "SP 02553", "S P. 0255 3", "5.P.02553"
  const re = /[S5$]\s*[.,·]?\s*P\s*[.,:·]?\s*([0-9OoIl|](?:\s?[0-9OoIl|]){2,7})/i;
  const m = t.match(re);
  if (m) {
    const digits = fixDigits(m[1].replace(/\s/g, ''));
    if (/^\d{3,8}$/.test(digits)) return { value: formatSpProposal(digits), confidence: 'sp' };
  }
  // 2) Alleen een cijferreeks gevonden (bijv. tag deels onleesbaar)
  const d = t.match(/(?:^|[^0-9])(0\d{3,6}|\d{4,7})(?![0-9])/);
  if (d) return { value: formatSpProposal(d[1]), confidence: 'digits' };
  return null;
}

// ---------------------------------------------------------------------------
// Gescande tekst (iPhone "Tekst scannen", Google Lens, plakken) koppelen aan
// de voorraad. De voorraadlijst is de enige bron van geldige nummers:
// - Automatisch kiezen ALLEEN als precies één artikel exact voorkomt.
// - Meerdere exacte treffers -> suggesties, niets kiezen.
// - Bijna-treffers (1 cijfer anders / ontbrekend) -> alleen suggesties.
// - Willekeurige getallen (WLL, datum, telefoon) worden nooit een artikel,
//   omdat ze niet exact bij een SP-nummer uit de voorraad horen.
// Cijfers worden nooit ingekort: "2553" is iets anders dan "02553".

// Veelvoorkomende leesfouten in cijferreeksen rechtzetten
function fixDigitLookalikes(s) {
  return s.replace(/[OoQD]/g, '0').replace(/[Il|!]/g, '1').replace(/B/g, '8').replace(/Z/g, '2').replace(/G/g, '6');
}

// Alle cijferreeksen (3-8 cijfers) uit de tekst, met of zonder SP ervoor.
export function scanTokens(text) {
  if (!text) return [];
  const up = String(text).toUpperCase().replace(/[\r\n\t]+/g, ' ');
  const out = new Map();
  const add = (digits, prefixed) => {
    if (!/^\d{3,8}$/.test(digits)) return;
    const prev = out.get(digits);
    out.set(digits, { digits, prefixed: prefixed || prev?.prefixed || false });
  };
  // 1) Met SP-voorvoegsel: "S.P.02553", "SP 0255 3", "5P98395", "$P.."
  const reSp = /[S5$]\s*[.,·:]?\s*P\s*[.,·:\-]?\s*((?:[0-9OoQDIl|!BZG]\s?){3,8})/g;
  let m;
  while ((m = reSp.exec(up))) add(fixDigitLookalikes(m[1].replace(/\s/g, '')).replace(/\D.*$/, ''), true);
  // 2) Losse cijferreeksen (bijv. alleen "02553" gescand)
  const reNum = /(?<![0-9])(\d{3,8})(?![0-9])/g;
  while ((m = reNum.exec(up))) add(m[1], false);
  return [...out.values()];
}

function editDistance1(a, b) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++d > 1) return false; return d === 1; }
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  for (let i = 0; i < l.length; i++) if (l.slice(0, i) + l.slice(i + 1) === s) return true;
  return false;
}

/**
 * @param text   gescande of ingeplakte tekst
 * @param items  voorraad (objecten met sp_norm)
 * @returns { status: 'match'|'multiple'|'near'|'none', item?, suggestions: item[], tokens }
 */
export function matchScanText(text, items) {
  const tokens = scanTokens(text);
  const byDigits = new Map(), byCode = new Map();
  for (const it of items) {
    if (isSpNorm(it.sp_norm)) { const d = spDigits(it.sp_norm); if (d) byDigits.set(d, it); }
    else if (it.sp_norm) byCode.set(it.sp_norm, it);
  }
  const exact = [];
  for (const t of tokens) { const it = byDigits.get(t.digits); if (it && !exact.includes(it)) exact.push(it); }
  // Andere codes: 1 t/m 6 opeenvolgende woorden aan elkaar, moet exact een code uit de voorraad zijn
  if (byCode.size) {
    const words = String(text || '').toUpperCase().split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      let acc = '';
      for (let j = i; j < Math.min(words.length, i + 6); j++) {
        acc += normalizeCode(words[j]);
        const raw = words.slice(i, j + 1).join(' ');
        const ok = acc.length >= 3 && (/[A-Z]/.test(acc) || /-/.test(raw));
        const it = ok ? byCode.get(acc) : null;
        if (it && !exact.includes(it)) exact.push(it);
      }
    }
  }
  if (exact.length === 1) return { status: 'match', item: exact[0], suggestions: [], tokens };
  if (exact.length > 1) return { status: 'multiple', suggestions: exact, tokens };
  // Bijna-treffers alleen voor reeksen van 4+ cijfers, om ruis te beperken
  const near = [];
  for (const t of tokens) {
    if (t.digits.length < 4) continue;
    for (const [d, it] of byDigits) if (editDistance1(t.digits, d) && !near.includes(it)) near.push(it);
  }
  if (near.length) return { status: 'near', suggestions: near.slice(0, 5), tokens };
  return { status: 'none', suggestions: [], tokens };
}

// Gebruikersnaam zoals in de Excel-accountlijst en tools/maak_accounts.py:
// kleine letters, zonder accenten, alleen a-z 0-9 . - _
export function cleanUsername(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9._-]/g, '');
}
