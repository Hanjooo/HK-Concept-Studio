// Vaste soortnamen: "<soort> <werklast> t", bijv. "MBH-sluiting 9,5 t".
// De werklast komt uit de kolom Werklast (kg); de soort uit de omschrijving.
// De originele omschrijving blijft altijd bewaard.

const RULES = [
  [/\bm\.?\s*b\.?\s*h\.?\b/i, 'MBH-sluiting'],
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
