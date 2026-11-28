import { db, auth } from './firebase-config.js?v=2';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc, addDoc, serverTimestamp, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const $ = s => document.querySelector(s);
const cut = (s, n) => String(s ?? '').slice(0, n);
const h = (tag, a = {}, ...k) => {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(a)) {
    n === 'class' ? (e.className = v) : n.startsWith('on') ? e.addEventListener(n.slice(2), v) : e.setAttribute(n, v);
  }
  k.flat().forEach(c => e.append(c instanceof Node ? c : String(c)));
  return e;
};
const safeUrl = u => {
  if (!u) return '';
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') throw 0;
    return x.href;
  } catch {
    throw new Error('الرابط لازم يبدأ بـ https://');
  }
};

if (document.body.dataset.page === 'vault') {
  localStorage.removeItem('m3_lock');

  // زرار إظهار وإخفاء الباسورد
  const togglePw = $('#togglePw');
  if (togglePw) {
    togglePw.addEventListener('click', () => {
      const pw = $('#pw');
      pw.type = pw.type === 'password' ? 'text' : 'password';
    });
  }

  // زرار إظهار وإخفاء حاسبة الخصم
  const toggleVf = $('#toggleVf');
  if (toggleVf) {
    toggleVf.addEventListener('click', () => {
      const box = $('#vf');
      box.hidden = !box.hidden;
      if (!box.hidden) box.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const KEY = 'm3_lock';
  const lock = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || { n: 0, until: 0 }; }
    catch { return { n: 0, until: 0 }; }
  };

  const S = (n, o) => [n, 'select', o];
  const SCHEMA = {
    tracks: [['title'], ['parent', 'ref', 'main'], ['order', 'num']],
    lessons: [['title'], ['track', 'ref', 'all'], ['video', 'url'], ['price'], ['paid', 'check'], ['body', 'area']],
    materials: [['title'], S('cat', ['blue', 'red', 'network', 'ai', 'it']), S('kind', ['website', 'github', 'app']), ['url', 'url'], ['img', 'url'], ['price'], ['discount', 'num'], ['paid', 'check'], ['desc', 'area'], ['details', 'area'], ['usage', 'area']],
    commands: [['tool', 'tool'], ['cmd', 'area'], ['desc', 'area']],
    promo_codes: [['code'], ['discount', 'num'], ['active', 'check']],
    site_settings: [S('theme', ['matrix', 'obsidian', 'neon', 'stealth'])],
    security_logs: []
  };

  const SECTIONS = {
    tracks: { icon: '🧭', title: 'المسارات التعليمية', desc: 'أنشئ المسارات الرئيسية والفرعية (مثل: Blue Team, Network+, Red Team)' },
    lessons: { icon: '📚', title: 'الدروس والمحاضرات', desc: 'أضف الدروس والشروحات وروابط الفيديو واربطها بالمسارات' },
    materials: { icon: '🛠️', title: 'الأدوات والمصادر', desc: 'مكتبة الأدوات والمواقع ومستودعات GitHub المصنفة حسب المجال' },
    commands: { icon: '⌨️', title: 'أوامر الأدوات', desc: 'أهم أوامر أدوات الفحص والتحليل (Splunk, Wireshark, Nmap, Linux)' },
    promo_codes: { icon: '🎟️', title: 'أكواد الخصم', desc: 'إنشاء وتفعيل أكواد الخصم للكورسات والأدوات المدفوعة' },
    site_settings: { icon: '🎨', title: 'إعدادات الموقع', desc: 'التحكم في ثيم الألوان العام للمنصة' },
    security_logs: { icon: '🛡️', title: 'سجل محاولات الاختراق', desc: 'مراقبة محاولات الدخول على صفحة الأدمن الوهمية أو غير المصرح بها' }
  };

  const FIELD_NAMES = {
    title: 'العنوان',
    parent: 'المسار الرئيسي التابع له',
    order: 'ترتيب الظهور (رقم)',
    track: 'المسار التابع له',
    body: 'محتوى الدرس / الشرح الكامل',
    video: 'رابط الفيديو (https://)',
    paid: 'محتوى مدفوع (علّم صح لو مدفوع)',
    price: 'السعر (مثال: 150 EGP)',
    cat: 'التصنيف / المجال',
    kind: 'نوع المصدر',
    img: 'رابط صورة الغلاف (https://)',
    desc: 'وصف مختصر',
    details: 'التفاصيل والمميزات الكاملة',
    usage: 'طريقة التشغيل والاستخدام',
    url: 'رابط الموقع أو الأداة (https://)',
    discount: 'نسبة الخصم (%)',
    tool: 'اسم الأداة (Splunk, Nmap, Wireshark...)',
    cmd: 'الأمر (Command)',
    code: 'كود الخصم (إنجليزي وأرقام بدون مسافات)',
    active: 'تفعيل الكود الآن',
    theme: 'ثيم ألوان الموقع'
  };

  const HINTS = {
    title: 'اكتب العنوان بوضوح...',
    order: '1',
    body: 'اكتب شرح الدرس بالتفصيل...',
    video: 'https://...',
    price: '150 EGP',
    img: 'https://...',
    desc: 'وصف مختصر في سطر أو سطرين...',
    details: 'شرح تفصيلي للمميزات...',
    usage: 'خطوات التشغيل أو الاستخدام...',
    url: 'https://...',
    discount: '0',
    tool: 'Splunk',
    cmd: 'اكتب الأمر هنا...',
    code: 'CYBER20'
  };

  const OPT_NAMES = {
    blue: 'الفريق الأزرق (Blue Team)',
    red: 'الفريق الأحمر (Red Team)',
    network: 'الشبكات (Network)',
    ai: 'الذكاء الاصطناعي (AI)',
    it: 'تقنية المعلومات (IT)',
    website: 'موقع إلكتروني (Website)',
    github: 'مستودع جيت هاب (GitHub)',
    app: 'تطبيق / برنامج (App)',
    matrix: 'ماتريكس أخضر (Matrix)',
    obsidian: 'أسود داكن (Obsidian)',
    neon: 'نيون سايبر (Neon)',
    stealth: 'شبح هادئ (Stealth)'
  };

  let REF = [], TOOLS = ['Splunk', 'Snort', 'Linux', 'Wireshark', 'Nmap', 'Burp Suite'];
  let COUNTS = { tracks: 0, lessons: 0, materials: 0, commands: 0, promo_codes: 0, security_logs: 0 };
  let cur = 'tracks', editId = null, currentRows = [];

  const loadMeta = async () => {
    try {
      const [tr, le, ma, co, pr, sl] = await Promise.all([
        getDocs(collection(db, 'tracks')),
        getDocs(collection(db, 'lessons')),
        getDocs(collection(db, 'materials')),
        getDocs(collection(db, 'commands')),
        getDocs(collection(db, 'promo_codes')),
        getDocs(query(collection(db, 'security_logs'), limit(100)))
      ]);
      REF = tr.docs.map(d => ({ id: d.id, ...d.data() }));
      TOOLS = [...new Set([...TOOLS, ...co.docs.map(d => d.data().tool).filter(Boolean)])];
      COUNTS = {
        tracks: tr.size,
        lessons: le.size,
        materials: ma.size,
        commands: co.size,
        promo_codes: pr.size,
        security_logs: sl.size
      };
    } catch { /* keep */ }
  };

  function renderNav() {
    const nav = $('#nav');
    if (!nav) return;
    nav.replaceChildren();
    Object.keys(SECTIONS).forEach(k => {
      const info = SECTIONS[k];
      const hasCount = k !== 'site_settings';
      const btn = h('button', {
        type: 'button',
        class: 'nav-btn' + (cur === k ? ' active' : ''),
        onclick: () => { cur = k; editId = null; $('#searchBox').value = ''; draw(); }
      },
        h('span', {}, `${info.icon} ${info.title}`),
        hasCount ? h('span', { class: 'count-pill' }, String(COUNTS[k] ?? 0)) : ''
      );
      nav.append(btn);
    });
  }

  function renderStats() {
    const st = $('#stats');
    if (!st) return;
    st.replaceChildren();
    const items = [
      ['المسارات التعليمية', COUNTS.tracks],
      ['الدروس والمحاضرات', COUNTS.lessons],
      ['الأدوات والمصادر', COUNTS.materials],
      ['أوامر الأدوات', COUNTS.commands]
    ];
    items.forEach(([label, val]) => {
      st.append(h('div', { class: 'stat-card' }, h('span', {}, label), h('strong', {}, String(val))));
    });
  }

  $('#searchBox').addEventListener('input', () => renderTableRows());

  $('#lf').addEventListener('submit', async e => {
    e.preventDefault();
    const L = lock(), now = Date.now();
    if (L.until > now) {
      $('#lmsg').textContent = `تم القفل مؤقتاً. انتظر ${Math.ceil((L.until - now) / 1000)} ثانية`;
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value);
      localStorage.removeItem(KEY);
      $('#pw').value = '';
      $('#lmsg').textContent = '';
    } catch (err) {
      L.n++;
      if (L.n >= 5) L.until = now + Math.min(300, 15 * 2 ** (L.n - 5)) * 1000;
      localStorage.setItem(KEY, JSON.stringify(L));
      const code = err?.code || err?.message || 'unknown_error';
      $('#lmsg').textContent = `فشل الدخول: ${code}` + (L.until > now ? ` — مقفول ${Math.ceil((L.until - now) / 1000)} ثانية` : '');
    }
  });

  $('#out').addEventListener('click', () => signOut(auth));

  const nz = (v, max = 1e9) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  const moneyOf = it => {
    const raw = String(it.price ?? '');
    const num = nz(parseFloat(raw.replace(/[^\d.]/g, '')));
    const tpl = /[\d.,]+/.test(raw) ? raw.replace(/[\d.,]+/, '{n}') : '{n}';
    return { num, d: nz(it.discount, 100), f: n => tpl.replace('{n}', String(Math.round(nz(n) * 100) / 100)) };
  };

  async function verifyTool() {
    const box = $('#vf');
    box.replaceChildren();
    let items = [];
    try {
      items = [...(await getDocs(collection(db, 'materials'))).docs, ...(await getDocs(collection(db, 'lessons'))).docs]
        .map(d => d.data())
        .filter(x => x.paid);
    } catch { /* none */ }

    const sel = h('select', {}, items.length
      ? items.map((x, i) => h('option', { value: String(i) }, x.title || '?'))
      : [h('option', { value: '' }, '(لا توجد عناصر مدفوعة حالياً)')]
    );
    const inp = h('input', { placeholder: 'اكتب كود الخصم (PROMO)', maxlength: '30', dir: 'ltr' });
    const out = h('pre', {}, 'اختر عنصراً مدفوعاً واضغط "احسب السعر" للمعاينة...');
    const b = h('button', { type: 'button', class: 'btn' }, 'احسب السعر');
    const closeBtn = h('button', { type: 'button', class: 'btn-ghost', onclick: () => { box.hidden = true; } }, 'إغلاق ✕');

    b.addEventListener('click', async () => {
      if (!items.length) { out.textContent = 'لا توجد دروس أو أدوات مدفوعة لحساب سعرها حالياً.'; return; }
      const it = items[Number(sel.value)];
      if (!it) return;
      const m = moneyOf(it);
      let pct = 0, code = 'بدون كود';
      const v = inp.value.trim().toUpperCase();
      if (v) {
        try {
          const s = await getDoc(doc(db, 'promo_codes', v));
          if (s.exists() && s.data().active) { pct = nz(s.data().discount, 100); code = v; }
          else code = v + ' (غير صالح أو غير مفعّل)';
        } catch { code = 'خطأ في التحقق'; }
      }
      const base = m.num * (1 - m.d / 100);
      out.textContent = `العنصر: ${it.title}\nالسعر الأصلي: ${m.f(m.num)}\nخصم العنصر: ${m.d}%\nكود الخصم: ${code} (${pct}%)\nالسعر النهائي الرسمي: ${m.f(base * (1 - pct / 100))}`;
    });

    box.append(
      h('div', { class: 'card-header' }, h('h3', {}, '🧮 حاسبة الطلبات وتجربة أكواد الخصم'), closeBtn),
      h('div', { class: 'vf-row' }, sel, inp, b),
      out
    );
  }

  onAuthStateChanged(auth, async u => {
    if (!u) { $('#login').hidden = false; $('#panel').hidden = true; return; }
    try {
      await getDocs(query(collection(db, 'security_logs'), limit(1)));
    } catch (err) {
      try {
        await addDoc(collection(db, 'security_logs'), {
          timestamp: serverTimestamp(),
          userAgent: cut(navigator.userAgent, 300),
          source: 'vault',
          username: cut(u.email, 100),
          type: 'unauthorized_vault_access'
        });
      } catch { /* ignore */ }
      await signOut(auth);
      $('#lmsg').textContent = `خطأ في صلاحيات قاعدة البيانات: ${err?.code || 'permission-denied'}`;
      return;
    }
    $('#login').hidden = true;
    $('#panel').hidden = false;
    verifyTool();
    draw();
  });

  function showStatus(msg, ok = false) {
    const el = $('#emsg');
    if (!el) return;
    el.style.color = ok ? 'var(--success)' : 'var(--danger)';
    el.textContent = msg;
  }

  function form(data = {}) {
    const f = $('#ef');
    f.replaceChildren();
    $('#formTitle').textContent = editId && cur !== 'site_settings' ? '✏️ تعديل العنصر المحدد' : cur === 'site_settings' ? '🎨 تخصيص إعدادات الموقع' : '➕ إضافة عنصر جديد';

    SCHEMA[cur].forEach(([n, ty, o]) => {
      let el;
      const v = data[n];
      const ph = HINTS[n] || '';
      const isFull = ty === 'area' || ty === 'lines' || n === 'title' || n === 'body';

      if (ty === 'area') el = h('textarea', { rows: '3', maxlength: '4000', placeholder: ph });
      else if (ty === 'lines') el = h('textarea', { rows: '4', placeholder: 'سطر واحد لكل عنصر' });
      else if (ty === 'select') el = h('select', {}, o.map(x => h('option', { value: x }, OPT_NAMES[x] || x)));
      else if (ty === 'ref') el = h('select', {}, h('option', { value: '' }, o === 'main' ? '(مسار رئيسي)' : '— اختر المسار —'), REF.filter(r => o === 'all' || !r.parent).map(r => h('option', { value: r.id }, (r.parent ? '— ' : '') + r.title)));
      else if (ty === 'tool') el = h('input', { type: 'text', list: 'tl', maxlength: '60', placeholder: ph, dir: 'ltr' });
      else if (ty === 'check') el = h('input', { type: 'checkbox' });
      else el = h('input', { type: ty === 'num' ? 'number' : 'text', step: 'any', maxlength: '500', placeholder: ph, dir: (ty === 'url' || n === 'code') ? 'ltr' : 'auto' });

      if (ty === 'check') el.checked = !!v;
      else if (ty === 'lines') el.value = (v || []).join('\n');
      else if (v !== undefined) el.value = v;

      if (n === 'code' && editId) el.disabled = true;
      el.dataset.k = n;
      el.dataset.t = ty || 'text';

      if (ty === 'check') {
        f.append(h('label', { class: 'field-group check-card' }, el, h('span', {}, FIELD_NAMES[n] || n)));
      } else {
        const grp = h('div', { class: 'field-group' + (isFull ? ' full' : '') }, h('label', {}, FIELD_NAMES[n] || n), el);
        if (ty === 'tool') grp.append(h('datalist', { id: 'tl' }, TOOLS.map(x => h('option', { value: x }))));
        f.append(grp);
      }
    });

    f.append(h('div', { class: 'form-actions' },
      h('button', { class: 'btn', type: 'submit' }, editId ? '💾 حفظ التعديلات' : '➕ إضافة وحفظ'),
      cur !== 'site_settings' ? h('button', { type: 'button', class: 'btn-ghost', onclick: () => { editId = null; showStatus(''); form(); } }, 'إلغاء / تفريغ') : ''
    ));
  }

  $('#ef').addEventListener('submit', async e => {
    e.preventDefault();
    const o = {};
    try {
      e.target.querySelectorAll('[data-k]').forEach(el => {
        const k = el.dataset.k, ty = el.dataset.t;
        o[k] = ty === 'check' ? el.checked
          : ty === 'num' ? Number(el.value || 0)
          : ty === 'lines' ? el.value.split('\n').map(s => s.trim()).filter(Boolean)
          : ty === 'url' ? safeUrl(el.value.trim())
          : el.value.trim();
      });
      let id = editId;
      if (cur === 'promo_codes') {
        id = String(o.code || editId || '').toUpperCase();
        if (!/^[A-Z0-9_-]{2,30}$/.test(id)) throw new Error('كود الخصم لازم يكون حروف إنجليزي أو أرقام (من 2 لـ 30 حرف)');
        delete o.code;
        o.discount = Math.min(100, Math.max(0, o.discount));
      } else if (cur === 'site_settings') {
        id = 'global';
      } else if (!id) {
        id = doc(collection(db, cur)).id;
      }
      await setDoc(doc(db, cur, id), o);
      editId = null;
      if (cur === 'site_settings') editId = 'global';
      await draw();
      verifyTool();
      showStatus('تم الحفظ في قاعدة البيانات بنجاح ✓', true);
    } catch (err) {
      showStatus(err.message, false);
    }
  });

  function renderTableRows() {
    const tb = $('#tbl');
    tb.replaceChildren();
    const q = ($('#searchBox').value || '').trim().toLowerCase();

    if (cur === 'security_logs') {
      tb.append(h('tr', {}, ['التوقيت', 'نوع المحاولة', 'المستخدم', 'المنطقة', 'الشاشة', 'المتصفح', 'إجراء'].map(x => h('th', {}, x))));
      const filtered = currentRows.filter(d => !q || JSON.stringify(d.data).toLowerCase().includes(q));
      if (!filtered.length) {
        tb.append(h('tr', {}, h('td', { colspan: '7', style: 'text-align:center;color:var(--muted);' }, 'لا توجد سجلات مطابقة')));
        return;
      }
      filtered.forEach(({ ref, data: x }) => {
        tb.append(h('tr', {},
          h('td', {}, x.timestamp?.toDate?.().toLocaleString('ar-EG') || '—'),
          h('td', {}, h('span', { class: 'badge off' }, x.type || 'alert')),
          h('td', {}, x.username || '—'),
          h('td', {}, x.timezone || '—'),
          h('td', {}, x.screen || '—'),
          h('td', { style: 'max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' }, x.userAgent || '—'),
          h('td', {}, h('button', { type: 'button', class: 'btn-sm del', onclick: async () => { await deleteDoc(ref); draw(); } }, 'حذف'))
        ));
      });
      return;
    }

    tb.append(h('tr', {}, ['العنصر / العنوان', 'التصنيف والحالة', 'التحكم'].map(x => h('th', {}, x))));
    const filtered = currentRows.filter(d => !q || d.id.toLowerCase().includes(q) || JSON.stringify(d.data).toLowerCase().includes(q));
    if (!filtered.length) {
      tb.append(h('tr', {}, h('td', { colspan: '3', style: 'text-align:center;color:var(--muted);' }, 'لا توجد بيانات مضافة في هذا القسم بعد')));
      return;
    }

    filtered.forEach(({ id, ref, data: x }) => {
      const titleText = x.title || (x.tool ? `${x.tool}: ${String(x.cmd || '').slice(0, 50)}` : id);
      const badges = [];
      if (cur === 'tracks') {
        const p = REF.find(r => r.id === x.parent);
        badges.push(h('span', { class: 'badge' }, p ? `فرعي من: ${p.title}` : 'مسار رئيسي'));
        badges.push(h('span', { class: 'badge' }, `ترتيب: ${x.order ?? 0}`));
      } else if (cur === 'lessons') {
        const t = REF.find(r => r.id === x.track);
        if (t) badges.push(h('span', { class: 'badge' }, t.title));
        badges.push(h('span', { class: 'badge ' + (x.paid ? 'paid' : 'free') }, x.paid ? `مدفوع (${x.price || ''})` : 'مجاني'));
      } else if (cur === 'materials') {
        if (x.cat) badges.push(h('span', { class: 'badge' }, OPT_NAMES[x.cat] || x.cat));
        if (x.kind) badges.push(h('span', { class: 'badge' }, OPT_NAMES[x.kind] || x.kind));
        badges.push(h('span', { class: 'badge ' + (x.paid ? 'paid' : 'free') }, x.paid ? `مدفوع (${x.price || ''})` : 'مجاني'));
      } else if (cur === 'promo_codes') {
        badges.push(h('span', { class: 'badge paid' }, `خصم ${x.discount ?? 0}%`));
        badges.push(h('span', { class: 'badge ' + (x.active ? 'free' : 'off') }, x.active ? 'مفعّل' : 'متوقف'));
      }

      tb.append(h('tr', {},
        h('td', {}, h('strong', {}, titleText)),
        h('td', {}, ...badges),
        h('td', {}, h('div', { class: 'tbl-actions' },
          h('button', { type: 'button', class: 'btn-sm edit', onclick: () => { editId = id; form(cur === 'promo_codes' ? { ...x, code: id } : x); $('#editorCard').scrollIntoView({ behavior: 'smooth' }); } }, 'تعديل'),
          h('button', { type: 'button', class: 'btn-sm del', onclick: async () => { if (confirm('متأكد إنك عايز تحذف العنصر ده؟')) { await deleteDoc(ref); draw(); } } }, 'حذف')
        ))
      ));
    });
  }

  async function draw() {
    await loadMeta();
    renderNav();
    renderStats();
    showStatus('');

    const sec = SECTIONS[cur];
    $('#secTitle').textContent = `${sec.icon} ${sec.title}`;
    $('#secDesc').textContent = sec.desc;
    $('#tblTitle').textContent = `📋 قائمة ${sec.title}`;

    if (cur === 'security_logs') {
      $('#editorCard').hidden = true;
      const s = await getDocs(query(collection(db, 'security_logs'), orderBy('timestamp', 'desc'), limit(100)));
      currentRows = s.docs.map(d => ({ id: d.id, ref: d.ref, data: d.data() }));
      renderTableRows();
      return;
    }

    $('#editorCard').hidden = false;

    if (cur === 'site_settings') {
      const s = await getDoc(doc(db, 'site_settings', 'global'));
      editId = 'global';
      form(s.exists() ? s.data() : {});
      currentRows = s.exists() ? [{ id: 'global', ref: s.ref, data: s.data() }] : [];
      renderTableRows();
      return;
    }

    if (!editId) form();
    const s = await getDocs(collection(db, cur));
    currentRows = s.docs.map(d => ({ id: d.id, ref: d.ref, data: d.data() }));
    renderTableRows();
  }
}
