// GEDEELDE OPSLAG via Supabase (Auth + Postgres + privé Storage).
// Wordt alleen gebruikt als js/config.js een SUPABASE_URL en SUPABASE_ANON_KEY bevat.
// Alle regels (niet dubbel uitgeven, foto verplicht, quarantaine) worden ook
// server-side afgedwongen in supabase/schema.sql.
import { normalizeSp, cleanUsername } from '../sp.js?v=1.0.1';
import { uid } from '../util.js?v=1.0.1';
import { AppError } from './local.js?v=1.0.1';

const ERR_CODES = ['AUTH', 'NOT_FOUND', 'NOT_AVAILABLE', 'QUARANTINE', 'NOT_ISSUED', 'PHOTO_REQUIRED', 'PHOTO_MISSING', 'VALIDATION', 'FORBIDDEN', 'DUPLICATE'];
const FRIENDLY = {
  NOT_AVAILABLE: 'Dit artikel is al uitgegeven en nog niet retour gemeld.',
  QUARANTINE: 'Dit artikel staat in quarantaine en mag niet worden uitgegeven.',
  PHOTO_MISSING: 'De foto is niet goed opgeslagen. De registratie is niet uitgevoerd; probeer opnieuw.',
};

function toAppError(error) {
  const msg = error?.message || String(error);
  if (/PGRST20[25]|Could not find the (table|function)|schema cache/i.test(msg + ' ' + (error?.code || ''))) {
    return new AppError('SETUP', 'Deze functie is nog niet geactiveerd in de database. Voer supabase/migratie_002_projecten.sql uit in Supabase (zie README).');
  }
  const code = ERR_CODES.find((c) => msg.startsWith(c + ':'));
  if (code) return new AppError(code, FRIENDLY[code] || msg.slice(code.length + 1).trim().replace(/^./, (c) => c.toUpperCase()) + '.');
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return new AppError('NETWORK', 'Geen verbinding met de server. Controleer internet en probeer opnieuw.');
  return new AppError('UNKNOWN', msg);
}

export class SupabaseStore {
  constructor({ url, anonKey, location, bucket = 'retourfotos', loginDomain = '', usersFunction = 'gebruikers' }) {
    this.loginDomain = loginDomain;
    this.usersFunction = usersFunction;
    this.mode = 'supabase';
    this.cfg = { url, anonKey };
    this.location = location;
    this.bucket = bucket;
    this.user = null;
  }

  async init() {
    let mod;
    try { mod = await import('https://esm.sh/@supabase/supabase-js@2'); }
    catch { throw new AppError('NETWORK', 'Supabase-bibliotheek kon niet worden geladen (geen internet?).'); }
    this.sb = mod.createClient(this.cfg.url, this.cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await this.sb.auth.getSession();
    if (data.session) { this.authUser = data.session.user; await this._loadProfile(data.session.user.id); }
  }

  async _loadProfile(id) {
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', id).single();
    if (error || !data) { await this.sb.auth.signOut(); throw new AppError('AUTH', 'Geen profiel gevonden voor dit account. Vraag kantoor om toegang.'); }
    if (!data.active) { await this.sb.auth.signOut(); throw new AppError('AUTH', 'Dit account is gedeactiveerd.'); }
    this.user = data;
  }

  // ---------- Inloggen ----------
  // Inloggen met gebruikersnaam (jan.devries) of met een echt e-mailadres.
  async loginPassword(login, password) {
    const raw = String(login || '').trim();
    const email = raw.includes('@') ? raw.toLowerCase() : `${cleanUsername(raw)}@${this.loginDomain}`;
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw new AppError('AUTH', /invalid login credentials/i.test(error.message) ? 'Gebruikersnaam of wachtwoord klopt niet.' : error.message);
    this.authUser = data.user;
    await this._loadProfile(data.user.id);
    return this.user;
  }
  get mustChangePassword() { return !!this.authUser?.user_metadata?.must_change_password; }
  async changePassword(newPassword) {
    if (!newPassword || newPassword.length < 8) throw new AppError('VALIDATION', 'Kies een wachtwoord van minimaal 8 tekens.');
    const { data, error } = await this.sb.auth.updateUser({ password: newPassword, data: { must_change_password: false } });
    if (error) throw new AppError('AUTH', /different from the old/i.test(error.message) ? 'Kies een ander wachtwoord dan het tijdelijke.' : error.message);
    this.authUser = data.user;
  }
  async logout() { await this.sb.auth.signOut(); this.user = null; }

  // ---------- Gebruikers ----------
  async listUsers() {
    const { data, error } = await this.sb.from('profiles').select('*').order('name');
    if (error) throw toAppError(error);
    return data.filter((u) => u.deleted !== true);
  }
  async userNames() { const m = {}; (await this.listUsers()).forEach((u) => (m[u.id] = u.name)); return m; }
  async addUser() {
    throw new AppError('UNSUPPORTED', 'Nieuwe accounts maak je via de Excel-accountlijst en het script tools/maak_accounts.py (zie README).');
  }
  async updateUser(id, patch) {
    if (id === this.user.id && (patch.active === false || patch.role === 'medewerker')) throw new AppError('VALIDATION', 'Je kunt je eigen adminaccount niet deactiveren of degraderen.');
    const { error } = await this.sb.from('profiles').update(patch).eq('id', id);
    if (error) throw toAppError(error);
  }

  // ---------- Artikelen ----------
  // Supabase geeft maximaal 1000 regels per keer; daarom in pagina's ophalen
  async _selectAll(build, max = 50000) {
    const out = [], size = 1000;
    for (let from = 0; from < max; from += size) {
      const { data, error } = await build().range(from, from + size - 1);
      if (error) throw toAppError(error);
      out.push(...data);
      if (data.length < size) break;
    }
    return out;
  }
  async listItems({ q = '', status = '' } = {}) {
    const data = await this._selectAll(() => {
      let query = this.sb.from('items').select('*');
      if (status) query = query.eq('status', status);
      if (q) {
        const nq = normalizeSp(q).replace(/[%,()]/g, '');
        const digits = nq.replace(/^SP(?=\d)/, '');
        const t = q.replace(/[%,()]/g, '');
        query = query.or(`sp_norm.ilike.%${digits}%,description.ilike.%${t}%,soort.ilike.%${t}%`);
      }
      return query.order('id');
    });
    return data.sort((a, b) => a.sp_norm.localeCompare(b.sp_norm, 'nl', { numeric: true }));
  }
  async getItem(id) {
    const { data, error } = await this.sb.from('items').select('*').eq('id', id).maybeSingle();
    if (error) throw toAppError(error);
    return data;
  }
  async findBySp(input) {
    const norm = normalizeSp(input);
    if (!norm) return null;
    const { data, error } = await this.sb.from('items').select('*').eq('sp_norm', norm).maybeSingle();
    if (error) throw toAppError(error);
    return data;
  }

  async _rpc(fn, args) {
    const { data, error } = await this.sb.rpc(fn, args);
    if (error) throw toAppError(error);
    return data;
  }

  async _uploadPhoto(blob, onProgress, folder = '') {
    onProgress?.('Foto uploaden…');
    const path = `${this.user.id}/${folder ? folder + '/' : ''}${new Date().toISOString().slice(0, 10)}/${uid()}.jpg`;
    const { error } = await this.sb.storage.from(this.bucket).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw new AppError('PHOTO_UPLOAD', 'Foto is niet opgeslagen (' + (error.message || 'uploadfout') + '). De registratie is niet uitgevoerd; probeer opnieuw.');
    onProgress?.('Foto opgeslagen, registratie verwerken…');
    return path;
  }

  async issueItem(itemId, { projectId = null } = {}) {
    const tx = await this._rpc('issue_item', projectId ? { p_item: itemId, p_location: this.location, p_project: projectId } : { p_item: itemId, p_location: this.location });
    return { tx, item: await this.getItem(itemId) };
  }
  async uploadPhoto(blob, onProgress) { return this._uploadPhoto(blob, onProgress, 'project'); }
  async returnItem(itemId, { condition, note, photoBlob, photoPath, group = false, onProgress }) {
    if (!photoBlob && !photoPath) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht bij retour.');
    const path = photoPath || await this._uploadPhoto(photoBlob, onProgress);
    const args = { p_item: itemId, p_condition: condition, p_photo_path: path, p_note: note || null, p_location: this.location };
    if (group) args.p_group = true;
    const tx = await this._rpc('return_item', args);
    return { tx, item: await this.getItem(itemId) };
  }
  async takeOverItem(itemId, { projectId = null } = {}) {
    const tx = await this._rpc('take_over_item', { p_item: itemId, p_location: this.location, p_project: projectId });
    return { tx, item: await this.getItem(itemId) };
  }
  // ---------- Doorgeven met akkoord ----------
  async listHandovers() {
    const { data, error } = await this.sb.from('item_handovers').select('*, item:items(*), loose:loose_items(*)').eq('status', 'open').order('created_at');
    if (error) throw toAppError(error);
    return data;
  }
  async offerHandover({ items = [], loose = [], to, note = '' }) { return this._rpc('offer_handover', { p_items: items, p_loose: loose, p_to: to, p_note: note || null }); }
  async acceptHandover(ids) { return this._rpc('accept_handover', { p_ids: ids }); }
  async closeHandover(ids, action) { return this._rpc('close_handover', { p_ids: ids, p_action: action }); }
  async reportDamage(itemId, { note, photoBlob, onProgress }) {
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Maak een foto van de schade.');
    const path = await this._uploadPhoto(photoBlob, onProgress);
    const tx = await this._rpc('report_damage', { p_item: itemId, p_photo_path: path, p_note: note, p_location: this.location });
    return { tx, item: await this.getItem(itemId) };
  }
  async setStatus(itemId, newStatus, reason) {
    const tx = await this._rpc('admin_set_status', { p_item: itemId, p_status: newStatus, p_reason: reason });
    return { tx, item: await this.getItem(itemId) };
  }

  // ---------- Historie ----------
  async listTransactions({ itemId, userId, limit = 200 } = {}) {
    let q = this.sb.from('transactions').select('*').order('created_at', { ascending: false }).limit(limit);
    if (itemId) q = q.eq('item_id', itemId);
    if (userId) q = q.eq('user_id', userId);
    const { data, error } = await q;
    if (error) throw toAppError(error);
    return data.map((t) => ({ ...t, photo_ref: t.photo_path }));
  }
  canViewPhoto(tx) { return !!this.user && (this.user.role === 'admin' || tx.user_id === this.user.id); }
  async getPhotoUrl(tx) {
    if (!tx.photo_path) return null;
    const { data, error } = await this.sb.storage.from(this.bucket).createSignedUrl(tx.photo_path, 600);
    if (error) throw new AppError('FORBIDDEN', 'Foto kan niet worden geopend (geen toegang of niet gevonden).');
    return data.signedUrl;
  }

  // ---------- Import / beheer ----------
  async existingSpNorms() {
    const data = await this._selectAll(() => this.sb.from('items').select('sp_norm').order('sp_norm'));
    return new Set(data.map((d) => d.sp_norm));
  }
  async importItems(mapped, { isTest = true, source = 'import' } = {}) {
    const added = await this._rpc('admin_import_items', { p_rows: mapped, p_is_test: isTest, p_source: source, p_location: this.location });
    return { added };
  }
  // ---------- Soorten ----------
  async setSoort(list) { return this._rpc('admin_set_soort', { p_items: list }); }

  // ---------- Projecten ----------
  async listProjects({ status = '' } = {}) {
    let q = this.sb.from('projects').select('*, project_members(user_id), project_lines(*)');
    if (status) q = q.eq('status', status);
    const { data, error } = await q.order('starts_on', { ascending: true, nullsFirst: false }).limit(300);
    if (error) throw toAppError(error);
    return data.map((p) => this._proj(p));
  }
  _proj(p) {
    return { ...p, members: (p.project_members || []).map((m) => m.user_id), lines: (p.project_lines || []).sort((a, b) => a.sort - b.sort) };
  }
  async getProject(id) {
    const { data, error } = await this.sb.from('projects').select('*, project_members(user_id), project_lines(*)').eq('id', id).maybeSingle();
    if (error) throw toAppError(error);
    return data ? this._proj(data) : null;
  }
  async saveProject(p) {
    const id = await this._rpc('admin_save_project', { p });
    if ('werkbon' in p && (p.werkbon || p._hadWerkbon)) await this._rpc('admin_set_werkbon', { p_project: id, p_werkbon: p.werkbon || '' });
    return id;
  }
  async setProjectStatus(id, status) { return this._rpc('admin_set_project_status', { p_project: id, p_status: status }); }
  async listProjectItems(projectId) {
    const { data, error } = await this.sb.from('items').select('*').eq('project_id', projectId).eq('status', 'uitgegeven');
    if (error) throw toAppError(error);
    return data;
  }

  // ---------- Kratten / losse spullen ----------
  async listLoose({ projectId, userId, open } = {}) {
    let q = this.sb.from('loose_items').select('*').order('issued_at', { ascending: false }).limit(500);
    if (projectId) q = q.eq('project_id', projectId);
    if (userId) q = q.eq('issued_by', userId);
    if (open) q = q.is('returned_at', null);
    const { data, error } = await q;
    if (error) throw toAppError(error);
    return data;
  }
  async registerLoose({ projectId = null, lineId = null, kind, description, qty = 1, photoBlob, onProgress }) {
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht.');
    const path = await this._uploadPhoto(photoBlob, onProgress, 'project');
    return this._rpc('register_loose', { p_project: projectId, p_line: lineId, p_kind: kind, p_description: description, p_qty: qty, p_photo_path: path, p_location: this.location });
  }
  async returnLoose(id, { condition, note, photoBlob, photoPath, group = false, onProgress }) {
    if (!photoBlob && !photoPath) throw new AppError('PHOTO_REQUIRED', 'Een foto is verplicht bij retour.');
    const path = photoPath || await this._uploadPhoto(photoBlob, onProgress, 'project');
    const args = { p_id: id, p_condition: condition, p_photo_path: path, p_note: note || null };
    if (group) args.p_group = true;
    return this._rpc('return_loose', args);
  }
  async addLooseDamagePhoto(id, { photoBlob, note, onProgress }) {
    if (!photoBlob) throw new AppError('PHOTO_REQUIRED', 'Maak een foto van de schade.');
    const path = await this._uploadPhoto(photoBlob, onProgress, 'project');
    return this._rpc('add_loose_damage_photo', { p_id: id, p_photo_path: path, p_note: note || null });
  }
  // Retouren met groepsfoto waarbij iets kapot/twijfel was en nog geen eigen schadefoto is gemaakt
  async pendingDamage() {
    try {
      const { data: tx, error } = await this.sb.from('transactions').select('*').eq('user_id', this.user.id).eq('type', 'retour')
        .eq('group_photo', true).neq('condition', 'in_orde').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      const out = [];
      if (tx.length) {
        const ids = [...new Set(tx.map((t) => t.item_id))];
        const [{ data: dmg }, { data: items }] = await Promise.all([
          this.sb.from('transactions').select('item_id, created_at').in('item_id', ids).eq('type', 'schademelding'),
          this.sb.from('items').select('*').in('id', ids)]);
        const seen = new Set();
        for (const t of tx) {
          if (seen.has(t.item_id)) continue; seen.add(t.item_id);
          if ((dmg || []).some((d) => d.item_id === t.item_id && d.created_at > t.created_at)) continue;
          const item = (items || []).find((i) => i.id === t.item_id);
          if (item && item.status === 'quarantaine') out.push({ item, tx: t });
        }
      }
      const { data: lo, error: e2 } = await this.sb.from('loose_items').select('*').eq('returned_by', this.user.id).eq('return_group', true)
        .neq('return_condition', 'in_orde').is('damage_photo_path', null).limit(100);
      if (e2) throw e2;
      lo.forEach((l) => out.push({ loose: l }));
      return out;
    } catch { return []; }
  }
  async getLoosePhotoUrl(path) {
    const { data, error } = await this.sb.storage.from(this.bucket).createSignedUrl(path, 600);
    if (error) throw new AppError('FORBIDDEN', 'Foto kan niet worden geopend.');
    return data.signedUrl;
  }

  async linkLoose(looseId, itemId) { return this._rpc('admin_link_loose', { p_loose: looseId, p_item: itemId }); }

  // ---------- Waar staat het? / notities ----------
  async listSpots(projectId) {
    const { data, error } = await this.sb.from('project_spots').select('*').eq('project_id', projectId).order('created_at', { ascending: false });
    if (error) throw toAppError(error);
    return data;
  }
  async addSpot({ projectId, place, note, photoBlob, onProgress }) {
    const path = photoBlob ? await this._uploadPhoto(photoBlob, onProgress, 'project') : null;
    return this._rpc('add_spot', { p_project: projectId, p_place: place, p_note: note || null, p_photo_path: path });
  }
  async deleteSpot(id) { return this._rpc('delete_spot', { p_id: id }); }
  async listNotes(projectId) {
    const { data, error } = await this.sb.from('project_notes').select('*').eq('project_id', projectId).order('created_at', { ascending: true });
    if (error) throw toAppError(error);
    return data;
  }
  async addNote(projectId, text) { return this._rpc('add_project_note', { p_project: projectId, p_text: text }); }
  async deleteNote(id) { return this._rpc('delete_project_note', { p_id: id }); }

  // ---------- Sjablonen ----------
  async listTemplates() {
    const { data, error } = await this.sb.from('paklijst_templates').select('*').order('name');
    if (error) throw toAppError(error);
    return data;
  }
  async saveTemplate(name, lines) { return this._rpc('admin_save_template', { p_name: name, p_lines: lines }); }
  async deleteTemplate(id) { return this._rpc('admin_delete_template', { p_id: id }); }
  async projectHadActivity(projectId) {
    const [{ count: a }, { count: b }] = await Promise.all([
      this.sb.from('transactions').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      this.sb.from('loose_items').select('id', { count: 'exact', head: true }).eq('project_id', projectId)]);
    return (a || 0) + (b || 0) > 0;
  }

  // ---------- Medewerkers (aanmaken/wachtwoord via Edge Function "gebruikers") ----------
  async deleteUser(id) { return this._rpc('admin_delete_user', { p_user: id }); }
  async _users(body) {
    const { data, error } = await this.sb.functions.invoke(this.usersFunction, { body: { ...body, login_domain: this.loginDomain } });
    if (error) {
      let msg = error.message || 'Onbekende fout';
      try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
      if (/Failed to send|not found|404/i.test(msg)) msg = 'De functie "gebruikers" is nog niet geïnstalleerd in Supabase (zie README).';
      throw new AppError('USERS', msg);
    }
    if (data?.error) throw new AppError('USERS', data.error);
    return data;
  }
  async createUser({ name, username, role, password }) { return this._users({ action: 'create', name, username, role, password }); }
  async resetPassword(userId, password) { return this._users({ action: 'reset', user_id: userId, password }); }

  async deleteTestData() { return { removed: await this._rpc('admin_delete_test_items', {}) }; }
}
