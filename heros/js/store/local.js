// LOKALE DEMO-OPSLAG (IndexedDB in de browser van dit ene toestel).
// Let op: deze gegevens worden NIET gedeeld met andere telefoons.
// Voor gedeeld gebruik: zie supabase.js en README.md.
import { normalizeSp } from '../sp.js?v=1.0.3';
import { uid } from '../util.js?v=1.0.3';

const DB_NAME = 'heros-materiaal-demo';
const DB_VERSION = 4;
const SESSION_KEY = 'heros.demo.session';

const DEMO_USERS = [
  { id: 'demo-admin', name: 'Kantoor (demo-admin)', role: 'admin', active: true },
  { id: 'demo-mw-1', name: 'Demo Medewerker 1', role: 'medewerker', active: true },
  { id: 'demo-mw-2', name: 'Demo Medewerker 2', role: 'medewerker', active: true },
];

function req(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function txDone(tx) {
  return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Opslaan afgebroken')); });
}

export class AppError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export class LocalStore {
  constructor({ location }) {
    this.mode = 'local';
    this.location = location;
    this.user = null;
  }

  async init() {
    this.db = await new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id' });
          const items = db.createObjectStore('items', { keyPath: 'id' });
          items.createIndex('sp_norm', 'sp_norm', { unique: true });
          const tx = db.createObjectStore('transactions', { keyPath: 'id' });
          tx.createIndex('item_id', 'item_id');
          tx.createIndex('user_id', 'user_id');
        }
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('loose')) db.createObjectStore('loose', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('templates')) db.createObjectStore('templates', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('handovers')) db.createObjectStore('handovers', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error || new Error('Lokale opslag niet beschikbaar (privévenster?).'));
    });
    if ((await this._all('users')).length === 0) {
      const tx = this.db.transaction('users', 'readwrite');
      DEMO_USERS.forEach((u) => tx.objectStore('users').put({ ...u, created_at: new Date().toISOString() }));
      await txDone(tx);
    }
    const sid = localStorage.getItem(SESSION_KEY);
    if (sid) {
      const u = await this._get('users', sid);
      if (u && u.active && !u.deleted) this.user = u; else localStorage.removeItem(SESSION_KEY);
    }
  }

  _all(store) { return req(this.db.transaction(store).objectStore(store).getAll()); }
  _get(store, key) { return req(this.db.transaction(store).objectStore(store).get(key)); }
  async _put(store, val) { const t = this.db.transaction(store, 'readwrite'); t.objectStore(store).put(val); await txDone(t); return val; }

  _requireUser() { if (!this.user) throw new AppError('AUTH', 'Je bent niet ingelogd.'); }
  _requireAdmin() { this._requireUser(); if (this.user.role !== 'admin') throw new AppError('FORBIDDEN', 'Alleen kantoor/admin mag dit.'); }

  // ---------- Inloggen ----------
  async loginOptions() { return (await this._all('users')).filter((u) => u.active && !u.deleted); }
  async loginDemo(userId) {
    const u = await this._get('users', userId);
    if (!u || !u.active) throw new AppError('AUTH', 'Account niet gevonden of gedeactiveerd.');
    this.user = u;
    localStorage.setItem(SESSION_KEY, u.id);
    return u;
  }
  async logout() { this.user = null; localStorage.removeItem(SESSION_KEY); }

  // ---------- Gebruikers ----------
  async listUsers() { this._requireUser(); return (await this._all('users')).filter((u) => !u.deleted).sort((a, b) => a.name.localeCompare(b.name)); }
  async userNames() { const m = {}; (await this._all('users')).forEach((u) => (m[u.id] = u.name)); return m; }
  async addUser({ name, role }) {
    this._requireAdmin();
    if (!name?.trim()) throw new AppError('VALIDATION', 'Naam is verplicht.');
    const u = { id: uid(), name: name.trim(), role: role === 'admin' ? 'admin' : 'medewerker', active: true, created_at: new Date().toISOString() };
    const tx = this.db.transaction('users', 'readwrite'); tx.objectStore('users').put(u); await txDone(tx);
    return u;
  }
  async updateUser(id, patch) {
    this._requireAdmin();
    if (id === this.user.id && (patch.active === false || patch.role === 'medewerker')) throw new AppError('VALIDATION', 'Je kunt je eigen adminaccount niet deactiveren of degraderen.');
    const tx = this.db.transaction('users', 'readwrite');
    const s = tx.objectStore('users');
    const u = await req(s.get(id));
    if (!u) throw new AppError('NOT_FOUND', 'Gebruiker niet gevonden.');
    s.put({ ...u, ...('role' in patch ? { role: patch.role } : {}), ...('active' in patch ? { active: !!patch.active } : {}) });
    await txDone(tx);
  }

  // ---------- Artikelen ----------
  async listItems({ q = '', status = '' } = {}) {
    let items = await this._all('items');
    const nq = q ? normalizeSp(q) : '';
    const tq = q.trim().toLowerCase();
    if (q) items = items.filter((i) => i.sp_norm.includes(nq.replace(/^SP(?=\d)/, '')) || i.sp_norm.includes(nq) || (i.description || '').toLowerCase().includes(tq) || (i.soort || '').toLowerCase().includes(tq));
    if (status) items = items.filter((i) => i.status === status);
    return items.sort((a, b) => a.sp_norm.localeCompare(b.sp_norm, 'nl', { numeric: true }));
  }
  async getItem(id) { return this._get('items', id); }
  async findBySp(input) {
    const norm = normalizeSp(input);
    if (!norm) return null;
    return req(this.db.transaction('items').objectStore('items').index('sp_norm').get(norm));
  }

  async _mutate(itemId, fn, { photoBlob } = {}) {
    const tx = this.db.transaction(['items', 'transactions', 'photos'], 'readwrite');
    const items = tx.objectStore('items');
    const item = await req(items.get(itemId));
    let result;
    try {
      if (!item) throw new AppError('NOT_FOUND', 'Artikel niet gevonden.');
      result = fn(item);
    } catch (e) { tx.abort(); throw e; }
    if (photoBlob) tx.objectStore('photos').put({ id: result.tx.photo_ref, blob: photoBlob, user_id: this.user.id, created_at: result.tx.created_at });
    items.put(result.item);
    tx.objectStore('transactions').put(result.tx);
    await txDone(tx);
    return result;
  }

  _newTx(item, type, extra = {}) {
    return {
      id: uid(), item_id: item.id, sp_original: item.sp_original, type,
      user_id: this.user.id, user_name: this.user.name, location: this.location,
      created_at: new Date().toISOString(), prev_status: item.status, ...extra,
    };
  }

  async issueItem(itemId, { projectId = null } = {}) {
    this._requireUser();
    if (projectId) { const p = await this._get('projects', projectId); if (!p || p.status !== 'open') throw new AppError('VALIDATION', 'Project bestaat niet of is afgerond.'); }
    return this._mutate(itemId, (item) => {
      if (item.status === 'uitgegeven') throw new AppError('NOT_AVAILABLE', 'Dit artikel is al uitgegeven en nog niet retour gemeld.');
      if (item.status === 'quarantaine') throw new AppError('QUARANTINE', 'Dit artikel staat in quarantaine en mag niet worden uitgegeven.');
      const tx = this._newTx(item, 'uitgifte', { new_status: 'uitgegeven', project_id: projectId });
      return { tx, item: { ...item, status: 'uitgegeven', holder_id: this.user.id, holder_name: this.user.name, project_id: projectId, status_since: tx.created_at, updated_at: tx.created_at } };
    });
  }

  async uploadPhoto(blob) { const id = uid(); await this._put('photos', { id, blob, user_id: this.user.id, created_at: new Date().toISOString(), shared: true }); return id; }
  async returnItem(itemId, { condition, note, photoBlob, photoPath, group = false, onProgress }) {
    this._requireUser();
    if (!photoBlob && !photoPath) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht bij retour.');
    if (!['in_orde', 'beschadigd', 'twijfel'].includes(condition)) throw new AppError('VALIDATION', 'Kies de staat van het artikel.');
    onProgress?.('Foto opslaan op dit toestel…');
    return this._mutate(itemId, (item) => {
      if (item.status !== 'uitgegeven') throw new AppError('NOT_ISSUED', `Dit artikel staat niet als uitgegeven (status: ${item.status}). Retour is niet geregistreerd.`);
      const newStatus = condition === 'in_orde' ? 'beschikbaar' : 'quarantaine';
      const tx = this._newTx(item, 'retour', { condition, note: note || null, photo_ref: photoPath || uid(), new_status: newStatus, project_id: item.project_id || null, group_photo: !!group });
      return { tx, item: { ...item, status: newStatus, holder_id: null, holder_name: null, project_id: null, status_since: tx.created_at, updated_at: tx.created_at } };
    }, { photoBlob: photoPath ? null : photoBlob });
  }
  async takeOverItem(itemId, { projectId = null } = {}) {
    this._requireUser();
    if (projectId) { const p = await this._get('projects', projectId); if (!p || p.status !== 'open') throw new AppError('VALIDATION', 'Project bestaat niet of is afgerond.'); }
    return this._mutate(itemId, (item) => {
      if (item.status !== 'uitgegeven') throw new AppError('NOT_ISSUED', `Dit artikel staat niet als uitgegeven (status: ${item.status}).`);
      if (item.holder_id === this.user.id) throw new AppError('VALIDATION', 'Dit artikel staat al op jouw naam.');
      const tx = this._newTx(item, 'uitgifte', { new_status: 'uitgegeven', project_id: projectId, note: 'Overgenomen van ' + (item.holder_name || 'onbekend') });
      return { tx, item: { ...item, holder_id: this.user.id, holder_name: this.user.name, project_id: projectId, status_since: tx.created_at, updated_at: tx.created_at } };
    });
  }
  // ---------- Doorgeven met akkoord (zelfde regels als migratie 006) ----------
  async listHandovers() {
    this._requireUser();
    const list = (await this._all('handovers')).filter((h) => h.status === 'open').sort((a, b) => a.created_at.localeCompare(b.created_at));
    return Promise.all(list.map(async (h) => ({ ...h, item: h.item_id ? await this._get('items', h.item_id) : null, loose: h.loose_id ? await this._get('loose', h.loose_id) : null })));
  }
  async offerHandover({ items = [], loose = [], to, note = '' }) {
    this._requireUser();
    const dest = await this._get('users', to);
    if (!dest || !dest.active || dest.deleted) throw new AppError('VALIDATION', 'Kies een actieve collega.');
    const admin = this.user.role === 'admin', now = new Date().toISOString(), recs = [];
    const open = (await this._all('handovers')).filter((h) => h.status === 'open');
    for (const id of items) {
      const it = await this._get('items', id);
      if (!it) throw new AppError('NOT_FOUND', 'Artikel niet gevonden.');
      if (it.status !== 'uitgegeven' || !it.holder_id) throw new AppError('NOT_ISSUED', `${it.sp_original} staat niet als uitgegeven.`);
      if (it.holder_id !== this.user.id && !admin) throw new AppError('FORBIDDEN', `${it.sp_original} staat niet op jouw naam.`);
      if (it.holder_id === dest.id) throw new AppError('VALIDATION', `${it.sp_original} staat al op naam van ${dest.name}.`);
      open.filter((h) => h.item_id === id).forEach((h) => recs.push({ ...h, status: 'ingetrokken', decided_at: now }));
      recs.push({ id: uid(), item_id: id, loose_id: null, from_id: it.holder_id, from_name: it.holder_name || 'onbekend', to_id: dest.id, to_name: dest.name, created_by: this.user.id, created_by_name: this.user.name, note: note?.trim() || null, status: 'open', created_at: now });
    }
    for (const id of loose) {
      const lo = await this._get('loose', id);
      if (!lo) throw new AppError('NOT_FOUND', 'Krat of los item niet gevonden.');
      if (lo.returned_at) throw new AppError('NOT_ISSUED', `${lo.description} is al retour.`);
      if (lo.issued_by !== this.user.id && !admin) throw new AppError('FORBIDDEN', `${lo.description} staat niet op jouw naam.`);
      if (lo.issued_by === dest.id) throw new AppError('VALIDATION', `${lo.description} staat al op naam van ${dest.name}.`);
      open.filter((h) => h.loose_id === id).forEach((h) => recs.push({ ...h, status: 'ingetrokken', decided_at: now }));
      recs.push({ id: uid(), item_id: null, loose_id: id, from_id: lo.issued_by, from_name: lo.issued_by_name, to_id: dest.id, to_name: dest.name, created_by: this.user.id, created_by_name: this.user.name, note: note?.trim() || null, status: 'open', created_at: now });
    }
    const n = items.length + loose.length;
    if (!n) throw new AppError('VALIDATION', 'Kies minstens één artikel.');
    const t = this.db.transaction('handovers', 'readwrite'); recs.forEach((r) => t.objectStore('handovers').put(r)); await txDone(t);
    return n;
  }
  async acceptHandover(ids) {
    this._requireUser();
    let n = 0;
    for (const id of ids) {
      const h = await this._get('handovers', id);
      if (!h || h.status !== 'open') continue;
      if (h.to_id !== this.user.id) throw new AppError('FORBIDDEN', 'Dit verzoek is niet voor jou.');
      const note = 'Doorgegeven door ' + h.from_name + (h.created_by !== h.from_id ? ` (via ${h.created_by_name})` : '');
      const now = new Date().toISOString();
      if (h.item_id) {
        const it = await this._get('items', h.item_id);
        if (!it || it.status !== 'uitgegeven' || it.holder_id !== h.from_id) { await this._put('handovers', { ...h, status: 'vervallen', decided_at: now }); continue; }
        await this._mutate(it.id, (item) => {
          const tx = this._newTx(item, 'uitgifte', { new_status: 'uitgegeven', project_id: item.project_id || null, note, location: item.location });
          return { tx, item: { ...item, holder_id: this.user.id, holder_name: this.user.name, status_since: tx.created_at, updated_at: tx.created_at } };
        });
      } else {
        const lo = await this._get('loose', h.loose_id);
        if (!lo || lo.returned_at || lo.issued_by !== h.from_id) { await this._put('handovers', { ...h, status: 'vervallen', decided_at: now }); continue; }
        await this._put('loose', { ...lo, issued_by: this.user.id, issued_by_name: this.user.name });
      }
      await this._put('handovers', { ...h, status: 'geaccepteerd', decided_at: now });
      n++;
    }
    return n;
  }
  async closeHandover(ids, action) {
    this._requireUser();
    if (!['weigeren', 'intrekken'].includes(action)) throw new AppError('VALIDATION', 'Onbekende actie.');
    let n = 0;
    for (const id of ids) {
      const h = await this._get('handovers', id);
      if (!h || h.status !== 'open') continue;
      if (action === 'weigeren' && h.to_id !== this.user.id) throw new AppError('FORBIDDEN', 'Alleen de ontvanger kan weigeren.');
      if (action === 'intrekken' && ![h.from_id, h.created_by].includes(this.user.id) && this.user.role !== 'admin') throw new AppError('FORBIDDEN', 'Alleen de aanbieder of kantoor kan intrekken.');
      await this._put('handovers', { ...h, status: action === 'weigeren' ? 'geweigerd' : 'ingetrokken', decided_at: new Date().toISOString() });
      n++;
    }
    return n;
  }
  async reportDamage(itemId, { note, photoBlob, onProgress }) {
    this._requireUser();
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Maak een foto van de schade.');
    if (!note?.trim()) throw new AppError('VALIDATION', 'Beschrijf kort wat er aan de hand is.');
    onProgress?.('Foto opslaan op dit toestel…');
    return this._mutate(itemId, (item) => {
      const tx = this._newTx(item, 'schademelding', { condition: 'beschadigd', note: note.trim(), photo_ref: uid(), new_status: 'quarantaine' });
      return { tx, item: { ...item, status: 'quarantaine', holder_id: null, holder_name: null, project_id: null, status_since: tx.created_at, updated_at: tx.created_at } };
    }, { photoBlob });
  }

  async setStatus(itemId, newStatus, reason) {
    this._requireAdmin();
    if (!['beschikbaar', 'uitgegeven', 'quarantaine'].includes(newStatus)) throw new AppError('VALIDATION', 'Onbekende status.');
    if (!reason?.trim()) throw new AppError('VALIDATION', 'Een reden is verplicht bij een statuscorrectie.');
    return this._mutate(itemId, (item) => {
      if (item.status === newStatus) throw new AppError('VALIDATION', 'Artikel heeft deze status al.');
      const tx = this._newTx(item, 'statuswijziging', { note: reason.trim(), new_status: newStatus });
      const keepHolder = newStatus === 'uitgegeven';
      return { tx, item: { ...item, status: newStatus, holder_id: keepHolder ? item.holder_id : null, holder_name: keepHolder ? item.holder_name : null, project_id: keepHolder ? item.project_id : null, status_since: tx.created_at, updated_at: tx.created_at } };
    });
  }

  // ---------- Historie ----------
  async listTransactions({ itemId, userId, limit = 200 } = {}) {
    this._requireUser();
    let list;
    if (itemId) list = await req(this.db.transaction('transactions').objectStore('transactions').index('item_id').getAll(itemId));
    else if (userId) list = await req(this.db.transaction('transactions').objectStore('transactions').index('user_id').getAll(userId));
    else { this._requireAdmin(); list = await this._all('transactions'); }
    return list.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  }

  canViewPhoto(tx) { return !!this.user && (this.user.role === 'admin' || tx.user_id === this.user.id); }
  async getPhotoUrl(tx) {
    if (!tx.photo_ref) return null;
    if (!this.canViewPhoto(tx)) throw new AppError('FORBIDDEN', 'Geen toegang tot deze foto.');
    const p = await this._get('photos', tx.photo_ref);
    if (!p) throw new AppError('PHOTO_MISSING', 'Foto niet gevonden op dit toestel.');
    return URL.createObjectURL(p.blob);
  }

  // ---------- Import / beheer ----------
  async existingSpNorms() { return new Set((await this._all('items')).map((i) => i.sp_norm)); }

  async importItems(mapped, { isTest = true, source = 'import' } = {}) {
    this._requireAdmin();
    const tx = this.db.transaction(['items', 'transactions'], 'readwrite');
    const items = tx.objectStore('items');
    const now = new Date().toISOString();
    let added = 0;
    for (const m of mapped) {
      const item = {
        id: uid(), sp_original: m.sp_original, sp_norm: m.sp_norm, description: m.description, soort: m.soort || null, wll_kg: m.wll_kg,
        inspected_on: m.inspected_on, debtor: m.debtor, customer_ref: m.customer_ref, extra: m.extra || {},
        location: this.location, status: 'beschikbaar', holder_id: null, holder_name: null,
        is_test: !!isTest, source, created_at: now, updated_at: now, status_since: now,
      };
      items.add(item); // add (niet put): faalt bij dubbel sp_norm, zodat niets stil wordt overschreven
      tx.objectStore('transactions').put({ id: uid(), item_id: item.id, sp_original: item.sp_original, type: 'import', user_id: this.user.id, user_name: this.user.name, location: this.location, created_at: now, prev_status: null, new_status: 'beschikbaar', note: source });
      added++;
    }
    try { await txDone(tx); } catch (e) {
      throw new AppError('DUPLICATE', 'Import afgebroken: een SP-nummer bestaat al. Er is niets opgeslagen.');
    }
    return { added };
  }

  async deleteTestData() {
    this._requireAdmin();
    const all = await this._all('items');
    const test = all.filter((i) => i.is_test);
    const ids = new Set(test.map((i) => i.id));
    const txs = (await this._all('transactions')).filter((t) => ids.has(t.item_id));
    const tx = this.db.transaction(['items', 'transactions', 'photos'], 'readwrite');
    test.forEach((i) => tx.objectStore('items').delete(i.id));
    txs.forEach((t) => { tx.objectStore('transactions').delete(t.id); if (t.photo_ref) tx.objectStore('photos').delete(t.photo_ref); });
    await txDone(tx);
    return { removed: test.length };
  }

  // ---------- Soorten ----------
  async setSoort(list) {
    this._requireAdmin();
    const tx = this.db.transaction('items', 'readwrite'); const st = tx.objectStore('items');
    for (const { id, soort } of list) { const it = await req(st.get(id)); if (it) st.put({ ...it, soort: (soort || '').trim() || null, updated_at: new Date().toISOString() }); }
    await txDone(tx);
    return list.length;
  }

  // ---------- Projecten ----------
  async listProjects({ status = '' } = {}) {
    this._requireUser();
    let list = await this._all('projects');
    if (status) list = list.filter((p) => p.status === status);
    return list.sort((a, b) => (a.starts_on || '9').localeCompare(b.starts_on || '9') || a.name.localeCompare(b.name));
  }
  async getProject(id) { this._requireUser(); return this._get('projects', id); }
  async saveProject(p) {
    this._requireAdmin();
    if (!p.name?.trim()) throw new AppError('VALIDATION', 'Projectnaam is verplicht.');
    const now = new Date().toISOString();
    const old = p.id ? await this._get('projects', p.id) : null;
    const rec = {
      id: old?.id || uid(), name: p.name.trim(), location_text: p.location_text?.trim() || null, starts_on: p.starts_on || null,
      notes: p.notes?.trim() || null, werkbon: p.werkbon?.trim() || null, ends_on: p.ends_on || null, address: p.address?.trim() || null, lat: p.lat ?? null, lng: p.lng ?? null, status: old?.status || 'open', created_by: old?.created_by || this.user.id,
      created_at: old?.created_at || now, updated_at: now, members: [...new Set(p.members || [])],
      lines: (p.lines || []).map((l, i) => ({ id: l.id || uid(), kind: l.kind, soort: l.soort?.trim() || null, description: l.description?.trim() || null,
        naam: l.naam?.trim() || null, wll_t: l.wll_t ?? null, wl_m: l.wl_m ?? null, qty: Math.max(1, parseInt(l.qty, 10) || 1), sort: i + 1 })),
      spots: old?.spots || [], notes_list: old?.notes_list || [],
    };
    const tx = this.db.transaction('projects', 'readwrite'); tx.objectStore('projects').put(rec); await txDone(tx);
    return rec.id;
  }
  async setProjectStatus(id, status) {
    this._requireAdmin();
    const tx = this.db.transaction('projects', 'readwrite'); const st = tx.objectStore('projects');
    const p = await req(st.get(id)); if (!p) throw new AppError('NOT_FOUND', 'Project niet gevonden.');
    st.put({ ...p, status, updated_at: new Date().toISOString() }); await txDone(tx);
  }
  async listProjectItems(projectId) { return (await this._all('items')).filter((i) => i.project_id === projectId && i.status === 'uitgegeven'); }

  // ---------- Kratten / losse spullen ----------
  async listLoose({ projectId, userId, open } = {}) {
    this._requireUser();
    let l = await this._all('loose');
    if (projectId) l = l.filter((x) => x.project_id === projectId);
    if (userId) l = l.filter((x) => x.issued_by === userId);
    if (open) l = l.filter((x) => !x.returned_at);
    return l.sort((a, b) => b.issued_at.localeCompare(a.issued_at));
  }
  async registerLoose({ projectId = null, lineId = null, kind, description, qty = 1, photoBlob, onProgress }) {
    this._requireUser();
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht.');
    if (!description?.trim()) throw new AppError('VALIDATION', 'Omschrijving is verplicht.');
    onProgress?.('Foto opslaan op dit toestel…');
    const now = new Date().toISOString(), photo = uid();
    const rec = { id: uid(), project_id: projectId, line_id: lineId, kind, description: description.trim(), qty: Math.max(1, parseInt(qty, 10) || 1),
      photo_path: photo, location: this.location, issued_by: this.user.id, issued_by_name: this.user.name, issued_at: now, returned_at: null };
    const tx = this.db.transaction(['loose', 'photos'], 'readwrite');
    tx.objectStore('photos').put({ id: photo, blob: photoBlob, user_id: this.user.id, created_at: now, shared: true });
    tx.objectStore('loose').put(rec); await txDone(tx);
    return rec;
  }
  async returnLoose(id, { condition, note, photoBlob, photoPath, group = false, onProgress }) {
    this._requireUser();
    if (!photoBlob && !photoPath) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht bij retour.');
    onProgress?.('Foto opslaan op dit toestel…');
    const now = new Date().toISOString(), photo = photoPath || uid();
    const tx = this.db.transaction(['loose', 'photos'], 'readwrite'); const st = tx.objectStore('loose');
    const r = await req(st.get(id));
    if (!r || r.returned_at) { tx.abort(); throw new AppError('NOT_ISSUED', 'Dit is al teruggemeld of bestaat niet.'); }
    if (!photoPath) tx.objectStore('photos').put({ id: photo, blob: photoBlob, user_id: this.user.id, created_at: now, shared: true });
    const upd = { ...r, returned_at: now, returned_by: this.user.id, returned_by_name: this.user.name, return_photo_path: photo, return_condition: condition, return_note: note?.trim() || null, return_group: !!group };
    st.put(upd); await txDone(tx);
    return upd;
  }
  async addLooseDamagePhoto(id, { photoBlob, note }) {
    this._requireUser();
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Maak een foto van de schade.');
    const r = await this._get('loose', id);
    if (!r || !r.returned_at || (r.returned_by !== this.user.id && this.user.role !== 'admin')) throw new AppError('NOT_FOUND', 'Niet gevonden of niet door jou teruggebracht.');
    const photo = await this.uploadPhoto(photoBlob);
    return this._put('loose', { ...r, damage_photo_path: photo, damage_note: note?.trim() || null, damage_at: new Date().toISOString() });
  }
  async pendingDamage() {
    this._requireUser();
    const txs = await this._all('transactions'); const out = []; const seen = new Set();
    for (const t of txs.filter((t) => t.user_id === this.user.id && t.type === 'retour' && t.group_photo && t.condition !== 'in_orde').sort((a, b) => b.created_at.localeCompare(a.created_at))) {
      if (seen.has(t.item_id)) continue; seen.add(t.item_id);
      if (txs.some((d) => d.item_id === t.item_id && d.type === 'schademelding' && d.created_at > t.created_at)) continue;
      const item = await this._get('items', t.item_id);
      if (item?.status === 'quarantaine') out.push({ item, tx: t });
    }
    (await this._all('loose')).filter((l) => l.returned_by === this.user.id && l.return_group && l.return_condition !== 'in_orde' && !l.damage_photo_path).forEach((l) => out.push({ loose: l }));
    return out;
  }
  async getLoosePhotoUrl(path) {
    const p = await this._get('photos', path);
    if (!p) throw new AppError('PHOTO_MISSING', 'Foto niet gevonden op dit toestel.');
    return URL.createObjectURL(p.blob);
  }

  async linkLoose(looseId, itemId) {
    this._requireAdmin();
    const lo = await this._get('loose', looseId); if (!lo) throw new AppError('NOT_FOUND', 'Registratie niet gevonden.');
    const item = await this._get('items', itemId); if (!item) throw new AppError('NOT_FOUND', 'Artikel niet gevonden.');
    const now = new Date().toISOString();
    if (lo.returned_at) { await this._put('loose', { ...lo, linked_item: item.id }); return 'gekoppeld'; }
    if (item.status !== 'beschikbaar') throw new AppError('NOT_AVAILABLE', `${item.sp_original} staat niet als beschikbaar (status: ${item.status}).`);
    const holder = { id: lo.issued_by, name: lo.issued_by_name };
    const tx = { ...this._newTx(item, 'uitgifte', { new_status: 'uitgegeven', project_id: lo.project_id, note: 'Meegenomen met alleen een foto; SP gekoppeld door ' + this.user.name }), user_id: holder.id, user_name: holder.name };
    const t = this.db.transaction(['items', 'transactions', 'loose'], 'readwrite');
    t.objectStore('items').put({ ...item, status: 'uitgegeven', holder_id: holder.id, holder_name: holder.name, project_id: lo.project_id, status_since: now, updated_at: now });
    t.objectStore('transactions').put(tx);
    if (lo.qty > 1) t.objectStore('loose').put({ ...lo, qty: lo.qty - 1 });
    else t.objectStore('loose').put({ ...lo, linked_item: item.id, returned_at: now, returned_by: this.user.id, returned_by_name: this.user.name, return_note: 'Omgezet naar ' + item.sp_original });
    await txDone(t);
    return lo.qty > 1 ? 'omgezet_deel' : 'omgezet';
  }

  // ---------- Waar staat het? / notities (in het projectrecord) ----------
  async _patchProject(id, fn) {
    const t = this.db.transaction('projects', 'readwrite'); const st = t.objectStore('projects');
    const p = await req(st.get(id)); if (!p) throw new AppError('NOT_FOUND', 'Project niet gevonden.');
    const res = fn(p); st.put(p); await txDone(t); return res;
  }
  async listSpots(projectId) { this._requireUser(); return [...((await this._get('projects', projectId))?.spots || [])].sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async addSpot({ projectId, place, note, photoBlob }) {
    this._requireUser();
    if (!['hal', 'terrein', 'bouwplaats'].includes(place)) throw new AppError('VALIDATION', 'Kies hal, terrein of bouwplaats.');
    if (!note?.trim() && !photoBlob) throw new AppError('VALIDATION', 'Maak een foto of schrijf erbij waar het staat.');
    const now = new Date().toISOString(); let photo = null;
    if (photoBlob) { photo = uid(); await this._put('photos', { id: photo, blob: photoBlob, user_id: this.user.id, created_at: now, shared: true }); }
    const rec = { id: uid(), project_id: projectId, place, note: note?.trim() || null, photo_path: photo, created_by: this.user.id, created_by_name: this.user.name, created_at: now };
    await this._patchProject(projectId, (p) => { p.spots = [...(p.spots || []), rec]; });
    return rec;
  }
  async deleteSpot(id) {
    this._requireUser();
    const p = (await this._all('projects')).find((x) => (x.spots || []).some((s) => s.id === id));
    const s = p?.spots.find((x) => x.id === id);
    if (!s || (s.created_by !== this.user.id && this.user.role !== 'admin')) throw new AppError('FORBIDDEN', 'Alleen wie de plek toevoegde of kantoor kan hem weghalen.');
    await this._patchProject(p.id, (q) => { q.spots = q.spots.filter((x) => x.id !== id); });
  }
  async listNotes(projectId) { this._requireUser(); return [...((await this._get('projects', projectId))?.notes_list || [])]; }
  async addNote(projectId, text) {
    this._requireUser();
    if (!text?.trim()) throw new AppError('VALIDATION', 'Notitie is leeg.');
    const rec = { id: uid(), project_id: projectId, user_id: this.user.id, user_name: this.user.name, text: text.trim().slice(0, 1000), created_at: new Date().toISOString() };
    await this._patchProject(projectId, (p) => { p.notes_list = [...(p.notes_list || []), rec]; });
    return rec;
  }
  async deleteNote(id) {
    this._requireUser();
    const p = (await this._all('projects')).find((x) => (x.notes_list || []).some((s) => s.id === id));
    const n = p?.notes_list.find((x) => x.id === id);
    if (!n || (n.user_id !== this.user.id && this.user.role !== 'admin')) throw new AppError('FORBIDDEN', 'Alleen wie de notitie schreef of kantoor kan hem weghalen.');
    await this._patchProject(p.id, (q) => { q.notes_list = q.notes_list.filter((x) => x.id !== id); });
  }

  // ---------- Sjablonen ----------
  async listTemplates() { this._requireUser(); return (await this._all('templates')).sort((a, b) => a.name.localeCompare(b.name, 'nl')); }
  async saveTemplate(name, lines) {
    this._requireAdmin();
    if (!name?.trim()) throw new AppError('VALIDATION', 'Geef het sjabloon een naam.');
    const old = (await this._all('templates')).find((t) => t.name.toLowerCase() === name.trim().toLowerCase());
    const rec = { id: old?.id || uid(), name: old?.name || name.trim(), lines: lines || [], created_by: this.user.id, created_at: old?.created_at || new Date().toISOString() };
    await this._put('templates', rec); return rec.id;
  }
  async deleteTemplate(id) { this._requireAdmin(); const t = this.db.transaction('templates', 'readwrite'); t.objectStore('templates').delete(id); await txDone(t); }
  async projectHadActivity(projectId) {
    return (await this._all('transactions')).some((t) => t.project_id === projectId) || (await this._all('loose')).some((l) => l.project_id === projectId);
  }

  // ---------- Medewerkers ----------
  async deleteUser(id) {
    this._requireAdmin();
    if (id === this.user.id) throw new AppError('VALIDATION', 'Je kunt je eigen account niet verwijderen.');
    const items = (await this._all('items')).filter((i) => i.holder_id === id && i.status === 'uitgegeven').length;
    const loose = (await this._all('loose')).filter((l) => l.issued_by === id && !l.returned_at).length;
    if (items + loose) throw new AppError('VALIDATION', `Er staan nog ${items + loose} artikel(en) op naam van deze medewerker. Eerst retour melden of status corrigeren.`);
    const used = (await this._all('transactions')).some((t) => t.user_id === id) || (await this._all('loose')).some((l) => l.issued_by === id || l.returned_by === id);
    const tx = this.db.transaction('users', 'readwrite'); const st = tx.objectStore('users');
    if (used) { const u = await req(st.get(id)); st.put({ ...u, active: false, deleted: true }); }
    else st.delete(id);
    await txDone(tx);
    return used ? 'uitgezet' : 'gewist';
  }
  async createUser({ name, username, role }) { return this.addUser({ name: name || username, role }); }

  async resetDemo() {
    this.db.close();
    await req(indexedDB.deleteDatabase(DB_NAME));
    localStorage.removeItem(SESSION_KEY);
  }
}
