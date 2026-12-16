// Kleine hulpfuncties.

// UUID — werkt ook als de pagina via http op het lokale netwerk wordt geopend
// (crypto.randomUUID is dan niet beschikbaar, getRandomValues wel).
export function uid() {
  if (globalThis.crypto?.randomUUID && globalThis.isSecureContext) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}-${m}-${y}`;
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function fmtKg(n) {
  if (n == null || n === '') return '—';
  return Number(n).toLocaleString('nl-NL') + '\u00a0kg';
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond';
}

export const STATUS_LABEL = { beschikbaar: 'Beschikbaar', uitgegeven: 'Uitgegeven', quarantaine: 'Quarantaine' };
export const TYPE_LABEL = { uitgifte: 'Uitgifte', retour: 'Retour', schademelding: 'Schademelding', statuswijziging: 'Statuscorrectie', import: 'Import' };
export const CONDITION_LABEL = { in_orde: 'In orde', beschadigd: 'Beschadigd', twijfel: 'Twijfel' };

// Foto verkleinen naar max 1600px JPEG (scheelt opslag en uploadtijd)
export async function compressImage(file, maxSize = 1600, quality = 0.82) {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', quality));
  if (!blob) throw new Error('Foto kon niet worden verwerkt.');
  return blob;
}

export function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Foto kon niet worden geopend. Probeer opnieuw.')); };
    img.src = url;
  });
}
