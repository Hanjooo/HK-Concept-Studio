// PaddleOCR (PP-OCR) in de browser via onnxruntime-web.
// Twee modellen: tekstdetectie (waar staat tekst) en tekstherkenning (wat staat er).
// Alles draait op het toestel; foto's gaan nergens heen. De modellen (~10 MB)
// worden bij de eerste scan gedownload en daarna door de browser bewaard.
//
// Resultaat is alleen ruwe tekst. Welke tekst een SP-nummer is, bepaalt
// matchScanText() in sp.js aan de hand van de voorraad.

const ORT_VERSION = '1.20.1';
const ORT_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
const HF = 'https://huggingface.co/';
export const MODELS = {
  det: HF + 'monkt/paddleocr-onnx/resolve/main/detection/v3/det.onnx',
  rec: HF + 'monkt/paddleocr-onnx/resolve/main/languages/english/rec.onnx',
  dict: HF + 'monkt/paddleocr-onnx/resolve/main/languages/english/dict.txt',
};
const CACHE = 'heros-ocr-modellen-v1';

let enginePromise = null;

function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.ort) return res();
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Scanmodule kon niet worden geladen (geen internet?).'));
    document.head.appendChild(s);
  });
}

async function fetchCached(url, onStatus, label) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch { /* geen Cache API (http op telefoon) */ }
  if (cache) { const hit = await cache.match(url); if (hit) return hit; }
  onStatus?.(`${label} downloaden (eenmalig)…`);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download mislukt (${r.status}).`);
  if (cache) { try { await cache.put(url, r.clone()); } catch { /* vol of niet toegestaan */ } }
  return r;
}

export function loadEngine(onStatus) {
  if (!enginePromise) {
    enginePromise = (async () => {
      onStatus?.('Scanner laden…');
      await loadScript(ORT_BASE + 'ort.min.js');
      const ort = window.ort;
      ort.env.wasm.wasmPaths = ORT_BASE;
      ort.env.wasm.numThreads = (self.crossOriginIsolated && navigator.hardwareConcurrency > 1) ? 2 : 1;
      const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      const detBuf = await (await fetchCached(MODELS.det, onStatus, 'Scanmodel 1/2')).arrayBuffer();
      const recBuf = await (await fetchCached(MODELS.rec, onStatus, 'Scanmodel 2/2')).arrayBuffer();
      const dictTxt = await (await fetchCached(MODELS.dict, onStatus, 'Tekenset')).text();
      onStatus?.('Scanner starten…');
      const det = await ort.InferenceSession.create(detBuf, opts);
      const rec = await ort.InferenceSession.create(recBuf, opts);
      const dict = dictTxt.split(/\r?\n/);
      if (dict[dict.length - 1] === '') dict.pop();
      dict.push(' ');
      return { ort, det, rec, dict };
    })().catch((e) => { enginePromise = null; throw e; });
  }
  return enginePromise;
}

// ---------- hulpfuncties beeld ----------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}
export function rotateCanvas(src, deg) {
  if (!deg) return src;
  const r = ((deg % 360) + 360) % 360;
  const c = r === 90 || r === 270 ? makeCanvas(src.height, src.width) : makeCanvas(src.width, src.height);
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((r * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
export function toCanvas(img, maxSide = 1600) {
  const w = img.naturalWidth || img.videoWidth || img.width, h = img.naturalHeight || img.videoHeight || img.height;
  const s = Math.min(1, maxSide / Math.max(w, h));
  const c = makeCanvas(w * s, h * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}

// ---------- detectie ----------
async function detect(E, canvas, maxSide = 960) {
  const s = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
  const W = Math.max(32, Math.round((canvas.width * s) / 32) * 32);
  const H = Math.max(32, Math.round((canvas.height * s) / 32) * 32);
  const c = makeCanvas(W, H);
  c.getContext('2d').drawImage(canvas, 0, 0, W, H);
  const px = c.getContext('2d').getImageData(0, 0, W, H).data;
  const data = new Float32Array(3 * W * H);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  // PaddleOCR is getraind op BGR
  for (let i = 0, n = W * H; i < n; i++) {
    const b = px[i * 4 + 2] / 255, g = px[i * 4 + 1] / 255, r = px[i * 4] / 255;
    data[i] = (b - mean[0]) / std[0];
    data[n + i] = (g - mean[1]) / std[1];
    data[2 * n + i] = (r - mean[2]) / std[2];
  }
  const inName = E.det.inputNames[0];
  const out = await E.det.run({ [inName]: new E.ort.Tensor('float32', data, [1, 3, H, W]) });
  const prob = out[E.det.outputNames[0]].data;
  return boxesFromProb(prob, W, H, canvas.width / W, canvas.height / H);
}

// Verbonden gebieden in de kansenkaart -> gedraaide rechthoeken
function boxesFromProb(prob, W, H, sx, sy, thresh = 0.3, boxThresh = 0.5) {
  const seen = new Uint8Array(W * H);
  const boxes = [];
  const stack = new Int32Array(W * H);
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || prob[start] < thresh) continue;
    let sp = 0, n = 0, sum = 0, mx = 0, my = 0;
    const pts = [];
    stack[sp++] = start; seen[start] = 1;
    while (sp) {
      const p = stack[--sp];
      const x = p % W, y = (p - x) / W;
      pts.push(x, y); n++; sum += prob[p]; mx += x; my += y;
      const nb = [p - 1, p + 1, p - W, p + W];
      for (let k = 0; k < 4; k++) {
        const q = nb[k];
        if (q < 0 || q >= W * H || seen[q]) continue;
        if ((k === 0 && x === 0) || (k === 1 && x === W - 1)) continue;
        if (prob[q] >= thresh) { seen[q] = 1; stack[sp++] = q; }
      }
    }
    if (n < 12 || sum / n < boxThresh) continue;
    mx /= n; my /= n;
    // hoofdas via covariantie (PCA)
    let cxx = 0, cyy = 0, cxy = 0;
    for (let i = 0; i < pts.length; i += 2) { const dx = pts[i] - mx, dy = pts[i + 1] - my; cxx += dx * dx; cyy += dy * dy; cxy += dx * dy; }
    const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
    const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      const dx = pts[i] - mx, dy = pts[i + 1] - my;
      const a = dx * ux + dy * uy, b = dx * vx + dy * vy;
      if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
    }
    let len = a1 - a0 + 1, thick = b1 - b0 + 1;
    // "unclip": DB-kaart is smaller dan de echte tekst
    const off = (len * thick * 1.6) / (2 * (len + thick));
    len += 2 * off; thick += 2 * off;
    const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
    const cx = mx + ca * ux + cb * vx, cy = my + ca * uy + cb * vy;
    if (Math.min(len, thick) < 4) continue;
    boxes.push({ cx: cx * sx, cy: cy * sy, len: len * Math.hypot(ux * sx, uy * sy), thick: thick * Math.hypot(vx * sx, vy * sy), ang: Math.atan2(uy * sy, ux * sx), score: sum / n });
  }
  return boxes;
}

// Gedraaide rechthoek uitsnijden en horizontaal leggen
function cropBox(canvas, b, pad = 1.08) {
  const L = b.len * pad, T = b.thick * pad;
  const c = makeCanvas(L, T);
  const ctx = c.getContext('2d');
  ctx.translate(L / 2, T / 2);
  ctx.rotate(-b.ang);
  ctx.drawImage(canvas, -b.cx, -b.cy);
  return c;
}

// ---------- herkenning ----------
async function recognize(E, crop) {
  const Hh = 48;
  const W = Math.min(960, Math.max(16, Math.ceil((crop.width * Hh) / crop.height / 4) * 4));
  const c = makeCanvas(W, Hh);
  c.getContext('2d').drawImage(crop, 0, 0, W, Hh);
  const px = c.getContext('2d').getImageData(0, 0, W, Hh).data;
  const n = W * Hh;
  const data = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    data[i] = (px[i * 4 + 2] / 255 - 0.5) / 0.5;
    data[n + i] = (px[i * 4 + 1] / 255 - 0.5) / 0.5;
    data[2 * n + i] = (px[i * 4] / 255 - 0.5) / 0.5;
  }
  const out = await E.rec.run({ [E.rec.inputNames[0]]: new E.ort.Tensor('float32', data, [1, 3, Hh, W]) });
  const t = out[E.rec.outputNames[0]];
  const [, T, C] = t.dims;
  let text = '', conf = 0, cnt = 0, prev = -1;
  for (let i = 0; i < T; i++) {
    let best = 0, bp = -1;
    for (let k = 0; k < C; k++) { const v = t.data[i * C + k]; if (v > bp) { bp = v; best = k; } }
    if (best !== 0 && best !== prev) { text += E.dict[best - 1] ?? ''; conf += bp; cnt++; }
    prev = best;
  }
  return { text: text.trim(), conf: cnt ? conf / cnt : 0 };
}

function enhance(src) {
  // grijs + contrast uitrekken: helpt bij gegraveerd/glimmend metaal
  const c = makeCanvas(src.width, src.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0; p[i] = g; hist[g]++; }
  const total = p.length / 4; let lo = 0, hi = 255, acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > total * 0.02) { lo = i; break; } }
  acc = 0;
  for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > total * 0.02) { hi = i; break; } }
  const rng = Math.max(1, hi - lo);
  for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, ((p[i] - lo) / rng) * 255)); p[i] = p[i + 1] = p[i + 2] = v; }
  ctx.putImageData(d, 0, 0);
  return c;
}

/**
 * Leest alle tekst in een beeld.
 * @param src canvas/img/video-frame
 * @param opts.rotations  extra draaiingen van het hele beeld (bijv. [0, 90, 270])
 * @param opts.stop       functie(texts) -> true om vroeg te stoppen (bijv. als er een voorraadmatch is)
 * @returns { lines: [{text, conf, crop}], ms }
 */
// Even teruggeven aan de browser: zo blijft het scherm bij (spinner, Stoppen-knop)
// en kan een tik op Stoppen tussendoor worden verwerkt.
const yieldToUi = () => new Promise((r) => setTimeout(r, 0));
async function checkCancel(cancelled) {
  await yieldToUi();
  if (cancelled && cancelled()) { const e = new Error('Gestopt'); e.cancelled = true; throw e; }
}
export async function readText(src, { rotations = [0], onStatus, stop, cancelled, maxSide = 960, enhanceToo = true, enhanceOnly = false } = {}) {
  const E = await loadEngine(onStatus);
  const t0 = performance.now();
  const base = src instanceof HTMLCanvasElement ? src : toCanvas(src);
  const lines = [];
  const variants = [];
  if (!enhanceOnly) for (const r of rotations) variants.push({ r, enh: false });
  if (enhanceToo || enhanceOnly) for (const r of rotations) variants.push({ r, enh: true });
  for (const v of variants) {
    await checkCancel(cancelled);
    onStatus?.('Nummer zoeken…');
    await yieldToUi();
    let img = rotateCanvas(base, v.r);
    if (v.enh) img = enhance(img);
    const boxes = (await detect(E, img, maxSide)).sort((a, b) => b.score - a.score).slice(0, 24);
    for (const b of boxes) {
      await checkCancel(cancelled);
      let crop = cropBox(img, b);
      // Elke uitsnede in beide leesrichtingen proberen (tekst kan op z'n kop staan)
      const tries = [crop, rotateCanvas(crop, 180)];
      if (crop.height > crop.width * 1.3) tries.push(rotateCanvas(crop, 90), rotateCanvas(crop, 270));
      let best = null;
      for (const t of tries) {
        await checkCancel(cancelled);
        const r = await recognize(E, t);
        if (!best || r.conf > best.conf) best = { ...r, crop: t };
      }
      if (best.text) lines.push(best);
    }
    if (stop && stop(lines)) break;
  }
  return { lines, ms: Math.round(performance.now() - t0) };
}
