import * as db from './store.js';
import { BOOKS, SHIFT_KINDS, CATS } from './seed.js';

// ---------- dates ----------
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const today = () => ymd(new Date());
export const dow = (s) => pd(s).getDay();
export const mins = (t) => { const [h, m] = (t || '00:00').split(':').map(Number); return h * 60 + m; };
export const hm = (m) => pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ':' + pad(((m % 60) + 60) % 60);
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
export const GC = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
export const GS = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
export const MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const fmt = (s) => { const d = pd(s); return d.getDate() + ' ' + MM[d.getMonth()]; };
export const fmtLong = (s) => GG[dow(s)] + ' ' + fmt(s);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const weekStart = (s) => addD(s, -((dow(s) + 6) % 7));
export const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- settings ----------
export const settings = () => db.get('settings') || { prepTime: '23:00', bible: { book: 44, ch: 1, perDay: 1 }, vacations: [], gp: {}, quietAfter: '23:00' };
export const setSettings = (ch) => db.put('settings', 'settings', { ...settings(), ...ch });
export const isVacation = (s) => (settings().vacations || []).some((v) => s >= v.from && s <= v.to);
export const isSchoolDay = (s) => { const w = dow(s); return w >= 1 && w <= 5 && !isVacation(s); };
export const firstSat = (s) => dow(s) === 6 && pd(s).getDate() <= 7;
export const gpUnified = (s) => { const o = (settings().gp || {})[s]; return typeof o === 'boolean' ? o : firstSat(s); };
export const defaultType = (s) => (isSchoolDay(s) ? 'scuola' : 'libero');
export const TYPES = { scuola: 'Giorno di scuola', libero: 'Senza scuola', domenica: 'Domenica di turno', copia: 'Copiato', vuoto: 'Giornata libera' };

// ---------- catalog ----------
export const acts = () => db.all('act').sort((a, b) => a.name.localeCompare(b.name));
export const act = (id) => db.get(id);
export const catOf = (c) => CATS[c] || CATS.libera;

// ---------- shifts ----------
export function shiftCall(sh) {
  const k = SHIFT_KINDS[sh.kind] || { call: sh.call || '18:00' };
  if ((sh.kind === 'gp14' || sh.kind === 'gp18') && gpUnified(sh.date)) return '18:30';
  return sh.call || k.call;
}
export const shiftsOn = (s) => db.all('shift').filter((x) => x.date === s);

// ---------- day building ----------
export const dayRec = (s) => db.get('day:' + s);
function slotEntry(s, slot) {
  const a = act(slot.act); if (!a) return null;
  let time = slot.time;
  if (a.gp && gpUnified(s)) time = '18:00';
  return { id: s + ':' + slot.id, date: s, act: slot.act, name: a.name, cat: a.cat, time, dur: slot.dur || a.dur, remind: a.remind, status: 'todo', source: 'base', note: a.gp && gpUnified(s) ? 'GP unificato' : '' };
}
function shiftEntry(s, sh) {
  const k = SHIFT_KINDS[sh.kind] || { n: sh.kind, w: 'arrivo' };
  return { id: s + ':' + sh.id, date: s, act: null, shift: sh.id, name: 'Turno · ' + sh.role, cat: 'chiesa', time: shiftCall(sh), dur: 180, remind: 60, status: 'todo', source: 'shift', note: [k.n, sh.band, sh.wl].filter(Boolean).join(' · ') + ' · ' + k.w + ' ' + shiftCall(sh) };
}
export function draft(s, type) {
  type = type || defaultType(s);
  const w = type === 'domenica' ? 0 : dow(s), out = [];
  if (type !== 'vuoto') {
    for (const sl of db.all('slot')) {
      if (!sl.days.includes(w)) continue;
      if (sl.when === 'scuola' && type !== 'scuola') continue;
      if (sl.when === 'vacanza' && type === 'scuola') continue;
      const e = slotEntry(s, sl); if (e) out.push(e);
    }
  }
  for (const sh of shiftsOn(s)) out.push(shiftEntry(s, sh));
  return out;
}
const byTime = (a, b) => mins(a.time) - mins(b.time) || (a.name || '').localeCompare(b.name || '');
export function entries(s) {
  const d = dayRec(s);
  if (!d) return draft(s).sort(byTime);
  const saved = db.all('entry').filter((e) => e.date === s);
  const ids = new Set(saved.map((e) => e.id)), removed = new Set(d.removed || []);
  for (const sh of shiftsOn(s)) { const e = shiftEntry(s, sh); if (!ids.has(e.id) && !removed.has(e.id)) saved.push(e); }
  return saved.sort(byTime);
}
export function ensureDay(s, type) {
  if (dayRec(s)) return;
  const list = draft(s, type || defaultType(s));
  db.putMany([{ kind: 'day', id: 'day:' + s, data: { date: s, type: type || defaultType(s), prepared: false, removed: [] } },
    ...list.map((e) => ({ kind: 'entry', id: e.id, data: e }))]);
}
export function rebuildDay(s, type, keepManual = true) {
  const old = db.all('entry').filter((e) => e.date === s);
  for (const e of old) if (!(keepManual && (e.source === 'manual' || e.source === 'moved'))) db.remove(e.id);
  const list = draft(s, type).filter((e) => !old.some((o) => o.id === e.id && keepManual && (o.source === 'manual' || o.source === 'moved')));
  const d = dayRec(s) || {};
  db.putMany([{ kind: 'day', id: 'day:' + s, data: { ...d, date: s, type, prepared: false, removed: [] } }, ...list.map((e) => ({ kind: 'entry', id: e.id, data: e }))]);
}
export function copyDay(from, to) {
  const list = entries(from).filter((e) => e.source !== 'shift');
  for (const e of db.all('entry').filter((x) => x.date === to)) db.remove(e.id);
  const d = dayRec(to) || {};
  db.putMany([{ kind: 'day', id: 'day:' + to, data: { ...d, date: to, type: 'copia', prepared: false, removed: [] } },
    ...list.map((e) => { const id = to + ':' + rid(); return { kind: 'entry', id, data: { ...e, id, date: to, status: 'todo', source: 'manual', bible: undefined } }; })]);
}
export function saveEntry(e) { ensureDay(e.date); db.put('entry', e.id, e); }
export function deleteEntry(e) {
  ensureDay(e.date);
  const d = dayRec(e.date);
  db.remove(e.id);
  if (e.source === 'shift') db.patch('day:' + e.date, { removed: [...(d.removed || []), e.id] });
}
export function moveEntry(e, toDate, time) {
  ensureDay(e.date); ensureDay(toDate);
  if (toDate === e.date) { db.patch(e.id, { time: time || e.time }); return; }
  const id = toDate + ':' + rid();
  db.remove(e.id);
  if (e.source === 'shift') { const d = dayRec(e.date); db.patch('day:' + e.date, { removed: [...(d.removed || []), e.id] }); }
  db.put('entry', id, { ...e, id, date: toDate, time: time || e.time, status: 'todo', source: 'moved', from: e.date });
}
export function addEntry(s, a, time, extra = {}) {
  ensureDay(s);
  const id = s + ':' + rid();
  const base = a ? { act: a.id, name: a.name, cat: a.cat, dur: a.dur, remind: a.remind } : { act: null, cat: 'libera', dur: 30, remind: 10 };
  db.put('entry', id, { id, date: s, ...base, time: time || preferredTime(s, a), status: 'todo', source: 'manual', note: '', ...extra });
  return id;
}
export function preferredTime(s, a) {
  if (a) { const sl = db.all('slot').find((x) => x.act === a.id && x.days.includes(dow(s))) || db.all('slot').find((x) => x.act === a.id); if (sl) return sl.time; }
  const list = entries(s); let t = s === today() ? Math.ceil((nowMin() + 15) / 15) * 15 : isSchoolDay(s) ? 14 * 60 + 30 : 9 * 60;
  for (const e of list) { const st = mins(e.time), en = st + (e.dur || 30); if (t >= st && t < en) t = Math.ceil(en / 15) * 15; }
  return hm(Math.min(t, 23 * 60));
}

// ---------- status & bible ----------
export function bibleLabel(b) { const bk = BOOKS[b.book] || BOOKS[44]; const end = Math.min(bk[1], b.ch + (b.perDay || 1) - 1); return bk[0] + ' ' + b.ch + (end > b.ch ? '–' + end : ''); }
function bibleNext(b) { let i = b.book, c = b.ch + (b.perDay || 1); while (c > BOOKS[i][1]) { c -= BOOKS[i][1]; i = (i + 1) % BOOKS.length; } return { ...b, book: i, ch: c }; }
export function bibleProgress(b) { let n = 0; for (let i = 0; i < b.book; i++) n += BOOKS[i][1]; return (n + b.ch - 1) / BOOKS.reduce((a, x) => a + x[1], 0); }
export function toggleDone(e) {
  ensureDay(e.date);
  const cur = db.get(e.id) || e;
  const done = cur.status !== 'done';
  const ch = { ...cur, status: done ? 'done' : 'todo', doneAt: done ? new Date().toISOString() : null };
  const a = cur.act && act(cur.act);
  if (a && a.bible) {
    const st = settings();
    if (done) { ch.bible = st.bible; setSettings({ bible: bibleNext(st.bible) }); }
    else if (cur.bible) { setSettings({ bible: cur.bible }); ch.bible = null; }
  }
  if (cur.goalId && cur.stepIdx != null) { const g = db.get(cur.goalId); if (g) { const steps = [...g.steps]; if (steps[cur.stepIdx]) steps[cur.stepIdx] = { ...steps[cur.stepIdx], done }; db.patch(cur.goalId, { steps }); } }
  db.put('entry', e.id, ch);
}
export const isOpen = (e) => e.status === 'todo';

// ---------- people ----------
export const people = () => db.all('person').sort((a, b) => a.name.localeCompare(b.name));
export function suggestions(s, n = 3) {
  const d = dayRec(s), wrote = new Set((d && d.wrote) || []);
  const pool = people().filter((p) => p.group !== 'sefora' && p.group !== 'ragazzi');
  const done = pool.filter((p) => wrote.has(p.id));
  const rest = pool.filter((p) => !wrote.has(p.id)).sort((a, b) => (a.last || '').localeCompare(b.last || '') || a.name.localeCompare(b.name));
  return [...done, ...rest.slice(0, Math.max(0, n - done.length))];
}
export function wroteTo(p, s) {
  ensureDay(s);
  const d = dayRec(s), wrote = new Set(d.wrote || []); wrote.add(p.id);
  db.patch('day:' + s, { wrote: [...wrote] });
  db.patch(p.id, { last: !p.last || s > p.last ? s : p.last });
  const ppl = entries(s).find((e) => { const a = e.act && act(e.act); return a && a.people; });
  if (ppl && ppl.status !== 'done' && wrote.size >= 2) db.put('entry', ppl.id, { ...ppl, status: 'done' });
}
export const ago = (s) => { if (!s) return 'mai sentito'; const n = Math.round((pd(today()) - pd(s)) / 864e5); return n <= 0 ? 'sentito oggi' : n === 1 ? 'sentito ieri' : 'sentito ' + n + ' giorni fa'; };

// ---------- weekly goals ----------
let idxV = -1, idx = new Map();
function doneIdx() {
  if (idxV === db.ver()) return idx;
  idx = new Map();
  for (const e of db.all('entry')) if (e.status === 'done' && e.act) { const k = e.date + '|' + e.act; idx.set(k, (idx.get(k) || 0) + 1); }
  idxV = db.ver(); return idx;
}
export function weekCount(actId, ws) {
  const m = doneIdx(); let n = 0;
  for (let i = 0; i < 7; i++) n += m.get(addD(ws, i) + '|' + actId) || 0;
  return n;
}
export function weekStreak(a) {
  let ws = addD(weekStart(today()), -7), n = 0;
  for (let i = 0; i < 52; i++) { if (weekCount(a.id, ws) >= a.goalWeek) n++; else break; ws = addD(ws, -7); }
  if (weekCount(a.id, weekStart(today())) >= a.goalWeek) n++;
  return n;
}
export function peopleWeek(ws) { let n = 0; for (let i = 0; i < 7; i++) { const d = dayRec(addD(ws, i)); if (d && (d.wrote || []).length >= 2) n++; } return n; }

// ---------- suggestions for tomorrow ----------
export function tips(s) {
  const out = [], ws = weekStart(s);
  for (const a of acts().filter((x) => x.goalWeek)) {
    const c = weekCount(a.id, ws), left = 7 - ((dow(s) + 6) % 7);
    const planned = entries(s).some((e) => e.act === a.id);
    if (c < a.goalWeek && !planned && a.goalWeek - c >= left - 1) out.push({ t: a.name + ': ' + c + ' di ' + a.goalWeek + ' questa settimana', act: a.id });
  }
  for (const p of people().filter((x) => x.group !== 'sefora')) { const n = p.last ? Math.round((pd(s) - pd(p.last)) / 864e5) : 99; if (n >= 7 && n < 99) out.push({ t: 'Non senti ' + p.name + ' da ' + n + ' giorni' }); }
  for (const sh of shiftsOn(s)) { const k = SHIFT_KINDS[sh.kind]; out.push({ t: 'Turno ' + (k ? k.n : '') + ' · ' + sh.role + ', ' + (k ? k.w : 'arrivo') + ' alle ' + shiftCall(sh) }); }
  if (isVacation(s) && !isVacation(addD(s, -1))) out.push({ t: 'Primo giorno di vacanza: niente lezioni' });
  return out.slice(0, 6);
}

// ---------- reminders (written to Supabase, sent by the server) ----------
export function reminderList(days = 7) {
  const now = Date.now(), st = settings(), out = [];
  const at = (s, m) => { const d = pd(s); d.setMinutes(m); return d; };
  for (let i = 0; i < days; i++) {
    const s = addD(today(), i), school = isSchoolDay(s);
    for (const e of entries(s)) {
      if (e.status !== 'todo' || e.remind == null || !e.time) continue;
      const a = e.act && act(e.act), start = mins(e.time);
      const push = (id, m, title, body) => { const d = at(s, m); if (d.getTime() > now + 30000) out.push({ id, fire_at: d.toISOString(), title, body, url: './#oggi', day: s }); };
      if (e.source === 'shift') {
        push(e.id + ':prima', start - 60, e.name + ' tra un\'ora', e.note);
        push(e.id + ':vigilia', mins('21:00') - 1440, 'Domani: ' + e.name, e.note + ' · alle ' + e.time);
        continue;
      }
      const m = start - (e.remind || 0);
      if (school && m >= 480 && m < 840) continue;
      if (m > mins(st.quietAfter || '23:00')) continue;
      let title = e.name, body = 'Alle ' + e.time + (e.dur ? ' · ' + e.dur + ' min' : '');
      if (a && a.bible) body = 'Oggi: ' + bibleLabel(st.bible) + ' · ' + body;
      if (a && a.people) { const sg = suggestions(s).map((p) => p.name); if (sg.length) title = 'Oggi scrivi a ' + sg.join(', '); }
      if (a && a.prep) { title = 'Prepara la giornata di domani'; body = 'Un paio di minuti per decidere cosa fai ' + GG[dow(addD(s, 1))]; }
      if (a && a.note && !a.bible) body += ' · ' + a.note;
      push(e.id + ':r', m, title, body);
    }
  }
  return out;
}
export const catColor = (c) => catOf(c).c;
