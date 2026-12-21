import { useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { Icon, EntryRow, EntrySheet, Sheet, useClock, durLabel, Chip, toast } from './ui.jsx';

function inMin(m) { if (m < 60) return 'tra ' + m + ' min'; const h = Math.floor(m / 60), r = m % 60; return 'tra ' + h + ' h' + (r ? ' ' + r : ''); }

export function Hero({ date, list, now }) {
  const isToday = date === L.today();
  const todo = list.filter((e) => e.status === 'todo');
  const done = list.length - todo.length;
  let kicker, title, meta;
  if (isToday) {
    const live = todo.find((e) => now >= L.mins(e.time) && now < L.mins(e.time) + (e.dur || 30));
    const next = todo.find((e) => L.mins(e.time) > now);
    if (live) { kicker = 'Adesso'; title = live.name; meta = 'fino alle ' + L.hm(L.mins(live.time) + (live.dur || 30)); }
    else if (next) { kicker = inMin(L.mins(next.time) - now); title = next.name; meta = 'alle ' + next.time; }
    else if (todo.length) { kicker = 'Rimaste aperte'; title = todo.length === 1 ? todo[0].name : todo.length + ' attività'; meta = 'spostale o chiudile'; }
    else { kicker = 'Giornata'; title = list.length ? 'Tutto fatto' : 'Nessun impegno'; meta = 'prepara domani quando vuoi'; }
  } else {
    const first = list[0];
    kicker = L.cap(L.GG[L.dow(date)]); title = list.length + (list.length === 1 ? ' attività' : ' attività');
    meta = first ? 'si parte alle ' + first.time + ' · ' + first.name : 'giornata libera';
  }
  return (
    <section class="hero">
      <div class="hero-k">{kicker}</div>
      <h1 class="hero-t">{title}</h1>
      <div class="hero-m">{meta}</div>
      <div class="hero-p">
        <div class="hero-bars">{list.map((e) => <i class={e.status === 'done' ? 'on' : ''} />)}</div>
        <span>{done} di {list.length}</span>
      </div>
    </section>
  );
}

function WeekChips({ date }) {
  const ws = L.weekStart(date);
  const goals = L.acts().filter((a) => a.goalWeek).sort((a, b) => b.goalWeek - a.goalWeek);
  return (
    <div class="wchips">
      {goals.map((a) => { const c = L.weekCount(a.id, ws), ok = c >= a.goalWeek; return <div class={'wchip' + (ok ? ' ok' : '')}><i style={{ background: L.catColor(a.cat) }} /><span>{a.name.split(' ')[0]}</span><b>{c}/{a.goalWeek}</b></div>; })}
      <div class={'wchip' + (L.peopleWeek(ws) >= 7 ? ' ok' : '')}><i style={{ background: L.catColor('relazioni') }} /><span>Persone</span><b>{L.peopleWeek(ws)}/7</b></div>
    </div>
  );
}

function PeopleInline({ date }) {
  const d = L.dayRec(date), wrote = new Set((d && d.wrote) || []);
  const sg = L.suggestions(date);
  if (!sg.length) return <div class="inline-note">Aggiungi persone nella scheda Persone per avere i suggerimenti.</div>;
  return <div class="inline-people">{sg.map((p) => <Chip on={wrote.has(p.id)} onClick={() => !wrote.has(p.id) && L.wroteTo(p, date)}>{wrote.has(p.id) && <Icon n="check" s={14} w={3} />}{p.name}</Chip>)}</div>;
}

export function TypeSheet({ date, open, onClose }) {
  const pick = (t) => { if (t === 'copia') L.copyDay(L.addD(date, -1), date); else L.rebuildDay(date, t); onClose(); toast('Giornata aggiornata'); };
  const opts = [['scuola', 'Giorno di scuola', 'lezioni, conservatorio, percussioni'], ['libero', 'Senza scuola', 'il piano base senza lezioni'], ['domenica', 'Domenica di turno', 'come la domenica: devozionale presto, worship'], ['copia', 'Copia il giorno prima', 'stesse attività, da rifare'], ['vuoto', 'Giornata libera', 'solo i turni, il resto lo aggiungi tu']];
  return (
    <Sheet open={open} onClose={onClose} title="Che giornata è?">
      <p class="muted">Le attività aggiunte a mano restano. Le altre vengono rifatte dal modello.</p>
      <div class="list">{opts.map(([k, t, s]) => <button class="pick" onClick={() => pick(k)}><b>{t}</b><span>{s}</span><Icon n="right" s={18} /></button>)}</div>
    </Sheet>
  );
}

export function Oggi({ date, setDate, go }) {
  const t = useClock();
  const now = L.nowMin();
  const [edit, setEdit] = useState(null);
  const [typeOpen, setTypeOpen] = useState(false);
  const list = L.entries(date);
  const d = L.dayRec(date);
  const type = d ? d.type : L.defaultType(date);
  const isToday = date === L.today();
  const open = list.filter((e) => e.status === 'todo' && e.source !== 'shift' && L.mins(e.time) + (e.dur || 30) <= now);
  const tom = L.dayRec(L.addD(L.today(), 1));
  const st = L.settings();
  const showPrep = isToday && !(tom && tom.prepared) && now >= L.mins(st.prepTime || '23:00') - 120;
  const showClose = isToday && (now >= 21 * 60 || (list.length && list.every((e) => e.status === 'done'))) && !(d && d.closed);
  const moveOpen = () => { for (const e of open) L.moveEntry(e, L.addD(date, 1), e.time); toast(open.length + ' spostate a domani'); };
  return (
    <div class="screen">
      <header class="top">
        <div>
          <div class="top-k">{isToday ? 'Oggi' : date === L.addD(L.today(), 1) ? 'Domani' : date < L.today() ? 'Passato' : 'Prossimamente'}</div>
          <h2>{L.cap(L.fmtLong(date))}</h2>
        </div>
        <div class="top-a">
          <button class="icon-btn" aria-label="Giorno prima" onClick={() => setDate(L.addD(date, -1))}><Icon n="left" /></button>
          {!isToday && <button class="pill" onClick={() => setDate(L.today())}>Oggi</button>}
          <button class="icon-btn" aria-label="Giorno dopo" onClick={() => setDate(L.addD(date, 1))}><Icon n="right" /></button>
          <button class="icon-btn" aria-label="Impostazioni" onClick={() => go('impostazioni')}><Icon n="gear" /></button>
        </div>
      </header>
      <Hero date={date} list={list} now={now} />
      <WeekChips date={date} />
      {showPrep && (
        <button class="cta" onClick={() => go('domani')}><Icon n="moon" /><div><b>Prepara domani</b><span>{L.cap(L.GG[L.dow(L.addD(date, 1))])}: scegli cosa fai, ci vogliono due minuti</span></div><Icon n="arrow" /></button>
      )}
      <div class="sec-h">
        <h3>La giornata</h3>
        <button class="pill soft" onClick={() => setTypeOpen(true)}>{L.TYPES[type] || 'Giornata'}{!(d && d.prepared) && date > L.today() ? ' · bozza' : ''}</button>
      </div>
      {!list.length && <div class="empty"><p>Nessuna attività. Usa il + per aggiungerne una.</p></div>}
      <div class="entries">
        {list.map((e) => {
          const a = e.act && L.act(e.act);
          return (
            <div>
              <EntryRow e={e} now={isToday ? now : null} onOpen={setEdit} />
              {a && a.people && date >= L.today() && <PeopleInline date={date} />}
            </div>
          );
        })}
      </div>
      {showClose && (
        <section class="card close">
          <h3>Chiudi la giornata</h3>
          {open.length ? <p>{open.length === 1 ? 'Una attività è rimasta aperta.' : open.length + ' attività sono rimaste aperte.'} Le porti a domani?</p> : <p>Hai fatto tutto quello che avevi in programma.</p>}
          <div class="row gap">
            {open.length > 0 && <button class="btn" onClick={moveOpen}>Sposta a domani</button>}
            <button class="btn primary" onClick={() => { L.ensureDay(date); db.patch('day:' + date, { closed: true }); go('domani'); }}>Prepara domani</button>
          </div>
        </section>
      )}
      <EntrySheet key={edit ? edit.id : "none"} entry={edit} onClose={() => setEdit(null)} />
      <TypeSheet date={date} open={typeOpen} onClose={() => setTypeOpen(false)} />
    </div>
  );
}
