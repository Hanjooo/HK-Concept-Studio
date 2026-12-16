// Minimale .xlsx-lezer zonder externe libraries.
// Leest het eerste werkblad als array van rijen (array van celwaarden).
// Werkt in moderne browsers en Node 18+ (DecompressionStream).
//
// Celwaarden: tekst blijft tekst (dus "S.P.02553" en voorloopnullen blijven
// intact), getallen worden { n: <getal>, raw: "<tekst>" } zodat de importer
// zelf kan bepalen of het een datum (Excel-serienummer) of een getal is.

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

async function inflateRaw(data) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([data]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZip(buf) {
  const b = new Uint8Array(buf);
  // End of central directory zoeken
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (u32(b, i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Geen geldig Excel-bestand (.xlsx).');
  const count = u16(b, eocd + 10);
  let p = u32(b, eocd + 16);
  const files = {};
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (u32(b, p) !== 0x02014b50) throw new Error('Beschadigd Excel-bestand.');
    const method = u16(b, p + 10);
    const csize = u32(b, p + 20);
    const nlen = u16(b, p + 28), elen = u16(b, p + 30), clen = u16(b, p + 32);
    const lho = u32(b, p + 42);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, lho };
    p += 46 + nlen + elen + clen;
  }
  return {
    has: (n) => n in files,
    async text(name) {
      const f = files[name];
      if (!f) return null;
      const lnl = u16(b, f.lho + 26), lel = u16(b, f.lho + 28);
      const start = f.lho + 30 + lnl + lel;
      const raw = b.subarray(start, start + f.csize);
      const out = f.method === 0 ? raw : f.method === 8 ? await inflateRaw(raw) : null;
      if (!out) throw new Error('Niet-ondersteunde compressie in Excel-bestand.');
      return dec.decode(out);
    },
  };
}

function decodeXml(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function textOf(xmlFragment) {
  // Alle <t>...</t> stukken samenvoegen (rich text runs), fonetische <rPh> overslaan
  const noPh = xmlFragment.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let out = '';
  const re = /<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g;
  let m;
  while ((m = re.exec(noPh))) out += m[1] ? decodeXml(m[1]) : '';
  return out;
}

function colIndex(ref) {
  const letters = ref.replace(/\d+/g, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export async function readXlsxFirstSheet(arrayBuffer) {
  const zip = await readZip(arrayBuffer);
  // Eerste werkblad bepalen via workbook.xml + relaties
  let sheetPath = 'xl/worksheets/sheet1.xml';
  let sheetName = 'Blad1';
  const wb = await zip.text('xl/workbook.xml');
  const rels = await zip.text('xl/_rels/workbook.xml.rels');
  if (wb && rels) {
    const sm = wb.match(/<sheet\b[^>]*>/);
    if (sm) {
      const rid = (sm[0].match(/r:id="([^"]+)"/) || [])[1];
      sheetName = decodeXml((sm[0].match(/name="([^"]*)"/) || [])[1] || sheetName);
      const relRe = /<Relationship\b[^>]*>/g;
      let r;
      while ((r = relRe.exec(rels))) {
        if (r[0].includes(`Id="${rid}"`)) {
          let target = (r[0].match(/Target="([^"]+)"/) || [])[1];
          if (target) sheetPath = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
        }
      }
    }
  }
  const shared = [];
  const ss = await zip.text('xl/sharedStrings.xml');
  if (ss) {
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g;
    let m;
    while ((m = siRe.exec(ss))) shared.push(m[1] ? textOf(m[1]) : '');
  }
  const sheet = await zip.text(sheetPath);
  if (!sheet) throw new Error('Werkblad niet gevonden in Excel-bestand.');

  const rows = [];
  const rowRe = /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;
  let rm;
  while ((rm = rowRe.exec(sheet))) {
    const rnum = parseInt((rm[0].match(/\br="(\d+)"/) || [])[1] || rows.length + 1, 10);
    const row = [];
    const body = rm[1] || '';
    const cRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm, autoCol = 0;
    while ((cm = cRe.exec(body))) {
      const attrs = cm[1];
      const ref = (attrs.match(/\br="([A-Z]+\d+)"/) || [])[1];
      const ci = ref ? colIndex(ref) : autoCol;
      autoCol = ci + 1;
      const type = (attrs.match(/\bt="([^"]+)"/) || [])[1] || 'n';
      const inner = cm[2] || '';
      const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      let val = null;
      if (type === 's') val = v != null ? shared[parseInt(v, 10)] ?? '' : null;
      else if (type === 'inlineStr') val = textOf(inner);
      else if (type === 'str') val = v != null ? decodeXml(v) : null;
      else if (type === 'b') val = v === '1';
      else if (type === 'e') val = null;
      else if (v != null && v !== '') val = { n: Number(v), raw: v };
      row[ci] = val;
    }
    rows[rnum - 1] = row;
  }
  for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
  return { sheetName, rows };
}
