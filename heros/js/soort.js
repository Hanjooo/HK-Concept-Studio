// Vaste soortnamen: "<soort> <werklast> t", bijv. "MBH-sluiting 9,5 t".
// De werklast komt uit de kolom Werklast (kg); de soort uit de omschrijving.
// De originele omschrijving blijft altijd bewaard.

const RULES = [
  [/\bm\.?\s*b\.?\s*h\.?\b/i, 'MBH-sluiting'],
  [/\bh\.?\s*m\.?\s*b\.?\b/i, 'MBH-sluiting'],
  [/\bb\.?\s*b\.?\s*h\.?\b/i, 'BBH-sluiting'],
  [/ketting\s*vier\s*sprong|4[\s-]*sprong/i, 'Kettingviersprong'],
  [/ketting\s*drie\s*sprong|3[\s-]*sprong/i, 'Kettingdriesprong'],
  [/ketting\s*twee\s*sprong|2[\s-]*sprong/i, 'Kettingtweesprong'],
  [/ketting\s*een\s*sprong|1[\s-]*sprong/i, 'Kettingeensprong'],
  [/rondstrop/i, 'Rondstrop'],
  [/hijsband/i, 'Hijsband'],
  [/staalkabel|staaldraad/i, 'Staalkabel'],
  [/evenaar|traverse/i, 'Evenaar'],
  [/harp\s*sluiting|harpsluiting/i, 'Harpsluiting'],
  [/d[\s-]*sluiting/i, 'D-sluiting'],
  [/sluiting/i, 'Sluiting'],
];

export function formatTon(kg) {
  if (kg == null || kg === '' || !isFinite(Number(kg))) return '';
  const t = Math.round(Number(kg)) / 1000;
  return t.toLocaleString('nl-NL', { maximumFractionDigits: 3 }) + ' t';
}

// Werklast uit de tekst halen als de kolom leeg is ("werklast 9,5 ton", "13,5t", "4250 kg")
export function wllFromText(desc) {
  const s = String(desc || '');
  let m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:ton|t)\b/i);
  if (m) return Number(m[1].replace(',', '.')) * 1000;
  m = s.match(/(\d[\d.]*)\s*kg\b/i);
  if (m) return Number(m[1].replace(/\./g, ''));
  return null;
}

export function soortFromDescription(desc, wllKg) {
  const d = String(desc || '').trim();
  if (!d) return '';
  const rule = RULES.find(([re]) => re.test(d));
  let base = rule ? rule[1] : d.replace(/,?\s*werklast.*$/i, '').replace(/\s*\d+(?:[.,]\d+)?\s*(?:ton|t|kg)\b.*$/i, '').trim();
  if (!rule) base = base.charAt(0).toUpperCase() + base.slice(1);
  const kg = wllKg ?? wllFromText(d);
  const ton = formatTon(kg);
  return ton ? `${base} ${ton}` : base;
}

// ---------- Paklijst: naam / WLL (ton) / werklengte (m) ----------
export const NAMEN = [...new Set(RULES.map((r) => r[1]))];
const num = (x) => Number(String(x).replace(/\s/g, '').replace(',', '.'));

// Naam netjes maken; staat er een werklast of lengte in de tekst ("hmb sluiting 35t", "hijsband 3t - 6m"), dan halen we die eruit
export function normalizeNaam(text) {
  let s = String(text || '').trim();
  const out = { naam: '', wll_t: null, wl_m: null };
  if (!s) return out;
  let m = s.match(/(\d+(?:[.,]\d+)?)\s*m(?:eter)?\b/i);
  if (m) { out.wl_m = num(m[1]); s = s.replace(m[0], ' '); }
  m = s.match(/(\d[\d.]*(?:,\d+)?)\s*kg\b/i);
  if (m) { out.wll_t = Number(m[1].replace(/\./g, '').replace(',', '.')) / 1000; s = s.replace(m[0], ' '); }
  else {
    m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:ton|t)\b/i);
    if (m) { out.wll_t = num(m[1]); s = s.replace(m[0], ' '); }
  }
  s = s.replace(/[\s\-–,·x×]+$/g, '').replace(/^[\s\-–,·]+/, '').replace(/\s{2,}/g, ' ').trim();
  const rule = RULES.find(([re]) => re.test(s));
  out.naam = rule ? rule[1] : s.charAt(0).toUpperCase() + s.slice(1);
  return out;
}

// WLL-vakje lezen. Altijd ton; "3500 kg" wordt omgerekend; een groot getal zonder eenheid levert een voorstel op.
export function parseWll(text) {
  const s = String(text ?? '').trim().toLowerCase();
  if (!s) return { t: null };
  let m = s.match(/^(\d[\d.]*(?:,\d+)?)\s*(?:kg|kilo)$/);
  if (m) { const kg = Number(m[1].replace(/\./g, '').replace(',', '.')); return isFinite(kg) ? { t: kg / 1000, fromKg: kg } : { t: null, bad: true }; }
  m = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:t|ton)?$/);
  if (!m) return { t: null, bad: true };
  const t = num(m[1]);
  return t >= 1000 && !/t|ton/.test(s) ? { t, suggestKg: t } : { t };
}
export function parseMeters(text) {
  const s = String(text ?? '').trim().toLowerCase().replace(/\s*(m|meter)$/, '');
  if (!s) return null;
  const v = num(s);
  return isFinite(v) && v > 0 ? v : NaN;
}
export const fmtT = (t) => (t == null || t === '' ? '' : formatTon(Number(t) * 1000));
export const fmtM = (m) => (m == null || m === '' ? '' : Number(m).toLocaleString('nl-NL', { maximumFractionDigits: 2 }) + ' m');

// "MBH-sluiting 35 t" — zelfde formaat als de voorraad
export function lineSoort(naam, wll_t) { return [naam, fmtT(wll_t)].filter(Boolean).join(' '); }

export function parseSoort(soort) {
  const m = String(soort || '').match(/^(.*?)\s+(\d+(?:,\d+)?)\s*t$/);
  return m ? { naam: m[1], t: num(m[2]) } : { naam: String(soort || ''), t: null };
}
// Naam, WLL en werklengte van een paklijstregel (oude regels hebben alleen "soort")
export function lineParts(l) {
  if (l.naam || l.wll_t != null) return { naam: l.naam || '', wll_t: l.wll_t ?? null, wl_m: l.wl_m ?? null };
  const p = parseSoort(l.soort);
  return { naam: p.naam, wll_t: p.t, wl_m: l.wl_m ?? null };
}
const lengthOf = (item) => { const m = String(item.description || '').match(/(\d+(?:[.,]\d+)?)\s*m(?:eter)?\b/i); return m ? num(m[1]) : null; };

// Past dit artikel bij de regel? "Sluiting" accepteert elke soort sluiting; WLL moet gelijk zijn; lengte alleen als die bekend is.
export function itemMatchesLine(item, line) {
  const lp = lineParts(line);
  if (!lp.naam) return false;
  const ip = parseSoort(item.soort);
  const a = ip.naam.toLowerCase(), b = lp.naam.toLowerCase();
  const nameOk = a === b || (b === 'sluiting' && /sluiting$/.test(a));
  if (!nameOk) return false;
  if (lp.wll_t != null && (ip.t == null || Math.abs(ip.t - lp.wll_t) > 1e-6)) return false;
  if (lp.wl_m != null) { const len = lengthOf(item); if (len != null && Math.abs(len - lp.wl_m) > 1e-6) return false; }
  return true;
}

// ---------- Categorieën voor de voorraad (op naam + omschrijving; eerste treffer telt) ----------
export const CATEGORIES = [
  ['sluiting', 'Sluitingen', /sluiting|shackle/i],
  ['band', 'Hijsbanden', /hijsband|polyweb|\bband\b/i],
  ['strop', 'Rondstroppen', /strop/i],
  ['ketting', 'Kettingen', /ketting|sprong/i],
  ['kabel', 'Staalkabels', /staalkabel|staaldraad|kabel|grommer|grommet|wire rope/i],
  ['haak', 'Haken, ogen en schalmen', /haak|schalm|hijsoog|oogbout|oogmoer|\boog\b|wartel|wirbel|hijslus|hijspunt|hijsplaat|klauw/i],
  ['klem', 'Klemmen', /klem/i],
  ['evenaar', 'Evenaars en balken', /evenaar|traverse|balk|juk|spreader/i],
  ['valbev', 'Valbeveiliging', /gordel|harnas|valbeveilig|valstopper|vanglijn|lijn/i],
];
export function categoryOf(item) {
  const t = `${item.soort || ''} ${item.description || ''}`;
  return (CATEGORIES.find(([, , re]) => re.test(t)) || ['overig'])[0];
}
export const categoryName = (k) => (CATEGORIES.find((c) => c[0] === k) || [k, 'Overig'])[1];
