// Zet rijen uit het Excel-proefbestand om naar artikelen.
// Kolommen in Certificaten_hijsmiddelen_proefdata.xlsx:
//   Certificaat      -> sp_original (tekst, ongewijzigd) + sp_norm (zoekkopie)
//   Status           -> GENEGEERD (rood/groen-kleur uit overzicht, geen keuringsbesluit)
//   Geïnspecteerd    -> inspected_on (datum laatste keuring, ISO jjjj-mm-dd)
//   Debiteur         -> debtor
//   Klant referentie -> customer_ref
//   Omschrijving     -> description
//   Werklast (kg)    -> wll_kg
//   overige kolommen -> extra { kolomnaam: waarde } (geen informatieverlies)
import { normalizeImportCode } from './sp.js?v=1.0.3';
import { soortFromDescription } from './soort.js?v=1.0.3';

const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const KNOWN = {
  certificaat: 'sp', 'sp-nummer': 'sp', 'sp nummer': 'sp', sp: 'sp',
  status: '__ignore',
  geinspecteerd: 'inspected_on',
  debiteur: 'debtor',
  'klant referentie': 'customer_ref', klantreferentie: 'customer_ref',
  omschrijving: 'description',
  'werklast (kg)': 'wll_kg', werklast: 'wll_kg', wll: 'wll_kg', 'wll (kg)': 'wll_kg',
};

export function excelSerialToIso(n) {
  if (typeof n !== 'number' || !isFinite(n) || n < 1) return null;
  const ms = Math.round((n - 25569) * 86400000); // 25569 = 1970-01-01
  const d = new Date(ms);
  return d.toISOString().slice(0, 10);
}

function parseDate(v) {
  if (v == null || v === '') return { value: null };
  if (typeof v === 'object' && 'n' in v) {
    const iso = excelSerialToIso(v.n);
    return iso ? { value: iso } : { error: `ongeldige datum (${v.raw})` };
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { value: `${m[1]}-${m[2]}-${m[3]}` };
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return { value: `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` };
  return { error: `onbekend datumformaat "${s}"` };
}

function cellText(v) {
  if (v == null) return null;
  if (typeof v === 'object' && 'n' in v) return v.raw;
  const s = String(v).trim();
  return s === '' ? null : s;
}

function parseNumber(v) {
  if (v == null || v === '') return { value: null };
  if (typeof v === 'object' && 'n' in v) return { value: v.n };
  const s = String(v).trim().replace(/\s*kg\.?$/i, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return isFinite(n) ? { value: n } : { error: `geen getal "${v}"` };
}

/**
 * @param rows  array van rijen; eerste niet-lege rij = kolomkoppen
 * @param existingNorms Set van sp_norm die al in de voorraad staan
 * @returns { items, errors: [{row, sp, message}], skipped: [{row, sp, message}], warnings, mapping }
 */
export function mapRows(rows, existingNorms = new Set()) {
  const headerIdx = rows.findIndex((r) => r && r.some((c) => cellText(c)));
  if (headerIdx < 0) return { items: [], errors: [{ row: 0, sp: '', message: 'Bestand is leeg.' }], skipped: [], warnings: [], mapping: [] };
  const header = rows[headerIdx].map((h) => cellText(h));
  const mapping = header.map((h) => {
    if (!h) return { header: h, field: null };
    const key = strip(h);
    return { header: h, field: KNOWN[key] || 'extra' };
  });
  if (!mapping.some((m) => m.field === 'sp')) {
    return { items: [], errors: [{ row: headerIdx + 1, sp: '', message: 'Kolom "Certificaat" (SP-nummer) niet gevonden.' }], skipped: [], warnings: [], mapping };
  }

  const items = [], errors = [], skipped = [], warnings = [];
  const seen = new Map();
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i] || [];
    if (!r.some((c) => cellText(c))) continue; // lege rij
    const rowNo = i + 1;
    const item = { sp_original: null, description: null, wll_kg: null, inspected_on: null, debtor: null, customer_ref: null, extra: {} };
    let rowError = null;
    mapping.forEach((m, ci) => {
      const v = r[ci];
      if (!m.field || m.field === '__ignore') return;
      if (m.field === 'sp') {
        if (v && typeof v === 'object' && 'n' in v) warnings.push({ row: rowNo, message: `SP-nummer ${v.raw} staat als getal in Excel; eventuele voorloopnullen kunnen al door Excel zijn verwijderd.` });
        item.sp_original = cellText(v);
      } else if (m.field === 'inspected_on') {
        const d = parseDate(v);
        if (d.error) rowError = `Geïnspecteerd: ${d.error}`; else item.inspected_on = d.value;
      } else if (m.field === 'wll_kg') {
        const n = parseNumber(v);
        if (n.error) rowError = `Werklast: ${n.error}`; else item.wll_kg = n.value;
      } else if (m.field === 'extra') {
        const t = cellText(v);
        if (t != null) item.extra[m.header] = t;
      } else {
        item[m.field] = cellText(v);
      }
    });
    if (!item.sp_original) { errors.push({ row: rowNo, sp: '', message: 'SP-nummer (Certificaat) ontbreekt.' }); continue; }
    item.sp_norm = normalizeImportCode(item.sp_original);
    item.soort = soortFromDescription(item.description, item.wll_kg);
    if (rowError) { errors.push({ row: rowNo, sp: item.sp_original, message: rowError }); continue; }
    if (seen.has(item.sp_norm)) { errors.push({ row: rowNo, sp: item.sp_original, message: `Dubbele code in bestand (ook op rij ${seen.get(item.sp_norm)}).` }); continue; }
    seen.set(item.sp_norm, rowNo);
    if (existingNorms.has(item.sp_norm)) { skipped.push({ row: rowNo, sp: item.sp_original, message: 'Bestaat al in de voorraad; niet overschreven.' }); continue; }
    items.push(item);
  }
  return { items, errors, skipped, warnings, mapping };
}
