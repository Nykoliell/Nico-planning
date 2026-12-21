import { useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { CATS } from './seed.js';
import { Icon, EntryRow, EntrySheet, Chip, Block, toast, durLabel } from './ui.jsx';

const TEMPLATES = [
  ['scuola', 'Giorno di scuola', 'Lezioni 8–14 e impegni del pomeriggio'],
  ['libero', 'Senza scuola', 'Il piano base, senza lezioni'],
  ['domenica', 'Domenica di turno', 'Devozionale alle 8, worship'],
  ['copia', 'Come oggi', 'Copia le attività di oggi'],
  ['vuoto', 'Giornata libera', 'Restano solo i turni']
];

export function Domani({ go }) {
  const date = L.addD(L.today(), 1);
  const d = L.dayRec(date);
  const [step, setStep] = useState(d ? 2 : 1);
  const [edit, setEdit] = useState(null);
  const [catOpen, setCatOpen] = useState(false);
  const list = L.entries(date);
  const tips = L.tips(date);
  const def = L.defaultType(date);

  const choose = (t) => {
    if (t === 'copia') L.copyDay(L.today(), date);
    else if (d) L.rebuildDay(date, t);
    else L.ensureDay(date, t);
    setStep(2);
  };
  const nowM = L.nowMin();
  const openToday = L.entries(L.today()).filter((e) => { const a = L.act(e.act) || {}; return e.status === 'todo' && e.source !== 'shift' && L.mins(e.time) <= nowM && (e.source !== 'base' || a.goalWeek) && !a.school && !a.prep && !a.people; });
  const inbox = db.all('inbox').sort((a, b) => (a.created || '').localeCompare(b.created || ''));
  const steps = [];
  for (const g of db.all('goal')) (g.steps || []).forEach((s, i) => { if (!s.done && !list.some((e) => e.goalId === g.id && e.stepIdx === i)) steps.push({ g, s, i }); });
  const confirm = () => {
    L.ensureDay(date);
    db.patch('day:' + date, { prepared: true, preparedAt: new Date().toISOString() });
    if (L.dayRec(L.today())) db.patch('day:' + L.today(), { closed: true }); else { L.ensureDay(L.today()); db.patch('day:' + L.today(), { closed: true }); }
    const prep = L.entries(L.today()).find((e) => (L.act(e.act) || {}).prep && e.status === 'todo');
    if (prep) L.toggleDone(prep);
    setStep(4);
  };

  const head = (
    <header class="top">
      <div><div class="top-k">Prepara domani</div><h2>{L.cap(L.fmtLong(date))}</h2></div>
      <div class="steps">{[1, 2, 3].map((n) => <i class={step >= n ? 'on' : ''} />)}</div>
    </header>
  );

  if (step === 1) return (
    <div class="screen">
      {head}
      {tips.length > 0 && <section class="card tips"><h3>Da tenere a mente</h3>{tips.map((t) => <p><Icon n="dot" s={14} c="var(--y)" />{t.t}</p>)}</section>}
      <div class="sec-h"><h3>Che giornata sarà?</h3></div>
      <div class="list">
        {TEMPLATES.map(([k, t, s]) => (
          <button class={'pick' + (k === def ? ' rec' : '')} onClick={() => choose(k)}>
            <b>{t}{k === def && <em>consigliato</em>}</b><span>{s}</span><Icon n="right" s={18} />
          </button>
        ))}
      </div>
      {d && <button class="btn ghost" onClick={() => setStep(2)}>Tieni la giornata com'è</button>}
    </div>
  );

  if (step === 4) return (
    <div class="screen">
      {head}
      <section class="hero done-hero">
        <div class="hero-k">Pronto</div>
        <h1 class="hero-t">Domani è deciso</h1>
        <div class="hero-m">{list.length} attività · si parte alle {list[0] ? list[0].time : '—'}</div>
      </section>
      <p class="muted center">Le notifiche arriveranno all'ora di ogni attività. Buona notte.</p>
      <div class="row gap"><button class="btn" onClick={() => setStep(2)}>Modifica ancora</button><button class="btn primary" onClick={() => go('oggi')}>Torna a oggi</button></div>
    </div>
  );

  if (step === 3) {
    const byCat = {};
    for (const e of list) byCat[e.cat] = (byCat[e.cat] || 0) + (e.dur || 0);
    return (
      <div class="screen">
        {head}
        <section class="hero">
          <div class="hero-k">Riepilogo</div>
          <h1 class="hero-t">{list.length} attività</h1>
          <div class="hero-m">si parte alle {list[0] ? list[0].time : '—'}{list[0] ? ' · ' + list[0].name : ''}</div>
        </section>
        <section class="card">
          {Object.entries(byCat).map(([c, m]) => <div class="sumrow"><Block cat={c} size={28} /><span>{(CATS[c] || CATS.libera).n}</span><b>{durLabel(m)}</b></div>)}
        </section>
        <div class="row gap"><button class="btn" onClick={() => setStep(2)}>Indietro</button><button class="btn primary" onClick={confirm}>Conferma domani</button></div>
      </div>
    );
  }

  // step 2: compose
  const addAct = (a) => { L.addEntry(date, a); toast(a.name + ' aggiunto'); };
  return (
    <div class="screen">
      {head}
      <div class="sec-h"><h3>Componi la giornata</h3><button class="pill soft" onClick={() => setStep(1)}>{L.TYPES[(d || {}).type] || 'Modello'}</button></div>
      {openToday.length > 0 && (
        <section class="card">
          <h4>Rimaste aperte oggi</h4>
          <div class="chips">{openToday.map((e) => <Chip color={L.catColor(e.cat)} onClick={() => { L.moveEntry(e, date, e.time); toast('Portato a domani'); }}><Icon n="plus" s={14} />{e.name}</Chip>)}</div>
        </section>
      )}
      {(inbox.length > 0 || steps.length > 0) && (
        <section class="card">
          {inbox.length > 0 && <h4>Da pianificare</h4>}
          {inbox.length > 0 && <div class="chips">{inbox.map((x) => <Chip color={L.catColor(x.cat)} onClick={() => { L.addEntry(date, null, null, { name: x.text, cat: x.cat || 'libera' }); db.remove(x.id); }}><Icon n="plus" s={14} />{x.text}</Chip>)}</div>}
          {steps.length > 0 && <h4>Piccoli passi verso gli obiettivi</h4>}
          {steps.length > 0 && <div class="chips">{steps.slice(0, 8).map(({ g, s, i }) => <Chip color={L.catColor(g.cat)} onClick={() => L.addEntry(date, null, null, { name: s.t, cat: g.cat || 'libera', goalId: g.id, stepIdx: i, note: g.name })}><Icon n="plus" s={14} />{s.t}</Chip>)}</div>}
        </section>
      )}
      <div class="entries">{list.map((e) => <EntryRow e={e} check={false} onOpen={setEdit} />)}</div>
      <button class="btn ghost" onClick={() => setCatOpen(!catOpen)}><Icon n="plus" s={18} /> Aggiungi dal catalogo</button>
      {catOpen && (
        <div class="catalog">
          {L.acts().filter((a) => !a.school && !a.prep).map((a) => (
            <button class="cat-item" onClick={() => addAct(a)}><Block cat={a.cat} size={30} /><span>{a.name}</span><em>{durLabel(a.dur)}</em></button>
          ))}
          <button class="cat-item" onClick={() => { const id = L.addEntry(date, null, null, { name: 'Nuova attività' }); setEdit(db.get(id)); }}><Block cat="libera" size={30} /><span>Attività libera</span><em>scrivi tu</em></button>
        </div>
      )}
      <button class="btn primary" onClick={() => { L.ensureDay(date); setStep(3); }}>Avanti</button>
      <EntrySheet key={edit ? edit.id : "none"} entry={edit} onClose={() => setEdit(null)} quick={false} />
    </div>
  );
}
