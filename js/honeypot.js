import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
const $ = s => document.querySelector(s);
const cut = (s, n) => String(s ?? '').slice(0, n);
const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } } };
async function log(type, username) {
  try {
    const d = { timestamp: serverTimestamp(), userAgent: cut(navigator.userAgent, 300), source: 'admin.html', screen: cut(screen.width + 'x' + screen.height, 30), timezone: cut(Intl.DateTimeFormat().resolvedOptions().timeZone, 60), type };
    if (username) d.username = cut(username, 100);
    await addDoc(collection(db, 'security_logs'), d);
  } catch { /* silent */ }
}
if (!ss.get('h_pv')) { ss.set('h_pv', '1'); log('pageview'); }
$('#f').addEventListener('submit', async e => {
  e.preventDefault();
  const u = $('#u').value; $('#p').value = '';
  const n = Number(ss.get('h_la') || 0);
  if (n < 3) { ss.set('h_la', String(n + 1)); await log('login_attempt', u); }
  $('#warn').hidden = false;
});
