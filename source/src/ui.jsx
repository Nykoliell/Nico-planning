import { useEffect, useState } from 'preact/hooks';
import * as db from './store.js';
import { CATS, SCHOOL_HOURS } from './seed.js';
import * as L from './logic.js';

export function useStore() {
  const [, set] = useState(0);
  useEffect(() => db.subscribe(() => set((n) => n + 1)), []);
  return db.ver();
}
export function useClock(ms = 30000) {
  const [t, set] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, []);
  return t;
}

const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const paths = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  gear: <g><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></g>,
  bell: <g><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z" /><path d="M10 21h4" /></g>,
  sun: <g><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>,
  moon: <path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z" />,
  week: <g><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></g>,
  grow: <g><path d="M4 19h16" /><path d="M7 15l4-4 3 3 5-6" /><path d="M15 8h4v4" /></g>,
  people: <g><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19c.8-3.2 3-4.8 5.5-4.8s4.7 1.6 5.5 4.8" /><circle cx="17" cy="9.5" r="2.5" /><path d="M16.5 14.4c2 .2 3.5 1.6 4 4.1" /></g>,
  today: <g><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><rect x="7.5" y="13" width="4" height="3.5" rx="1" fill="currentColor" stroke="none" /></g>,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  trash: <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  pin: <path d="M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7" />,
  inbox: <g><path d="M4 13l2.5-8h11L20 13v6H4z" /><path d="M4 13h4.5l1 2h5l1-2H20" /></g>,
  book: <g><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" /><path d="M12 6v13.5" /></g>,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  sync: <g><path d="M20 11a8 8 0 00-14.5-4.5L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0014.5 4.5L20 16" /><path d="M20 20v-4h-4" /></g>,
  clock: <g><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></g>,
  lock: <g><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3" /></g>,
  logout: <g><path d="M10 4H5v16h5" /><path d="M14 8l4 4-4 4M18 12H9" /></g>,
  dot: <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
};
export function Icon({ n, s = 22, c, w }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" {...P} stroke-width={w || 2.2} style={c ? { color: c } : null} aria-hidden="true">{paths[n]}</svg>;
}

export function Block({ cat, size = 40, done }) {
  const c = CATS[cat] || CATS.libera;
  return <div class={'block' + (done ? ' done' : '')} style={{ background: c.c, width: size, height: size, fontSize: size * 0.34 }}>{c.k}</div>;
}

export function Sheet({ open, onClose, title, children, full }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); document.body.classList.add('lock');
    return () => { removeEventListener('keydown', k); document.body.classList.remove('lock'); };
  }, [open]);
  if (!open) return null;
  return (
    <div class="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class={'sheet' + (full ? ' full' : '')} role="dialog" aria-label={title}>
        <div class="grab" />
        <div class="sheet-h"><h3>{title}</h3><button class="icon-btn" aria-label="Chiudi" onClick={onClose}><Icon n="x" /></button></div>
        <div class="sheet-b">{children}</div>
      </div>
    </div>
  );
}

export function Seg({ value, options, onChange, small }) {
  return <div class={'seg' + (small ? ' small' : '')}>{options.map(([v, l]) => <button key={v} class={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function Chip({ children, on, onClick, color }) {
  return <button class={'chip' + (on ? ' on' : '')} style={color ? { '--cc': color } : null} onClick={onClick}>{color && <i style={{ background: color }} />}{children}</button>;
}
export function Field({ label, children }) { return <label class="field"><span>{label}</span>{children}</label>; }
export function Bar({ v, max, color }) {
  const p = Math.max(0, Math.min(1, max ? v / max : 0));
  return <div class="bar"><i style={{ width: p * 100 + '%', background: color || 'var(--y)' }} /></div>;
}
export function Empty({ icon, t, children }) { return <div class="empty"><Icon n={icon} s={28} /><p>{t}</p>{children}</div>; }

const DURS = [10, 15, 20, 30, 45, 60, 90, 120, 180];
const REM = [[null, 'Nessuno'], [0, 'All\'ora'], [5, '5′'], [10, '10′'], [15, '15′'], [30, '30′'], [60, '1 h']];
export const durLabel = (m) => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) : '') : m + ' min');

// ---------- entry editor ----------
export function EntrySheet({ entry, onClose, quick = true }) {
  const [e, setE] = useState(entry);
  const [moveTo, setMoveTo] = useState(false);
  useEffect(() => { setE(entry); setMoveTo(false); }, [entry]);
  if (!entry) return null;
  const set = (k, v) => setE({ ...e, [k]: v });
  const save = () => { L.saveEntry({ ...e, name: (e.name || '').trim() || 'Attività' }); onClose(); };
  const plus30 = () => { L.moveEntry(entry, entry.date, L.hm(L.mins(entry.time) + 30)); onClose(); };
  const tonight = () => { L.moveEntry(entry, entry.date, '21:00'); onClose(); };
  const tomorrow = () => { L.moveEntry(entry, L.addD(entry.date, 1), entry.time); onClose(); };
  const del = () => { L.deleteEntry(entry); onClose(); };
  const isBase = entry.source === 'base';
  const fixed = () => {
    const w = L.dow(entry.date);
    if (isBase) {
      const slotId = entry.id.slice(11), sl = db.get(slotId);
      if (sl) {
        if (sl.days.length === 1) db.patch(slotId, { time: e.time, dur: e.dur });
        else { db.patch(slotId, { days: sl.days.filter((d) => d !== w) }); db.put('slot', 'slot:' + L.rid(), { act: sl.act, days: [w], time: e.time, when: sl.when, dur: e.dur }); }
      }
    } else if (e.act) db.put('slot', 'slot:' + L.rid(), { act: e.act, days: [w], time: e.time, when: 'sempre', dur: e.dur });
    else { const id = 'act:' + L.rid(); db.put('act', id, { name: e.name, cat: e.cat, dur: e.dur, remind: e.remind }); db.put('slot', 'slot:' + L.rid(), { act: id, days: [w], time: e.time, when: 'sempre' }); }
    L.saveEntry(e); onClose();
    window.dispatchEvent(new CustomEvent('np-toast', { detail: 'Fisso ogni ' + L.GG[w] + ' alle ' + e.time }));
  };
  return (
    <Sheet open={!!entry} onClose={onClose} title={entry.name}>
      {quick && entry.source !== 'shift' && (
        <div class="quick">
          <button onClick={plus30}><b>+30 min</b><span>sposta</span></button>
          <button onClick={tonight}><b>Stasera</b><span>21:00</span></button>
          <button onClick={tomorrow}><b>Domani</b><span>stessa ora</span></button>
          <button onClick={() => setMoveTo(!moveTo)}><b>Altro giorno</b><span>scegli</span></button>
        </div>
      )}
      {moveTo && (
        <div class="row gap">
          <input type="date" class="input" value={entry.date} onChange={(ev) => { if (ev.target.value) { L.moveEntry(entry, ev.target.value, e.time); onClose(); } }} />
        </div>
      )}
      <Field label="Nome"><input class="input" value={e.name} onInput={(ev) => set('name', ev.target.value)} /></Field>
      <div class="grid2">
        <Field label="Ora"><input class="input" type="time" value={e.time} onInput={(ev) => set('time', ev.target.value)} /></Field>
        <Field label="Durata"><select class="input" value={e.dur} onChange={(ev) => set('dur', +ev.target.value)}>{[...new Set([...DURS, e.dur])].sort((a, b) => a - b).map((d) => <option value={d}>{durLabel(d)}</option>)}</select></Field>
      </div>
      <Field label="Categoria"><div class="chips">{Object.entries(CATS).map(([k, c]) => <Chip on={e.cat === k} color={c.c} onClick={() => set('cat', k)}>{c.n}</Chip>)}</div></Field>
      <Field label="Avviso"><div class="chips">{REM.map(([v, l]) => <Chip on={e.remind === v} onClick={() => set('remind', v)}>{l}</Chip>)}</div></Field>
      <Field label="Nota"><textarea class="input" rows="2" value={e.note || ''} onInput={(ev) => set('note', ev.target.value)} placeholder="Solo per te: non compare nelle notifiche" /></Field>
      <button class="btn primary" onClick={save}>Salva</button>
      <div class="row gap">
        {entry.source !== 'shift' && <button class="btn ghost" onClick={fixed}><Icon n="pin" s={18} /> Rendi fisso ogni {L.GG[L.dow(entry.date)]}</button>}
        <button class="btn ghost danger" onClick={del}><Icon n="trash" s={18} /> Elimina</button>
      </div>
    </Sheet>
  );
}

// ---------- entry row ----------
export function EntryRow({ e, onOpen, now, check = true, extra }) {
  const a = e.act && L.act(e.act);
  const done = e.status === 'done';
  const st = L.mins(e.time), live = now != null && now >= st && now < st + (e.dur || 30) && !done;
  let sub = e.note || '';
  if (a && a.school) { const h = SCHOOL_HOURS[L.dow(e.date)]; sub = h ? h.join(' · ') : sub; }
  if (a && a.bible) sub = (done && e.bible ? L.bibleLabel(e.bible) : L.bibleLabel(L.settings().bible)) + (sub ? ' · ' + sub : '');
  return (
    <div class={'entry' + (done ? ' is-done' : '') + (live ? ' live' : '')}>
      <div class="time"><b>{e.time}</b><span>{e.dur ? durLabel(e.dur) : ''}</span></div>
      <button class="entry-main" onClick={() => onOpen(e)}>
        <Block cat={e.cat} done={done} />
        <div class="entry-t"><b>{e.name}</b>{sub && <span>{sub}</span>}</div>
      </button>
      {check && <button class={'tick' + (done ? ' on' : '')} aria-label={(done ? 'Fatto: ' : 'Da fare: ') + e.name} onClick={() => L.toggleDone(e)}>{done && <Icon n="check" s={18} w={3} />}</button>}
      {extra}
    </div>
  );
}

export function toast(t) { window.dispatchEvent(new CustomEvent('np-toast', { detail: t })); }
