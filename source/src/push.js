import { supa, VAPID_PUBLIC } from './supa.js';
import { reminderList } from './logic.js';

const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const permission = () => ('Notification' in window ? Notification.permission : 'unsupported');

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  try { return await navigator.serviceWorker.register('./sw.js', { scope: './' }); } catch (_) { return null; }
}

export async function enablePush(userId) {
  if (!pushSupported()) throw new Error(isStandalone() ? 'Questo dispositivo non supporta le notifiche web.' : 'Prima aggiungi l\'app alla schermata Home e aprila da lì.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifiche non permesse. Puoi attivarle da Impostazioni → Notifiche → Nico Planning.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
  await saveSub(userId, sub);
  return true;
}
async function saveSub(userId, sub) {
  const j = sub.toJSON();
  const { error } = await supa.from('push_subscriptions').upsert({ user_id: userId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, device: navigator.userAgent.slice(0, 120) }, { onConflict: 'user_id,endpoint' });
  if (error) throw new Error(error.message);
}
// true only when this device has a subscription AND the server knows it
export async function hasPush(userId) {
  if (!pushSupported() || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.getRegistration('./'); if (!reg) return false;
  const sub = await reg.pushManager.getSubscription(); if (!sub) return false;
  if (userId && userId !== 'demo') { try { await saveSub(userId, sub); } catch (_) { return false; } }
  return true;
}
export async function serverHasThisDevice() {
  if (!pushSupported()) return false;
  const reg = await navigator.serviceWorker.getRegistration('./'); if (!reg) return false;
  const sub = await reg.pushManager.getSubscription(); if (!sub) return false;
  const { count } = await supa.from('push_subscriptions').select('endpoint', { count: 'exact', head: true }).eq('endpoint', sub.endpoint);
  return !!count;
}
export async function testPush(userId) {
  if (!(await hasPush(userId)) || !(await serverHasThisDevice())) throw new Error('Questo dispositivo non risulta iscritto. Tocca "Riattiva le notifiche" e riprova.');
  const fire = new Date(Date.now() + 60000).toISOString();
  const { error } = await supa.from('reminders').upsert({ user_id: userId, id: 'test:' + Date.now(), fire_at: fire, title: 'Nico Planning', body: 'Le notifiche funzionano.', url: './', day: null, sent_at: null }, { onConflict: 'user_id,id' });
  if (error) throw new Error(error.message);
}

let t = null, last = '';
export function scheduleReminders(userId) { clearTimeout(t); t = setTimeout(() => syncReminders(userId), 1500); }
export async function syncReminders(userId) {
  if (!userId || userId === 'demo' || !navigator.onLine) return;
  const list = reminderList(7);
  const key = JSON.stringify(list.map((r) => [r.id, r.fire_at, r.title, r.body]));
  if (key === last) return;
  const rows = list.map((r) => ({ ...r, user_id: userId, sent_at: null, updated_at: new Date().toISOString() }));
  if (rows.length) { const { error } = await supa.from('reminders').upsert(rows, { onConflict: 'user_id,id' }); if (error) return; }
  let q = supa.from('reminders').delete().eq('user_id', userId).is('sent_at', null).gt('fire_at', new Date().toISOString()).not('id', 'like', 'test:%');
  if (rows.length) q = q.not('id', 'in', '(' + rows.map((r) => '"' + r.id.replace(/"/g, '') + '"').join(',') + ')');
  const { error } = await q;
  if (!error) last = key;
}
