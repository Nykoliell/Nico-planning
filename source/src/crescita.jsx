import { useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { BOOKS, CATS } from './seed.js';
import { Icon, Sheet, Field, Chip, Bar, toast } from './ui.jsx';

function Goals() {
  const ws = L.weekStart(L.today());
  const goals = L.acts().filter((a) => a.goalWeek);
  const pw = L.peopleWeek(ws);
  return (
    <section class="card">
      <h3>Costanza della settimana</h3>
      {goals.map((a) => { const c = L.weekCount(a.id, ws), str = L.weekStreak(a); return (
        <div class="goal">
          <div class="goal-h"><span>{a.name}</span><b>{c} di {a.goalWeek}</b></div>
          <Bar v={c} max={a.goalWeek} color={L.catColor(a.cat)} />
          {str > 0 && <em>{str === 1 ? '1 settimana completa di fila' : str + ' settimane complete di fila'}</em>}
        </div>
      ); })}
      <div class="goal">
        <div class="goal-h"><span>Persone (2–3 al giorno)</span><b>{pw} di 7 giorni</b></div>
        <Bar v={pw} max={7} color={L.catColor('relazioni')} />
      </div>
    </section>
  );
}

function Bible() {
  const st = L.settings(), b = st.bible;
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(b);
  const bk = BOOKS[b.book];
  return (
    <section class="card">
      <div class="sec-h flat"><h3>Lettura della Bibbia</h3><button class="pill soft" onClick={() => { setF(b); setEdit(true); }}>Cambia</button></div>
      <div class="big">{L.bibleLabel(b)}</div>
      <p class="muted">La lettura di oggi. Quando spunti il devozionale passa da sola alla successiva.</p>
      <Bar v={b.ch - 1} max={bk[1]} />
      <em class="muted small">{bk[0]}: capitolo {b.ch} di {bk[1]} · {b.perDay === 1 ? '1 capitolo' : b.perDay + ' capitoli'} al giorno</em>
      <Sheet open={edit} onClose={() => setEdit(false)} title="Piano di lettura">
        <Field label="Libro"><select class="input" value={f.book} onChange={(e) => setF({ ...f, book: +e.target.value, ch: 1 })}>{BOOKS.map(([n], i) => <option value={i}>{n}</option>)}</select></Field>
        <div class="grid2">
          <Field label="Capitolo"><input class="input" type="number" min="1" max={BOOKS[f.book][1]} value={f.ch} onInput={(e) => setF({ ...f, ch: Math.max(1, Math.min(BOOKS[f.book][1], +e.target.value || 1)) })} /></Field>
          <Field label="Capitoli al giorno"><div class="chips">{[1, 2].map((n) => <Chip on={f.perDay === n} onClick={() => setF({ ...f, perDay: n })}>{n}</Chip>)}</div></Field>
        </div>
        <button class="btn primary" onClick={() => { L.setSettings({ bible: f }); setEdit(false); }}>Salva</button>
      </Sheet>
    </section>
  );
}

function GoalSheet({ g, onClose }) {
  const [f, setF] = useState(g);
  const [step, setStep] = useState('');
  if (!g) return null;
  const save = () => { db.put('goal', g.id || 'goal:' + L.rid(), { name: f.name.trim() || 'Obiettivo', cat: f.cat, steps: f.steps || [] }); onClose(); };
  return (
    <Sheet open={!!g} onClose={onClose} title={g.id ? 'Obiettivo' : 'Nuovo obiettivo'}>
      <Field label="Obiettivo"><input class="input" value={f.name} placeholder="Es. Imparare un groove nuovo al mese" onInput={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Categoria"><div class="chips">{Object.entries(CATS).map(([k, c]) => <Chip on={f.cat === k} color={c.c} onClick={() => setF({ ...f, cat: k })}>{c.n}</Chip>)}</div></Field>
      <Field label="Piccoli passi">
        <div class="list">{(f.steps || []).map((s, i) => <div class="step"><span class={s.done ? 'strike' : ''}>{s.t}</span><button class="icon-btn" aria-label={'Togli ' + s.t} onClick={() => setF({ ...f, steps: f.steps.filter((_, j) => j !== i) })}><Icon n="x" s={16} /></button></div>)}</div>
        <div class="row gap"><input class="input" value={step} placeholder="Un passo da 15–30 minuti" onInput={(e) => setStep(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && step.trim()) { setF({ ...f, steps: [...(f.steps || []), { t: step.trim(), done: false }] }); setStep(''); } }} /><button class="btn" onClick={() => { if (step.trim()) { setF({ ...f, steps: [...(f.steps || []), { t: step.trim(), done: false }] }); setStep(''); } }}>Aggiungi</button></div>
      </Field>
      <button class="btn primary" onClick={save}>Salva</button>
      {g.id && <button class="btn ghost danger" onClick={() => { db.remove(g.id); onClose(); }}><Icon n="trash" s={18} /> Elimina obiettivo</button>}
    </Sheet>
  );
}

function LongGoals() {
  const [edit, setEdit] = useState(null);
  const goals = db.all('goal');
  const tomorrow = L.addD(L.today(), 1);
  return (
    <section>
      <div class="sec-h"><h3>Obiettivi lunghi</h3><button class="pill soft" onClick={() => setEdit({ name: '', cat: 'musica', steps: [] })}><Icon n="plus" s={14} /> Obiettivo</button></div>
      {!goals.length && <p class="muted">Un obiettivo diviso in piccoli passi. Ogni sera, in Prepara domani, ne scegli uno.</p>}
      {goals.map((g) => { const st = g.steps || [], dn = st.filter((s) => s.done).length; return (
        <div class="card goalcard">
          <button class="goalcard-h" onClick={() => setEdit(g)}><i style={{ background: L.catColor(g.cat) }} /><b>{g.name}</b><span>{dn}/{st.length}</span></button>
          <Bar v={dn} max={st.length || 1} color={L.catColor(g.cat)} />
          <div class="list">{st.map((s, i) => (
            <div class="step">
              <button class={'tick sm' + (s.done ? ' on' : '')} aria-label={(s.done ? 'Fatto: ' : 'Da fare: ') + s.t} onClick={() => { const ns = [...st]; ns[i] = { ...s, done: !s.done }; db.patch(g.id, { steps: ns }); }}>{s.done && <Icon n="check" s={14} w={3} />}</button>
              <span class={s.done ? 'strike' : ''}>{s.t}</span>
              {!s.done && <button class="mini" onClick={() => { L.addEntry(tomorrow, null, null, { name: s.t, cat: g.cat, goalId: g.id, stepIdx: i, note: g.name }); toast('Aggiunto a domani'); }}>Domani</button>}
            </div>
          ))}</div>
        </div>
      ); })}
      <GoalSheet key={edit ? edit.id || 'new' : 'none'} g={edit} onClose={() => setEdit(null)} />
    </section>
  );
}

function Review() {
  const isSun = L.dow(L.today()) === 0;
  const ws = L.weekStart(L.today()), id = 'review:' + ws;
  const r = db.get(id) || { good: '', change: '' };
  const [f, setF] = useState(r);
  const goals = L.acts().filter((a) => a.goalWeek);
  return (
    <section class={'card' + (isSun ? ' accent' : '')}>
      <h3>Revisione della settimana</h3>
      <p class="muted">{isSun ? 'È domenica: cinque minuti per guardare la settimana.' : 'Si apre bene la domenica sera.'}</p>
      <div class="chips">{goals.map((a) => <Chip on={L.weekCount(a.id, ws) >= a.goalWeek}>{a.name.split(' ')[0]} {L.weekCount(a.id, ws)}/{a.goalWeek}</Chip>)}</div>
      <Field label="Cosa è andato bene"><textarea class="input" rows="2" value={f.good} onInput={(e) => setF({ ...f, good: e.target.value })} /></Field>
      <Field label="Cosa cambio la prossima settimana"><textarea class="input" rows="2" value={f.change} onInput={(e) => setF({ ...f, change: e.target.value })} /></Field>
      <button class="btn" onClick={() => { db.put('review', id, { ...f, week: ws }); toast('Revisione salvata'); }}>Salva revisione</button>
    </section>
  );
}

export function Crescita() {
  return (
    <div class="screen">
      <header class="top"><div><div class="top-k">Crescita</div><h2>Costanza e obiettivi</h2></div></header>
      <Goals />
      <Bible />
      <LongGoals />
      <Review />
    </div>
  );
}
