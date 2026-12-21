import { useEffect, useState } from 'preact/hooks';
import * as db from './store.js';
import * as L from './logic.js';
import { supa } from './supa.js';
import { enablePush, hasPush, testPush, isStandalone, permission, syncReminders } from './push.js';
import { Icon, Field, Sheet } from './ui.jsx';

export function Impostazioni({ user, back }) {
  const [push, setPush] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);
  const st = L.settings();
  useEffect(() => { hasPush(user.id).then(setPush); }, []);
  const enable = async () => {
    setBusy(true); setMsg('');
    try { await enablePush(user.id); setPush(true); await syncReminders(user.id); setMsg('Notifiche attive su questo dispositivo.'); } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const test = async () => { setBusy(true); try { await testPush(user.id); setMsg('Prova inviata: arriva entro un paio di minuti, anche ad app chiusa.'); } catch (e) { setMsg(e.message); } setBusy(false); };
  const setPrep = (t) => {
    L.setSettings({ prepTime: t });
    const a = L.acts().find((x) => x.prep);
    if (a) for (const s of db.all('slot').filter((x) => x.act === a.id)) db.patch(s.id, { time: t });
  };
  return (
    <div class="screen">
      <header class="top"><div><div class="top-k">Impostazioni</div><h2>Nico Planning</h2></div><div class="top-a"><button class="icon-btn" aria-label="Chiudi impostazioni" onClick={back}><Icon n="x" /></button></div></header>

      {!isStandalone() && (
        <section class="card accent">
          <h3>Installa l'app</h3>
          <ol class="steps-list">
            <li>Apri questa pagina in <b>Safari</b>.</li>
            <li>Tocca <b>Condividi</b> (il quadrato con la freccia).</li>
            <li>Scegli <b>Aggiungi alla schermata Home</b>.</li>
            <li>Lascia attivo <b>Apri come app web</b> e tocca <b>Aggiungi</b>.</li>
            <li>Apri Nico Planning dall'icona: le notifiche si attivano solo da lì.</li>
          </ol>
          <p class="muted small">Sul Mac: in Safari, menu File → Aggiungi al Dock.</p>
        </section>
      )}

      <section class="card">
        <h3>Notifiche</h3>
        <p class="muted">{push ? 'Attive su questo dispositivo. Arrivano anche con l\'app chiusa.' : permission() === 'denied' ? 'Bloccate: riattivale da Impostazioni → Notifiche → Nico Planning.' : 'Un avviso per ogni attività, i turni il giorno prima e un\'ora prima. Niente avvisi durante le lezioni né dopo le 23.'}</p>
        <div class="row gap">
          <button class={'btn' + (push ? '' : ' primary')} disabled={busy} onClick={enable}><Icon n="bell" s={18} /> {push ? 'Riattiva le notifiche' : 'Attiva le notifiche'}</button>
          {push && <button class="btn" disabled={busy} onClick={test}>Invia una prova</button>}
        </div>
        {msg && <p class="note">{msg}</p>}
      </section>

      <section class="card">
        <h3>Ritmo</h3>
        <div class="grid2">
          <Field label="Prepara domani alle"><input class="input" type="time" value={st.prepTime} onInput={(e) => e.target.value && setPrep(e.target.value)} /></Field>
          <Field label="Niente avvisi dopo le"><input class="input" type="time" value={st.quietAfter || '23:00'} onInput={(e) => e.target.value && L.setSettings({ quietAfter: e.target.value })} /></Field>
        </div>
      </section>

      <section class="card">
        <h3>Meno distrazioni</h3>
        <p class="muted">Un'app non può bloccarne altre su iPhone. Puoi farlo con Tempo di utilizzo.</p>
        <button class="btn" onClick={() => setGuide(true)}><Icon n="lock" s={18} /> Come impostarlo</button>
      </section>

      <section class="card">
        <h3>Account e dati</h3>
        <p class="muted small">Versione 2.0.3</p>
        <p class="muted">{user.email}</p>
        <p class="muted small"><Icon n="sync" s={14} /> {db.status.online ? (db.pending() ? db.pending() + ' modifiche da sincronizzare' : 'Sincronizzato con gli altri dispositivi') : 'Offline: le modifiche partono appena torni in rete'}</p>
        {db.status.error && <p class="note">Errore di sincronizzazione: {db.status.error}</p>}
        <div class="row gap">
          <button class="btn" onClick={() => { db.flush().then(db.pull); }}>Sincronizza ora</button>
          <button class="btn ghost danger" onClick={async () => { db.stop(); db.wipeLocal(); await supa.auth.signOut(); }}><Icon n="logout" s={18} /> Esci</button>
        </div>
      </section>

      <Sheet open={guide} onClose={() => setGuide(false)} title="Tempo di utilizzo">
        <ol class="steps-list">
          <li>Apri <b>Impostazioni</b> → <b>Tempo di utilizzo</b> e attivalo.</li>
          <li><b>Limitazioni app</b> → <b>Aggiungi limitazione</b>: scegli social e giochi, per esempio 30 minuti al giorno.</li>
          <li><b>Tempo di inattività</b>: per esempio dalle 23:15 alle 6:40, così dopo Prepara domani il telefono si ferma.</li>
          <li><b>Sempre consentite</b>: aggiungi Telefono, Messaggi, Bibbia e Nico Planning.</li>
          <li>Se vuoi più fermezza, imposta un <b>codice</b> e fallo scegliere a Sefora o a un amico.</li>
        </ol>
      </Sheet>
    </div>
  );
}
