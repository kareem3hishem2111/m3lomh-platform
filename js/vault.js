import { db, auth } from './firebase-config.js?v=2';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc, addDoc, serverTimestamp, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
const $ = s => document.querySelector(s);
const cut = (s, n) => String(s ?? '').slice(0, n);
const h = (tag, a = {}, ...k) => { const e = document.createElement(tag); for (const [n, v] of Object.entries(a)) n === 'class' ? e.className = v : n.startsWith('on') ? e.addEventListener(n.slice(2), v) : e.setAttribute(n, v); k.flat().forEach(c => e.append(c instanceof Node ? c : String(c))); return e; };
const safeUrl = u => { if (!u) return ''; try { const x = new URL(u); if (x.protocol !== 'https:') throw 0; return x.href; } catch { throw new Error('URL must be https://'); } };

if (document.body.dataset.page === 'vault') {
  localStorage.removeItem('m3_lock');
  const KEY = 'm3_lock', lock = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } };
  const S = (n, o) => [n, 'select', o];
  const SCHEMA = {
    tracks: [['title'], ['parent', 'ref', 'main'], ['order', 'num']],
    lessons: [['track', 'ref', 'all'], ['title'], ['body', 'area'], ['video', 'url'], ['paid', 'check'], ['price']],
    materials: [['title'], S('cat', ['ai', 'red', 'blue', 'network', 'it']), S('kind', ['website', 'github', 'app']), ['img', 'url'], ['desc', 'area'], ['details', 'area'], ['usage', 'area'], ['url', 'url'], ['paid', 'check'], ['price'], ['discount', 'num']],
    commands: [['tool', 'tool'], ['cmd', 'area'], ['desc', 'area']],
    promo_codes: [['code'], ['discount', 'num'], ['active', 'check']],
    site_settings: [S('theme', ['matrix', 'obsidian', 'neon', 'stealth'])],
    security_logs: []
  };
  let REF = [], TOOLS = ['Splunk', 'Snort', 'Linux', 'Wireshark'];
  const loadRefs = async () => { try { REF = (await getDocs(collection(db, 'tracks'))).docs.map(d => ({ id: d.id, ...d.data() })); TOOLS = [...new Set([...TOOLS, ...(await getDocs(collection(db, 'commands'))).docs.map(d => d.data().tool).filter(Boolean)])]; } catch { /* keep */ } };
  let cur = 'tracks', editId = null;
  Object.keys(SCHEMA).forEach(k => $('#col').append(h('option', { value: k }, k)));
  $('#col').addEventListener('change', () => { cur = $('#col').value; editId = null; draw(); });

  $('#lf').addEventListener('submit', async e => {
    e.preventDefault(); const L = lock(), now = Date.now();
    if (L.until > now) { $('#lmsg').textContent = `Locked. Wait ${Math.ceil((L.until - now) / 1000)}s`; return; }
    try {
      await signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value);
      localStorage.removeItem(KEY); $('#pw').value = ''; $('#lmsg').textContent = '';
    } catch (err) {
      L.n++; if (L.n >= 5) L.until = now + Math.min(300, 15 * 2 ** (L.n - 5)) * 1000;
      localStorage.setItem(KEY, JSON.stringify(L));
      const code = err?.code || err?.message || 'unknown_error';
      $('#lmsg').textContent = `Error: ${code}` + (L.until > now ? ` — locked ${Math.ceil((L.until - now) / 1000)}s` : '');
    }
  });
  $('#out').addEventListener('click', () => signOut(auth));
  const nz = (v, max = 1e9) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  const moneyOf = it => { const raw = String(it.price ?? ''), num = nz(parseFloat(raw.replace(/[^\d.]/g, ''))), tpl = /[\d.,]+/.test(raw) ? raw.replace(/[\d.,]+/, '{n}') : '{n}'; return { num, d: nz(it.discount, 100), f: n => tpl.replace('{n}', String(Math.round(nz(n) * 100) / 100)) }; };
  async function verifyTool() {
    const box = $('#vf'); box.replaceChildren(); let items = [];
    try { items = [...(await getDocs(collection(db, 'materials'))).docs, ...(await getDocs(collection(db, 'lessons'))).docs].map(d => d.data()).filter(x => x.paid); } catch { /* none */ }
    const sel = h('select', {}, items.map((x, i) => h('option', { value: String(i) }, x.title || '?'))), inp = h('input', { placeholder: 'PROMO', maxlength: '30' }), out = h('pre', {}), b = h('button', { type: 'button' }, 'Verify');
    b.addEventListener('click', async () => {
      const it = items[Number(sel.value)]; if (!it) return; const m = moneyOf(it); let pct = 0, code = '-'; const v = inp.value.trim().toUpperCase();
      if (v) { try { const s = await getDoc(doc(db, 'promo_codes', v)); if (s.exists() && s.data().active) { pct = nz(s.data().discount, 100); code = v; } else code = v + ' (invalid)'; } catch { code = 'error'; } }
      const base = m.num * (1 - m.d / 100); out.textContent = `Item: ${it.title}\nOriginal: ${m.f(m.num)}\nItem discount: ${m.d}%\nPromo: ${code} (${pct}%)\nOfficial final: ${m.f(base * (1 - pct / 100))}`; });
    box.append(h('h3', {}, 'Verify Order / Promo'), h('div', { class: 'row' }, sel, inp, b), out);
  }
  onAuthStateChanged(auth, async u => {
    if (!u) { $('#login').hidden = false; $('#panel').hidden = true; return; }
    try { await getDocs(query(collection(db, 'security_logs'), limit(1))); }
    catch (err) {
      try { await addDoc(collection(db, 'security_logs'), { timestamp: serverTimestamp(), userAgent: cut(navigator.userAgent, 300), source: 'vault', username: cut(u.email, 100), type: 'unauthorized_vault_access' }); } catch { /* ignore */ }
      await signOut(auth);
      $('#lmsg').textContent = `Firestore Error: ${err?.code || 'permission-denied'}`;
      return;
    }
    $('#login').hidden = true; $('#panel').hidden = false; verifyTool(); draw();
  });

  function form(data = {}) {
    const f = $('#ef'); f.replaceChildren(); $('#emsg').textContent = '';
    SCHEMA[cur].forEach(([n, ty, o]) => {
      let el; const v = data[n];
      if (ty === 'area') el = h('textarea', { rows: '3', maxlength: '4000' }); else if (ty === 'lines') el = h('textarea', { rows: '4', placeholder: 'one per line' }); else if (ty === 'select') el = h('select', {}, o.map(x => h('option', { value: x }, x)));
      else if (ty === 'ref') el = h('select', {}, h('option', { value: '' }, ty === 'ref' && o === 'main' ? '(رئيسي)' : '—'), REF.filter(r => o === 'all' || !r.parent).map(r => h('option', { value: r.id }, (r.parent ? '— ' : '') + r.title)));
      else if (ty === 'tool') el = h('input', { type: 'text', list: 'tl', maxlength: '60' });
      else if (ty === 'check') el = h('input', { type: 'checkbox' }); else el = h('input', { type: ty === 'num' ? 'number' : 'text', step: 'any', maxlength: '500' });
      if (ty === 'check') el.checked = !!v; else if (ty === 'lines') el.value = (v || []).join('\n'); else if (v !== undefined) el.value = v;
      if (n === 'code' && editId) el.disabled = true; el.dataset.k = n; el.dataset.t = ty || 'text'; f.append(h('label', {}, n), el); if (ty === 'tool') f.append(h('datalist', { id: 'tl' }, TOOLS.map(x => h('option', { value: x }))));
    });
    f.append(h('p', {}, h('button', { class: 'btn', type: 'submit' }, editId ? 'Update' : 'Save'), ' ', h('button', { type: 'button', onclick: () => { editId = null; form(); } }, 'Clear')));
  }
  $('#ef').addEventListener('submit', async e => {
    e.preventDefault(); const o = {};
    try {
      e.target.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k, ty = el.dataset.t; o[k] = ty === 'check' ? el.checked : ty === 'num' ? Number(el.value || 0) : ty === 'lines' ? el.value.split('\n').map(s => s.trim()).filter(Boolean) : ty === 'url' ? safeUrl(el.value.trim()) : el.value.trim(); });
      let id = editId;
      if (cur === 'promo_codes') { id = String(o.code || editId || '').toUpperCase(); if (!/^[A-Z0-9_-]{2,30}$/.test(id)) throw new Error('Invalid code'); delete o.code; o.discount = Math.min(100, Math.max(0, o.discount)); }
      else if (cur === 'site_settings') id = 'global';
      else if (!id) id = doc(collection(db, cur)).id;
      await setDoc(doc(db, cur, id), o); editId = null; if (cur === 'site_settings') editId = 'global'; draw();
    } catch (err) { $('#emsg').textContent = err.message; }
  });

  async function draw() {
    await loadRefs(); const tb = $('#tbl'); tb.replaceChildren(); $('#emsg').textContent = '';
    if (cur === 'security_logs') {
      $('#ef').replaceChildren();
      const s = await getDocs(query(collection(db, 'security_logs'), orderBy('timestamp', 'desc'), limit(100)));
      tb.append(h('tr', {}, ['time', 'type', 'user', 'tz', 'screen', 'UA', ''].map(x => h('th', {}, x))));
      s.docs.forEach(d => { const x = d.data(); tb.append(h('tr', {}, h('td', {}, x.timestamp?.toDate?.().toISOString() || ''), h('td', {}, x.type || ''), h('td', {}, x.username || ''), h('td', {}, x.timezone || ''), h('td', {}, x.screen || ''), h('td', {}, x.userAgent || ''), h('td', {}, h('button', { type: 'button', onclick: async () => { await deleteDoc(d.ref); draw(); } }, 'Delete')))); });
      return;
    }
    if (cur === 'site_settings') { const s = await getDoc(doc(db, 'site_settings', 'global')); editId = 'global'; form(s.exists() ? s.data() : {}); return; }
    if (!editId) form();
    const s = await getDocs(collection(db, cur));
    s.docs.forEach(d => { const x = d.data(); tb.append(h('tr', {}, h('td', {}, d.id), h('td', {}, x.title || (x.tool ? x.tool + ': ' + String(x.cmd || '').slice(0, 40) : x.discount !== undefined ? x.discount + '%' : '')), h('td', {},
      h('button', { type: 'button', onclick: () => { editId = d.id; form(cur === 'promo_codes' ? { ...x, code: d.id } : x); scrollTo(0, 0); } }, 'Edit'), ' ',
      h('button', { type: 'button', onclick: async () => { if (confirm('Delete?')) { await deleteDoc(d.ref); draw(); } } }, 'Delete')))); });
  }
}
