import { useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { GROUPS } from './seed.js';
import { Icon, Sheet, Field, Chip, toast } from './ui.jsx';

function PersonSheet({ p, onClose }) {
  const [f, setF] = useState(p);
  if (!p) return null;
  const save = () => { if (!f.name.trim()) return; db.put('person', p.id || 'person:' + L.rid(), { name: f.name.trim(), group: f.group, note: f.note || '', last: f.last || null }); onClose(); };
  return (
    <Sheet open={!!p} onClose={onClose} title={p.id ? p.name : 'Nuova persona'}>
      <Field label="Nome"><input class="input" value={f.name} onInput={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Gruppo"><div class="chips">{Object.entries(GROUPS).map(([k, n]) => <Chip on={f.group === k} onClick={() => setF({ ...f, group: k })}>{n}</Chip>)}</div></Field>
      <Field label="Note"><textarea class="input" rows="3" value={f.note || ''} placeholder="Cose da ricordare: un esame, un compleanno, una preghiera" onInput={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <button class="btn primary" onClick={save}>Salva</button>
      {p.id && <div class="row gap">
        <button class="btn ghost" onClick={() => { L.wroteTo({ ...p }, L.today()); onClose(); toast('Segnato: hai sentito ' + p.name); }}><Icon n="check" s={18} /> Sentito oggi</button>
        <button class="btn ghost danger" onClick={() => { db.remove(p.id); onClose(); }}><Icon n="trash" s={18} /> Elimina</button>
      </div>}
    </Sheet>
  );
}

export function Persone() {
  const [edit, setEdit] = useState(null);
  const today = L.today();
  const d = L.dayRec(today), wrote = new Set((d && d.wrote) || []);
  const sg = L.suggestions(today);
  const all = L.people();
  return (
    <div class="screen">
      <header class="top"><div><div class="top-k">Persone</div><h2>Relazioni</h2></div><div class="top-a"><button class="pill soft" onClick={() => setEdit({ name: '', group: 'amici', note: '' })}><Icon n="plus" s={14} /> Persona</button></div></header>
      <section class="hero pink">
        <div class="hero-k">Oggi scrivi a</div>
        <h1 class="hero-t">{sg.length ? sg.map((p) => p.name).join(', ') : 'Aggiungi qualcuno'}</h1>
        <div class="hero-m">{wrote.size} sentite oggi · scelte tra chi non senti da più tempo</div>
        {sg.length > 0 && <div class="chips">{sg.map((p) => <Chip on={wrote.has(p.id)} onClick={() => !wrote.has(p.id) && L.wroteTo(p, today)}>{wrote.has(p.id) ? <Icon n="check" s={14} w={3} /> : null}{wrote.has(p.id) ? 'Fatto' : 'Ho scritto a ' + p.name}</Chip>)}</div>}
      </section>
      {Object.entries(GROUPS).map(([g, n]) => {
        const ps = all.filter((p) => p.group === g);
        if (!ps.length) return null;
        return (
          <section>
            <div class="sec-h"><h3>{n}</h3></div>
            <div class="list">{ps.map((p) => (
              <div class="person">
                <button class="person-m" onClick={() => setEdit(p)}><div class="avatar">{p.name.slice(0, 2)}</div><div><b>{p.name}</b><span>{L.ago(p.last)}{p.note ? ' · ' + p.note.split('\n')[0].slice(0, 40) : ''}</span></div></button>
                <button class={'tick' + (wrote.has(p.id) ? ' on' : '')} aria-label={(wrote.has(p.id) ? 'Sentito oggi: ' : 'Segna sentito: ') + p.name} onClick={() => !wrote.has(p.id) && L.wroteTo(p, today)}>{wrote.has(p.id) && <Icon n="check" s={18} w={3} />}</button>
              </div>
            ))}</div>
          </section>
        );
      })}
      {all.length < 3 && <p class="muted">Aggiungi amici, famiglia e chi segui in chiesa: ogni giorno l'app te ne propone 2–3 da sentire.</p>}
      <PersonSheet key={edit ? edit.id || 'new' : 'none'} p={edit} onClose={() => setEdit(null)} />
    </div>
  );
}
