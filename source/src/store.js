// Offline-first store: every record lives in localStorage and syncs with Supabase (last write wins).
import { supa } from './supa.js';

const LS = 'np-cache-v1';
const items = new Map();
let outbox = new Set();
let lastSync = '1970-01-01T00:00:00Z';
let uid = null;
let channel = null;
const listeners = new Set();
export const status = { online: navigator.onLine, syncing: false, ready: false, error: null };

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(LS) || 'null');
    if (!v) return;
    for (const it of v.items || []) items.set(it.id, it);
    outbox = new Set(v.outbox || []);
    lastSync = v.lastSync || lastSync;
  } catch (_) {}
}
let saveT = null;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(LS, JSON.stringify({ items: [...items.values()], outbox: [...outbox], lastSync, uid })); } catch (_) {}
  }, 150);
}
let emitT = null, v = 0;
export const ver = () => v;
function emit() { v++; clearTimeout(emitT); emitT = setTimeout(() => listeners.forEach((f) => f()), 0); }
export function subscribe(f) { listeners.add(f); return () => listeners.delete(f); }

export function all(kind) { const out = []; for (const it of items.values()) if (it.kind === kind && !it.deleted) out.push({ id: it.id, ...it.data }); return out; }
export function get(id) { const it = items.get(id); return it && !it.deleted ? { id, ...it.data } : null; }
export function has(id) { return !!get(id); }

function stamp() { return new Date().toISOString(); }
export function put(kind, id, data) {
  const clean = { ...data }; delete clean.id;
  items.set(id, { id, kind, data: clean, deleted: false, updated_at: stamp() });
  outbox.add(id); save(); emit(); scheduleFlush();
}
export function patch(id, changes) {
  const it = items.get(id); if (!it) return;
  put(it.kind, id, { ...it.data, ...changes });
}
export function remove(id) {
  const it = items.get(id); if (!it) return;
  items.set(id, { ...it, deleted: true, updated_at: stamp() });
  outbox.add(id); save(); emit(); scheduleFlush();
}
export function putMany(list) {
  const t = stamp();
  for (const { kind, id, data } of list) { const clean = { ...data }; delete clean.id; items.set(id, { id, kind, data: clean, deleted: false, updated_at: t }); outbox.add(id); }
  save(); emit(); scheduleFlush();
}

let flushT = null;
function scheduleFlush() { clearTimeout(flushT); flushT = setTimeout(flush, 400); }
export async function flush() {
  if (!uid || !outbox.size || !navigator.onLine) return;
  const ids = [...outbox];
  const rows = ids.map((id) => items.get(id)).filter(Boolean).map((it) => ({ user_id: uid, id: it.id, kind: it.kind, data: it.data, deleted: it.deleted, updated_at: it.updated_at }));
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await supa.from('items').upsert(chunk, { onConflict: 'user_id,id' });
    if (error) { status.error = error.message; emit(); return; }
    for (const r of chunk) { const cur = items.get(r.id); if (cur && cur.updated_at === r.updated_at) outbox.delete(r.id); }
  }
  status.error = null; save(); emit();
}

function merge(row) {
  const cur = items.get(row.id);
  if (cur && outbox.has(row.id) && cur.updated_at > row.updated_at) return false;
  if (cur && cur.updated_at === row.updated_at && cur.deleted === row.deleted) return false;
  items.set(row.id, { id: row.id, kind: row.kind, data: row.data, deleted: row.deleted, updated_at: row.updated_at });
  if (outbox.has(row.id) && (!cur || cur.updated_at <= row.updated_at)) outbox.delete(row.id);
  return true;
}

export async function pull() {
  if (!uid || !navigator.onLine) return;
  status.syncing = true; emit();
  let from = lastSync, changed = false;
  for (;;) {
    const { data, error } = await supa.from('items').select('id,kind,data,deleted,updated_at').gt('updated_at', from).order('updated_at').limit(1000);
    if (error) { status.error = error.message; break; }
    for (const r of data) { if (merge(r)) changed = true; from = r.updated_at; }
    if (data.length < 1000) break;
  }
  lastSync = from; status.syncing = false; status.ready = true; save(); emit();
  return changed;
}

export async function start(userId) {
  if (uid && uid !== userId) { items.clear(); outbox.clear(); lastSync = '1970-01-01T00:00:00Z'; }
  uid = userId;
  try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v && v.uid && v.uid !== userId) { items.clear(); outbox.clear(); lastSync = '1970-01-01T00:00:00Z'; } } catch (_) {}
  await flush();
  await pull();
  if (channel) supa.removeChannel(channel);
  channel = supa.channel('items-' + userId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: 'user_id=eq.' + userId }, (p) => {
      const r = p.new && p.new.id ? p.new : null; if (r && merge(r)) { if (r.updated_at > lastSync) lastSync = r.updated_at; save(); emit(); }
    })
    .subscribe();
}
export function stop() { if (channel) supa.removeChannel(channel); channel = null; uid = null; }
export function wipeLocal() { items.clear(); outbox.clear(); lastSync = '1970-01-01T00:00:00Z'; try { localStorage.removeItem(LS); } catch (_) {} emit(); }
export function pending() { return outbox.size; }

load();
addEventListener('online', () => { status.online = true; emit(); flush().then(pull); });
addEventListener('offline', () => { status.online = false; emit(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush().then(pull); });
