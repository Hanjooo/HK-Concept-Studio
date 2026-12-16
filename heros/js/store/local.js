// LOKALE DEMO-OPSLAG (IndexedDB in de browser van dit ene toestel).
// Let op: deze gegevens worden NIET gedeeld met andere telefoons.
// Voor gedeeld gebruik: zie supabase.js en README.md.
import { normalizeSp } from '../sp.js?v=0.5.2';
import { uid } from '../util.js?v=0.5.2';

const DB_NAME = 'heros-materiaal-demo';
const DB_VERSION = 1;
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
        db.createObjectStore('users', { keyPath: 'id' });
        const items = db.createObjectStore('items', { keyPath: 'id' });
        items.createIndex('sp_norm', 'sp_norm', { unique: true });
        const tx = db.createObjectStore('transactions', { keyPath: 'id' });
        tx.createIndex('item_id', 'item_id');
        tx.createIndex('user_id', 'user_id');
        db.createObjectStore('photos', { keyPath: 'id' });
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
      if (u && u.active) this.user = u; else localStorage.removeItem(SESSION_KEY);
    }
  }

  _all(store) { return req(this.db.transaction(store).objectStore(store).getAll()); }
  _get(store, key) { return req(this.db.transaction(store).objectStore(store).get(key)); }

  _requireUser() { if (!this.user) throw new AppError('AUTH', 'Je bent niet ingelogd.'); }
  _requireAdmin() { this._requireUser(); if (this.user.role !== 'admin') throw new AppError('FORBIDDEN', 'Alleen kantoor/admin mag dit.'); }

  // ---------- Inloggen ----------
  async loginOptions() { return (await this._all('users')).filter((u) => u.active); }
  async loginDemo(userId) {
    const u = await this._get('users', userId);
    if (!u || !u.active) throw new AppError('AUTH', 'Account niet gevonden of gedeactiveerd.');
    this.user = u;
    localStorage.setItem(SESSION_KEY, u.id);
    return u;
  }
  async logout() { this.user = null; localStorage.removeItem(SESSION_KEY); }

  // ---------- Gebruikers ----------
  async listUsers() { this._requireAdmin(); return (await this._all('users')).sort((a, b) => a.name.localeCompare(b.name)); }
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
    if (q) items = items.filter((i) => i.sp_norm.includes(nq.replace(/^SP(?=\d)/, '')) || i.sp_norm.includes(nq) || (i.description || '').toLowerCase().includes(tq));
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

  async issueItem(itemId) {
    this._requireUser();
    return this._mutate(itemId, (item) => {
      if (item.status === 'uitgegeven') throw new AppError('NOT_AVAILABLE', 'Dit artikel is al uitgegeven en nog niet retour gemeld.');
      if (item.status === 'quarantaine') throw new AppError('QUARANTINE', 'Dit artikel staat in quarantaine en mag niet worden uitgegeven.');
      const tx = this._newTx(item, 'uitgifte', { new_status: 'uitgegeven' });
      return { tx, item: { ...item, status: 'uitgegeven', holder_id: this.user.id, holder_name: this.user.name, status_since: tx.created_at, updated_at: tx.created_at } };
    });
  }

  async returnItem(itemId, { condition, note, photoBlob, onProgress }) {
    this._requireUser();
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht bij retour.');
    if (!['in_orde', 'beschadigd', 'twijfel'].includes(condition)) throw new AppError('VALIDATION', 'Kies de staat van het artikel.');
    onProgress?.('Foto opslaan op dit toestel…');
    return this._mutate(itemId, (item) => {
      if (item.status !== 'uitgegeven') throw new AppError('NOT_ISSUED', `Dit artikel staat niet als uitgegeven (status: ${item.status}). Retour is niet geregistreerd.`);
      const newStatus = condition === 'in_orde' ? 'beschikbaar' : 'quarantaine';
      const tx = this._newTx(item, 'retour', { condition, note: note || null, photo_ref: uid(), new_status: newStatus });
      return { tx, item: { ...item, status: newStatus, holder_id: null, holder_name: null, status_since: tx.created_at, updated_at: tx.created_at } };
    }, { photoBlob });
  }

  async reportDamage(itemId, { note, photoBlob, onProgress }) {
    this._requireUser();
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Maak een foto van de schade.');
    if (!note?.trim()) throw new AppError('VALIDATION', 'Beschrijf kort wat er aan de hand is.');
    onProgress?.('Foto opslaan op dit toestel…');
    return this._mutate(itemId, (item) => {
      const tx = this._newTx(item, 'schademelding', { condition: 'beschadigd', note: note.trim(), photo_ref: uid(), new_status: 'quarantaine' });
      return { tx, item: { ...item, status: 'quarantaine', holder_id: null, holder_name: null, status_since: tx.created_at, updated_at: tx.created_at } };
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
      return { tx, item: { ...item, status: newStatus, holder_id: keepHolder ? item.holder_id : null, holder_name: keepHolder ? item.holder_name : null, status_since: tx.created_at, updated_at: tx.created_at } };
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
        id: uid(), sp_original: m.sp_original, sp_norm: m.sp_norm, description: m.description, wll_kg: m.wll_kg,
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

  async resetDemo() {
    this.db.close();
    await req(indexedDB.deleteDatabase(DB_NAME));
    localStorage.removeItem(SESSION_KEY);
  }
}
