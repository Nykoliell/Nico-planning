import { useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { CATS, SHIFT_KINDS } from './seed.js';
import { Icon, Sheet, Field, Chip, Block, Seg, toast, durLabel } from './ui.jsx';

function Days({ open }) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const s = L.addD(L.today(), i), list = L.entries(s), d = L.dayRec(s), sh = L.shiftsOn(s);
    out.push(
      <button class="day" onClick={() => open(s)}>
        <div class="day-d"><b>{L.pd(s).getDate()}</b><span>{L.GC[L.dow(s)]}</span></div>
        <div class="day-m">
          <div class="day-blocks">{list.slice(0, 12).map((e) => <i style={{ background: L.catColor(e.cat), opacity: e.status === 'done' ? 0.35 : 1 }} />)}</div>
          <span>{L.TYPES[d ? d.type : L.defaultType(s)]}{sh.length ? ' · turno ' + sh.map((x) => x.role).join(', ') : ''}</span>
        </div>
        <em class={d && d.prepared ? 'ok' : ''}>{i === 0 ? 'oggi' : d && d.prepared ? 'pronto' : 'bozza'}</em>
      </button>
    );
  }
  return <div class="list">{out}</div>;
}

function Shifts() {
  const [add, setAdd] = useState(false);
  const [f, setF] = useState({ date: L.today(), kind: 'am', role: 'Batteria', band: '', wl: '' });
  const st = L.settings();
  const list = db.all('shift').filter((x) => x.date >= L.today()).sort((a, b) => a.date.localeCompare(b.date));
  const toggleGp = (s) => setSettings(s);
  function setSettings(s) { const gp = { ...(st.gp || {}) }; gp[s] = !L.gpUnified(s); L.setSettings({ gp }); }
  const save = () => { db.put('shift', 'shift:' + f.date + ':' + f.kind + ':' + L.rid(), { ...f }); setAdd(false); toast('Turno aggiunto'); };
  return (
    <section>
      <div class="sec-h"><h3>Turni in chiesa</h3><button class="pill soft" onClick={() => setAdd(true)}><Icon n="plus" s={14} /> Turno</button></div>
      {!list.length && <p class="muted">Nessun turno in programma.</p>}
      <div class="list">
        {list.map((x) => {
          const k = SHIFT_KINDS[x.kind] || { n: x.kind, w: 'arrivo' };
          const gp = x.kind === 'gp14' || x.kind === 'gp18';
          return (
            <div class="shift">
              <Block cat="chiesa" size={36} />
              <div class="shift-t"><b>{L.cap(L.GC[L.dow(x.date)])} {L.fmt(x.date)} · {x.role}</b><span>{[k.n, x.band, x.wl].filter(Boolean).join(' · ')} · {k.w} {L.shiftCall(x)}</span></div>
              {gp && <button class={'mini' + (L.gpUnified(x.date) ? ' on' : '')} onClick={() => toggleGp(x.date)}>{L.gpUnified(x.date) ? 'Unificato' : 'Diviso'}</button>}
              <button class="icon-btn" aria-label={'Elimina turno ' + L.fmt(x.date)} onClick={() => db.remove(x.id)}><Icon n="trash" s={18} /></button>
            </div>
          );
        })}
      </div>
      <Sheet open={add} onClose={() => setAdd(false)} title="Nuovo turno">
        <Field label="Data"><input class="input" type="date" value={f.date} onInput={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Turno"><div class="chips">{Object.entries(SHIFT_KINDS).map(([k, v]) => <Chip on={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{v.n}</Chip>)}</div></Field>
        <Field label="Ruolo"><div class="chips">{['Batteria', 'Keys', 'Pianoforte'].map((r) => <Chip on={f.role === r} onClick={() => setF({ ...f, role: r })}>{r}</Chip>)}</div></Field>
        <div class="grid2">
          <Field label="Band"><input class="input" value={f.band} placeholder="Band 3" onInput={(e) => setF({ ...f, band: e.target.value })} /></Field>
          <Field label="WL / con chi"><input class="input" value={f.wl} placeholder="WL …" onInput={(e) => setF({ ...f, wl: e.target.value })} /></Field>
        </div>
        <button class="btn primary" onClick={save}>Aggiungi</button>
      </Sheet>
    </section>
  );
}

function SlotSheet({ slot, onClose }) {
  const [s, setS] = useState(slot);
  if (!slot) return null;
  const a = L.act(s.act) || {};
  const tg = (d) => setS({ ...s, days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort() });
  const save = () => { if (!s.days.length) { db.remove(slot.id); onClose(); return; } db.put('slot', slot.id || 'slot:' + L.rid(), s); onClose(); toast('Piano base aggiornato'); };
  return (
    <Sheet open={!!slot} onClose={onClose} title={slot.id ? a.name || 'Attività' : 'Nuova nel piano base'}>
      {!slot.id && <Field label="Attività"><select class="input" value={s.act} onChange={(e) => setS({ ...s, act: e.target.value })}>{L.acts().map((x) => <option value={x.id}>{x.name}</option>)}</select></Field>}
      <Field label="Giorni"><div class="days7">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button class={s.days.includes(d) ? 'on' : ''} onClick={() => tg(d)}>{L.GC[d]}</button>)}</div></Field>
      <div class="grid2">
        <Field label="Ora"><input class="input" type="time" value={s.time} onInput={(e) => setS({ ...s, time: e.target.value })} /></Field>
        <Field label="Durata"><select class="input" value={s.dur || a.dur || 30} onChange={(e) => setS({ ...s, dur: +e.target.value })}>{[10, 15, 20, 30, 45, 60, 90, 120, 165, 180, 270, 360].map((d) => <option value={d}>{durLabel(d)}</option>)}</select></Field>
      </div>
      <Field label="Quando"><Seg value={s.when} onChange={(v) => setS({ ...s, when: v })} options={[['sempre', 'Sempre'], ['scuola', 'Con scuola'], ['vacanza', 'Senza scuola']]} /></Field>
      <button class="btn primary" onClick={save}>Salva</button>
      {slot.id && <button class="btn ghost danger" onClick={() => { db.remove(slot.id); onClose(); }}><Icon n="trash" s={18} /> Togli dal piano base</button>}
    </Sheet>
  );
}

function Base() {
  const [day, setDay] = useState(((L.dow(L.today()) + 1) % 7));
  const [edit, setEdit] = useState(null);
  const slots = db.all('slot').filter((s) => s.days.includes(day)).sort((a, b) => L.mins(a.time) - L.mins(b.time));
  return (
    <section>
      <div class="sec-h"><h3>Piano base</h3><button class="pill soft" onClick={() => setEdit({ act: L.acts()[0].id, days: [day], time: '18:00', when: 'sempre' })}><Icon n="plus" s={14} /> Aggiungi</button></div>
      <p class="muted">La settimana tipo. Ogni sera parti da qui e cambi solo quello che serve.</p>
      <div class="days7">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button class={day === d ? 'on' : ''} onClick={() => setDay(d)}>{L.GC[d]}</button>)}</div>
      <div class="list">
        {slots.map((s) => { const a = L.act(s.act); if (!a) return null; return (
          <button class="slot" onClick={() => setEdit(s)}><b>{s.time}</b><Block cat={a.cat} size={30} /><span>{a.name}</span><em>{s.when === 'scuola' ? 'con scuola' : s.when === 'vacanza' ? 'senza scuola' : ''}</em></button>
        ); })}
      </div>
      <SlotSheet key={edit ? edit.id || "new" : "none"} slot={edit} onClose={() => setEdit(null)} />
    </section>
  );
}

function ActSheet({ a, onClose }) {
  const [f, setF] = useState(a);
  if (!a) return null;
  const save = () => { db.put('act', a.id || 'act:' + L.rid(), { ...f, name: (f.name || '').trim() || 'Attività' }); onClose(); };
  return (
    <Sheet open={!!a} onClose={onClose} title={a.id ? 'Modifica attività' : 'Nuova attività'}>
      <Field label="Nome"><input class="input" value={f.name} onInput={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Categoria"><div class="chips">{Object.entries(CATS).map(([k, c]) => <Chip on={f.cat === k} color={c.c} onClick={() => setF({ ...f, cat: k })}>{c.n}</Chip>)}</div></Field>
      <div class="grid2">
        <Field label="Durata (min)"><input class="input" type="number" min="5" step="5" value={f.dur} onInput={(e) => setF({ ...f, dur: +e.target.value })} /></Field>
        <Field label="Volte a settimana"><input class="input" type="number" min="0" max="14" value={f.goalWeek || 0} onInput={(e) => setF({ ...f, goalWeek: +e.target.value || undefined })} /></Field>
      </div>
      <Field label="Avviso prima"><div class="chips">{[[null, 'Nessuno'], [0, 'All\'ora'], [5, '5′'], [10, '10′'], [15, '15′'], [30, '30′'], [60, '1 h']].map(([v, l]) => <Chip on={f.remind === v} onClick={() => setF({ ...f, remind: v })}>{l}</Chip>)}</div></Field>
      <button class="btn primary" onClick={save}>Salva</button>
      {a.id && !a.school && !a.prep && !a.bible && <button class="btn ghost danger" onClick={() => { db.remove(a.id); for (const s of db.all('slot').filter((x) => x.act === a.id)) db.remove(s.id); onClose(); }}><Icon n="trash" s={18} /> Elimina dal catalogo</button>}
    </Sheet>
  );
}

function Catalog() {
  const [edit, setEdit] = useState(null);
  return (
    <section>
      <div class="sec-h"><h3>Catalogo attività</h3><button class="pill soft" onClick={() => setEdit({ name: '', cat: 'libera', dur: 30, remind: 10 })}><Icon n="plus" s={14} /> Nuova</button></div>
      <div class="catalog">{L.acts().map((a) => <button class="cat-item" onClick={() => setEdit(a)}><Block cat={a.cat} size={30} /><span>{a.name}</span><em>{durLabel(a.dur)}</em></button>)}</div>
      <ActSheet key={edit ? edit.id || "new" : "none"} a={edit} onClose={() => setEdit(null)} />
    </section>
  );
}

function Vacations() {
  const st = L.settings();
  const [f, setF] = useState({ from: '', to: '', name: '' });
  const vs = st.vacations || [];
  const add = () => { if (!f.from || !f.to) return; L.setSettings({ vacations: [...vs, { ...f, name: f.name || 'Vacanza' }] }); setF({ from: '', to: '', name: '' }); };
  return (
    <section>
      <div class="sec-h"><h3>Vacanze e giorni senza scuola</h3></div>
      <div class="list">{vs.map((v, i) => <div class="shift"><Block cat="libera" size={30} /><div class="shift-t"><b>{v.name}</b><span>{L.fmt(v.from)} → {L.fmt(v.to)}</span></div><button class="icon-btn" aria-label={'Elimina ' + v.name} onClick={() => L.setSettings({ vacations: vs.filter((_, j) => j !== i) })}><Icon n="trash" s={18} /></button></div>)}</div>
      <div class="grid2"><Field label="Dal"><input class="input" type="date" value={f.from} onInput={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label="Al"><input class="input" type="date" value={f.to} onInput={(e) => setF({ ...f, to: e.target.value })} /></Field></div>
      <div class="row gap"><input class="input" placeholder="Nome (es. Pasqua)" value={f.name} onInput={(e) => setF({ ...f, name: e.target.value })} /><button class="btn" onClick={add}>Aggiungi</button></div>
    </section>
  );
}

export function Settimana({ openDay }) {
  const [tab, setTab] = useState('giorni');
  return (
    <div class="screen">
      <header class="top"><div><div class="top-k">Settimana</div><h2>I prossimi 7 giorni</h2></div></header>
      <Seg value={tab} onChange={setTab} options={[['giorni', 'Giorni'], ['turni', 'Turni'], ['base', 'Piano base']]} />
      {tab === 'giorni' && <Days open={openDay} />}
      {tab === 'turni' && <Shifts />}
      {tab === 'base' && <><Base /><Catalog /><Vacations /></>}
    </div>
  );
}
