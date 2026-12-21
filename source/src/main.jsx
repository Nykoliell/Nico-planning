import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './styles.css';
import { supa } from './supa.js';
import * as db from './store.js';
import * as L from './logic.js';
import { seedAll, CATS } from './seed.js';
import { registerSW, scheduleReminders, syncReminders, hasPush } from './push.js';
import { Icon, Sheet, Field, Chip, Seg, useStore, toast } from './ui.jsx';
import { Oggi } from './oggi.jsx';
import { Domani } from './domani.jsx';
import { Settimana } from './settimana.jsx';
import { Crescita } from './crescita.jsx';
import { Persone } from './persone.jsx';
import { Impostazioni } from './impostazioni.jsx';

function Logo({ s = 56 }) {
  return <svg width={s} height={s} viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" rx="230" fill="#141414" /><rect x="246" y="246" width="150" height="532" rx="75" fill="#F4F4F5" /><rect x="628" y="246" width="150" height="532" rx="75" fill="#F4F4F5" /><path d="M341 328L683 696" stroke="#FFD43B" stroke-width="150" stroke-linecap="round" /></svg>;
}

function Login() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('');
    const r = mode === 'in' ? await supa.auth.signInWithPassword({ email, password: pw }) : await supa.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.href.split('#')[0] } });
    if (r.error) setMsg(r.error.message === 'Invalid login credentials' ? 'Email o password non corretti.' : r.error.message === 'Email not confirmed' ? 'Conferma prima la mail che ti è arrivata.' : r.error.message);
    else if (mode === 'up' && !r.data.session) setMsg('Account creato. Apri la mail di conferma, poi torna qui ed entra.');
    setBusy(false);
  };
  return (
    <div class="login">
      <Logo s={84} />
      <h1>Nico Planning</h1>
      <p class="muted">La tua giornata, decisa la sera prima.</p>
      <form onSubmit={go}>
        <Seg value={mode} onChange={setMode} options={[['in', 'Entra'], ['up', 'Crea account']]} />
        <input class="input" type="email" autocomplete="email" placeholder="Email" value={email} onInput={(e) => setEmail(e.target.value)} required />
        <input class="input" type="password" autocomplete={mode === 'in' ? 'current-password' : 'new-password'} placeholder="Password (almeno 6 caratteri)" value={pw} onInput={(e) => setPw(e.target.value)} minLength={6} required />
        <button class="btn primary" disabled={busy}>{mode === 'in' ? 'Entra' : 'Crea account'}</button>
        {msg && <p class="note">{msg}</p>}
      </form>
    </div>
  );
}

function QuickAdd({ open, onClose }) {
  const [f, setF] = useState({ text: '', where: 'inbox', time: '', cat: 'libera' });
  useEffect(() => { if (open) setF({ text: '', where: 'inbox', time: '', cat: 'libera' }); }, [open]);
  const save = () => {
    const t = f.text.trim(); if (!t) return;
    if (f.where === 'inbox') { db.put('inbox', 'inbox:' + L.rid(), { text: t, cat: f.cat, created: new Date().toISOString() }); toast('Messo in Da pianificare'); }
    else { const s = f.where === 'oggi' ? L.today() : L.addD(L.today(), 1); L.addEntry(s, null, f.time || null, { name: t, cat: f.cat }); toast('Aggiunto a ' + f.where); }
    onClose();
  };
  const inbox = db.all('inbox');
  return (
    <Sheet open={open} onClose={onClose} title="Aggiungi">
      <input class="input big-input" autofocus placeholder="Cosa devi fare?" value={f.text} onInput={(e) => setF({ ...f, text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} />
      <Seg value={f.where} onChange={(v) => setF({ ...f, where: v })} options={[['inbox', 'Da pianificare'], ['oggi', 'Oggi'], ['domani', 'Domani']]} />
      {f.where !== 'inbox' && <Field label="Ora (vuota = primo buco libero)"><input class="input" type="time" value={f.time} onInput={(e) => setF({ ...f, time: e.target.value })} /></Field>}
      <Field label="Categoria"><div class="chips">{Object.entries(CATS).map(([k, c]) => <Chip on={f.cat === k} color={c.c} onClick={() => setF({ ...f, cat: k })}>{c.n}</Chip>)}</div></Field>
      <button class="btn primary" onClick={save}>Aggiungi</button>
      {inbox.length > 0 && <>
        <h4 class="mt">Da pianificare ({inbox.length})</h4>
        <div class="list">{inbox.map((x) => <div class="step"><i class="dotc" style={{ background: L.catColor(x.cat) }} /><span>{x.text}</span><button class="icon-btn" aria-label={'Elimina ' + x.text} onClick={() => db.remove(x.id)}><Icon n="trash" s={16} /></button></div>)}</div>
      </>}
    </Sheet>
  );
}

const TABS = [['oggi', 'Oggi', 'today'], ['domani', 'Domani', 'moon'], ['settimana', 'Settimana', 'week'], ['crescita', 'Crescita', 'grow'], ['persone', 'Persone', 'people']];

function Shell({ user }) {
  useStore();
  const [tab, setTab] = useState(() => (location.hash.slice(1) || 'oggi'));
  const [date, setDate] = useState(L.today());
  const [add, setAdd] = useState(false);
  const [t, setT] = useState('');
  useEffect(() => { const h = () => setTab(location.hash.slice(1) || 'oggi'); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  useEffect(() => { let to; const h = (e) => { setT(e.detail); clearTimeout(to); to = setTimeout(() => setT(''), 2200); }; addEventListener('np-toast', h); return () => removeEventListener('np-toast', h); }, []);
  useEffect(() => db.subscribe(() => scheduleReminders(user.id)), [user.id]);
  useEffect(() => { hasPush(user.id); syncReminders(user.id); const i = setInterval(() => syncReminders(user.id), 10 * 60 * 1000); return () => clearInterval(i); }, [user.id]);
  useEffect(() => { // new day while open
    const i = setInterval(() => { if (date < L.today() && tab === 'oggi') setDate(L.today()); }, 60000); return () => clearInterval(i);
  }, [date, tab]);
  const go = (k) => { location.hash = k; setTab(k); window.scrollTo(0, 0); };
  const openDay = (s) => { setDate(s); go('oggi'); };
  let body;
  if (tab === 'domani') body = <Domani go={go} />;
  else if (tab === 'settimana') body = <Settimana openDay={openDay} />;
  else if (tab === 'crescita') body = <Crescita />;
  else if (tab === 'persone') body = <Persone />;
  else if (tab === 'impostazioni') body = <Impostazioni user={user} back={() => go('oggi')} />;
  else body = <Oggi date={date} setDate={setDate} go={go} />;
  return (
    <div class="app">
      {!db.status.online && <div class="offline">Offline · le modifiche restano sul telefono e partono appena torni in rete</div>}
      <main>{body}</main>
      <nav class="tabbar">
        {TABS.map(([k, l, i]) => <button class={tab === k ? 'on' : ''} onClick={() => { if (k === 'oggi') setDate(L.today()); go(k); }} aria-label={l}><Icon n={i} s={22} /><span>{l}</span></button>)}
        <button class="fab" aria-label="Aggiungi" onClick={() => setAdd(true)}><Icon n="plus" s={26} w={2.6} /></button>
      </nav>
      <QuickAdd open={add} onClose={() => setAdd(false)} />
      {t && <div class="toast">{t}</div>}
    </div>
  );
}

function App() {
  const [session, setSession] = useState(undefined);
  const [ready, setReady] = useState(false);
  const demo = import.meta.env.DEV && location.search.includes('demo');
  useEffect(() => {
    if (demo) { setSession({ user: { id: 'demo', email: 'demo@prova' } }); return; }
    supa.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data } = supa.auth.onAuthStateChange((_e, s) => setSession(s || null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setReady(false); return; }
    let alive = true;
    (async () => {
      if (!demo) await db.start(session.user.id);
      if (!alive) return;
      if ((demo || db.status.ready) && !db.get('settings')) db.putMany(seedAll());
      setReady(true);
    })();
    // offline start: show cached data at once
    if (db.get('settings')) setReady(true);
    return () => { alive = false; };
  }, [session && session.user.id]);
  if (session === undefined) return <div class="splash"><Logo s={72} /></div>;
  if (!session) return <Login />;
  if (!ready) return <div class="splash"><Logo s={72} /><p class="muted">Preparo la tua settimana…</p></div>;
  return <Shell user={session.user} />;
}

registerSW();
render(<App />, document.getElementById('app'));
