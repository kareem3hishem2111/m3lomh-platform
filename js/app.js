import { db } from './firebase-config.js';
import { collection, getDocs, doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { applyLang, t, cur } from './i18n.js';
const $ = s => document.querySelector(s);
const dec = s => new DOMParser().parseFromString(s, 'text/html').body.textContent;
const clean = x => String(window.DOMPurify ? dec(DOMPurify.sanitize(String(x ?? ''), { ALLOWED_TAGS: [] })) : String(x ?? '').replace(/[<>]/g, ''));
const safe = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : '#'; } catch { return '#'; } };
const h = (tag, a = {}, ...k) => { const e = document.createElement(tag); for (const [n, v] of Object.entries(a)) n === 'class' ? e.className = v : n.startsWith('on') ? e.addEventListener(n.slice(2), v) : e.setAttribute(n, v); k.flat().forEach(c => e.append(c instanceof Node ? c : String(c))); return e; };
const logo = $('#logo'); logo.addEventListener('error', () => { logo.src = 'assets/logo.png'; }, { once: true });
$('#ddb').addEventListener('click', () => $('#dd').classList.toggle('open'));
const lang = $('#lang'); lang.value = cur(); lang.addEventListener('change', () => { applyLang(lang.value); render(); }); applyLang(lang.value);

const load = async c => { try { return (await getDocs(collection(db, c))).docs.map(d => ({ id: d.id, ...d.data() })); } catch { return []; } };
let TR = [], LS = [], MT = [], CM = [];
const DEF_TR = [{ id: 'cyber', title: 'Cyber Security', parent: '', order: 1 }, { id: 'red', title: 'Red Team', parent: 'cyber', order: 1 }, { id: 'blue', title: 'Blue Team', parent: 'cyber', order: 2 }, { id: 'net', title: 'Network', parent: '', order: 2 }, { id: 'it', title: 'IT', parent: '', order: 3 }];
const DEF_CM = [
 { tool: 'Splunk', cmd: 'index=wineventlog EventCode=4625 | stats count by Account_Name, src_ip | sort -count', desc: 'عرض محاولات تسجيل الدخول الفاشلة مجمّعة حسب الحساب وعنوان المصدر. / Failed logons grouped by account and source IP.' },
 { tool: 'Snort', cmd: 'alert tcp any any -> $HOME_NET 22 (msg:"SSH brute force"; flags:S; threshold:type both, track by_src, count 5, seconds 60; sid:1000001; rev:1;)', desc: 'قاعدة تنبيه عند 5 محاولات SSH خلال دقيقة من نفس المصدر. / Alerts on SSH brute force.' },
 { tool: 'Linux', cmd: 'ss -tulpn', desc: 'عرض المنافذ المفتوحة والعمليات المرتبطة بها. / List listening ports and owning processes.' },
 { tool: 'Wireshark', cmd: 'tcp.flags.syn == 1 && tcp.flags.ack == 0', desc: 'فلتر لحزم SYN فقط للكشف عن مسح المنافذ. / Show SYN-only packets (port scan detection).' }];

async function settings() { try { const s = await getDoc(doc(db, 'site_settings', 'global')); const th = s.exists() ? s.data().theme : 'matrix'; document.body.dataset.theme = ['matrix', 'obsidian', 'neon', 'stealth'].includes(th) ? th : 'matrix'; } catch { /* default */ } }

const FALLBACK = [
 { cveID: 'CVE-2024-3400', vendorProject: 'Palo Alto Networks', product: 'PAN-OS', dateAdded: '2024-04-12', knownRansomwareCampaignUse: 'Unknown' },
 { cveID: 'CVE-2023-4966', vendorProject: 'Citrix', product: 'NetScaler', dateAdded: '2023-10-18', knownRansomwareCampaignUse: 'Known' },
 { cveID: 'CVE-2023-34362', vendorProject: 'Progress', product: 'MOVEit Transfer', dateAdded: '2023-06-02', knownRansomwareCampaignUse: 'Known' },
 { cveID: 'CVE-2021-44228', vendorProject: 'Apache', product: 'Log4j2', dateAdded: '2021-12-10', knownRansomwareCampaignUse: 'Known' }];
async function radar() {
  let list;
  try { const r = await fetch('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', { cache: 'no-store' }); list = (await r.json()).vulnerabilities; localStorage.setItem('m3_kev', JSON.stringify({ list: [...list].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 40) })); }
  catch { try { list = JSON.parse(localStorage.getItem('m3_kev')).list; } catch { list = FALLBACK; } }
  const box = $('#kev'); box.replaceChildren();
  [...list].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 9).forEach(v => { const sev = v.knownRansomwareCampaignUse === 'Known' ? 'CRITICAL' : 'HIGH';
    box.append(h('div', { class: 'card cve mono' }, h('b', {}, clean(v.cveID)), h('div', {}, clean(v.vendorProject) + ' / ' + clean(v.product)), h('div', { class: 'badge' }, clean(v.dateAdded)), h('span', { class: 'sev ' + sev }, sev))); });
}
const PL = [['MITRE ATT&CK', 'https://attack.mitre.org/', 'قاعدة معرفة عالمية لتكتيكات وتقنيات المهاجمين الحقيقية.'], ['OWASP Top 10', 'https://owasp.org/projects/top-ten', 'أخطر 10 ثغرات في تطبيقات الويب وكيفية الوقاية منها.'], ['CVE Details', 'https://www.cvedetails.com/', 'قاعدة بيانات للبحث في الثغرات المعروفة وتفاصيلها ودرجات خطورتها.']];
$('#plat').replaceChildren(...PL.map(([n, u, d]) => h('a', { class: 'card', href: u, target: '_blank', rel: 'noopener noreferrer' }, h('b', { class: 'orb' }, n), h('p', {}, d))));

const RX = { md5: /^[a-f0-9]{32}$/i, sha1: /^[a-f0-9]{40}$/i, sha256: /^[a-f0-9]{64}$/i, ipv4: /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/, ipv6: /^(?=.*:.*:)[0-9a-f:]{2,39}$/i, domain: /^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,24}$/i };
$('#ioc').addEventListener('input', e => {
  const v = e.target.value.trim(), out = $('#ioc-links'); out.replaceChildren();
  const ty = Object.keys(RX).find(k => RX[k].test(v)); $('#ioc-type').textContent = v ? (ty ? 'IOC: ' + ty.toUpperCase() : '?') : '';
  if (!ty) return; const q = encodeURIComponent(v), hs = /^(md5|sha1|sha256)$/.test(ty), ip = /^ipv/.test(ty);
  const L = [['VirusTotal', `https://www.virustotal.com/gui/${hs ? 'file' : ip ? 'ip-address' : 'domain'}/${q}`]]; if (ip) L.push(['AbuseIPDB', `https://www.abuseipdb.com/check/${q}`]);
  L.push(['Shodan', ip ? `https://www.shodan.io/host/${q}` : `https://www.shodan.io/search?query=${q}`], ['URLScan.io', `https://urlscan.io/search/#${q}`]);
  L.forEach(([n, u]) => out.append(h('a', { class: 'btn', href: u, target: '_blank', rel: 'noopener noreferrer' }, n)));
});

// pricing + modal
const fmt = n => (Math.round(n * 100) / 100).toString();
const nz = (v, max = 1e9) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
function money(it) { const raw = String(it.price ?? ''), num = nz(parseFloat(raw.replace(/[^\d.]/g, ''))), tpl = /[\d.,]+/.test(raw) ? raw.replace(/[\d.,]+/, '{n}') : '{n}', d = nz(it.discount, 100); return { num, d, fmt: n => tpl.replace('{n}', fmt(nz(n))) }; }
function badge(it) { if (!it.paid) return h('span', { class: 'badge free' }, t('free')); const m = money(it); return h('span', { class: 'badge paid' }, m.d ? [h('span', { class: 'old' }, m.fmt(m.num)), ' ', m.fmt(m.num * (1 - m.d / 100)) + ' (-' + m.d + '%)'] : m.fmt(m.num)); }
const orderId = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return 'M3-' + [...a].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); };
function buyBox(it) {
  const m = money(it), oid = orderId(); let pct = 0, code = ''; const fin = h('b', { class: 'mono' }), msg = h('span', { class: 'msg' }), inp = h('input', { placeholder: 'PROMO CODE', maxlength: '30', class: 'mono' }), a = h('a', { class: 'btn', target: '_blank', rel: 'noopener noreferrer' }, t('buy'));
  const upd = () => { const k = (1 - m.d / 100) * (1 - pct / 100), f = m.fmt(m.num * k), tot = Math.round((1 - k) * 10000) / 100;
    fin.textContent = f;
    a.href = 'https://wa.me/201068441784?text=' + encodeURIComponent(`مرحباً M3LOMH، طلب جديد\nOrder ID: ${oid}\nالمنتج: ${clean(it.title)}\nرابط الصورة: ${safe(it.img) !== '#' ? safe(it.img) : 'لا يوجد'}\nالسعر الأصلي: ${m.fmt(m.num)}\nكود الخصم: ${code || 'لا يوجد'}\nنسبة الخصم: ${tot}%\nالسعر النهائي: ${f}`); };
  const ap = h('button', {}, 'تطبيق'); ap.addEventListener('click', async () => { const v = inp.value.trim().toUpperCase(); msg.textContent = ''; pct = 0; code = '';
    if (/^[A-Z0-9_-]{2,30}$/.test(v)) { try { const s = await getDoc(doc(db, 'promo_codes', v)); if (s.exists() && s.data().active) { pct = nz(s.data().discount, 100); code = v; } else msg.textContent = 'كود غير صالح'; } catch { msg.textContent = 'خطأ'; } } else msg.textContent = 'كود غير صالح'; upd(); }); upd();
  return h('div', {}, h('div', { class: 'row' }, inp, ap, msg), h('p', {}, 'السعر النهائي: ', fin), a);
}
const open = (...k) => { $('#modal-body').replaceChildren(...k); $('#modal').showModal(); };
$('#modal-x').addEventListener('click', () => { $('#modal').close(); $('#modal-body').replaceChildren(); });
const imgOk = u => safe(u) !== '#';
function embed(u) { try { const x = new URL(safe(u)), id = x.hostname === 'youtu.be' ? x.pathname.slice(1) : x.hostname.endsWith('youtube.com') ? x.searchParams.get('v') : null;
  if (id && /^[\w-]{6,20}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id; const g = x.hostname === 'drive.google.com' && x.pathname.match(/\/d\/([\w-]+)/); if (g) return 'https://drive.google.com/file/d/' + g[1] + '/preview'; } catch { /* none */ } return null; }

// learn
const st = { main: null, sub: 'all', cat: 'all', tool: null };
const trs = () => TR.length ? TR : DEF_TR;
function learn() {
  const T = trs(), mains = T.filter(x => !x.parent).sort((a, b) => (a.order || 0) - (b.order || 0)); if (!st.main || !mains.find(x => x.id === st.main)) st.main = mains[0]?.id;
  $('#t-main').replaceChildren(...mains.map(m => h('button', { class: m.id === st.main ? 'on' : '', onclick: () => { st.main = m.id; st.sub = 'all'; learn(); } }, clean(m.title))));
  const subs = T.filter(x => x.parent === st.main).sort((a, b) => (a.order || 0) - (b.order || 0));
  $('#t-sub').replaceChildren(...(subs.length ? [h('button', { class: st.sub === 'all' ? 'on' : '', onclick: () => { st.sub = 'all'; learn(); } }, t('all')), ...subs.map(s => h('button', { class: s.id === st.sub ? 'on' : '', onclick: () => { st.sub = s.id; learn(); } }, clean(s.title)))] : []));
  const ids = st.sub === 'all' ? [st.main, ...subs.map(s => s.id)] : [st.sub], list = LS.filter(l => ids.includes(l.track));
  $('#lessons').replaceChildren(...(list.length ? list.map(l => h('div', { class: 'card', onclick: () => lessonModal(l) }, h('b', {}, clean(l.title)), h('p', {}, clean(l.body).slice(0, 110)), badge(l), l.video ? h('span', { class: 'badge' }, '▶ Video') : '')) : [h('p', {}, 'لا توجد دروس في هذا القسم بعد.')]));
}
function lessonModal(l) { const e = l.video ? embed(l.video) : null;
  open(h('h2', {}, clean(l.title)), badge(l), e ? h('iframe', { src: e, allowfullscreen: '', referrerpolicy: 'no-referrer', sandbox: 'allow-scripts allow-same-origin allow-presentation', title: clean(l.title) }) : (l.video && safe(l.video) !== '#' ? h('a', { class: 'btn', href: safe(l.video), target: '_blank', rel: 'noopener noreferrer' }, '▶ مشاهدة الفيديو') : ''), h('p', { class: 'pre' }, clean(l.body)), l.paid ? buyBox(l) : ''); }

// materials
const CATS = [['all', t('all')], ['ai', 'AI Tools'], ['red', 'Cyber Security — Red Team'], ['blue', 'Cyber Security — Blue Team'], ['network', 'Network'], ['it', 'IT / General']];
function mats() {
  $('#t-mats').replaceChildren(...CATS.map(([k, n]) => h('button', { class: st.cat === k ? 'on' : '', onclick: () => { st.cat = k; mats(); } }, n)));
  const fav = m => imgOk(m.img) ? safe(m.img) : (imgOk(m.url) ? 'https://www.google.com/s2/favicons?sz=128&domain=' + new URL(safe(m.url)).hostname : 'assets/shield.png');
  $('#mats').replaceChildren(...MT.filter(m => st.cat === 'all' || m.cat === st.cat).map(m => h('div', { class: 'card', onclick: () => matModal(m, fav(m)) }, h('img', { class: 'th', src: fav(m), alt: '', loading: 'lazy' }), h('b', {}, clean(m.title)), h('div', {}, h('span', { class: 'badge' }, clean((CATS.find(c => c[0] === m.cat) || [0, m.cat])[1])), badge(m)), h('p', {}, clean(m.desc)))));
  if (!MT.length) $('#mats').replaceChildren(h('p', {}, 'لا توجد أدوات بعد.'));
}
function matModal(m, img) { open(h('img', { class: 'big', src: img, alt: '' }), h('h2', {}, clean(m.title)), h('div', {}, h('span', { class: 'badge' }, clean(m.kind)), badge(m)), h('h3', {}, 'التعريف'), h('p', { class: 'pre' }, clean(m.details || m.desc)),
  m.usage ? [h('h3', {}, 'طريقة الاستخدام / التنزيل'), h('p', { class: 'pre' }, clean(m.usage))] : '', m.paid ? buyBox(m) : h('a', { class: 'btn', href: safe(m.url), target: '_blank', rel: 'noopener noreferrer' }, t('launch'))); }

// commands
function cmds() {
  const all = CM.length ? CM : DEF_CM, tools = [...new Set(all.map(c => clean(c.tool)))]; if (!st.tool || !tools.includes(st.tool)) st.tool = tools[0];
  $('#t-cmds').replaceChildren(...tools.map(x => h('button', { class: x === st.tool ? 'on' : '', onclick: () => { st.tool = x; cmds(); } }, x)));
  $('#cmds').replaceChildren(...all.filter(c => clean(c.tool) === st.tool).map(c => { const txt = clean(c.cmd), b = h('button', {}, t('copy'));
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(txt); b.textContent = '✓'; setTimeout(() => { b.textContent = t('copy'); }, 1200); } catch { /* ignore */ } });
    return h('div', { class: 'glass' }, h('pre', {}, txt), h('p', {}, clean(c.desc)), b); }));
}

function render() { learn(); mats(); cmds(); }
function view() { const v = ['home', 'learn', 'mats', 'cmds'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v)); document.querySelectorAll('nav.side button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
document.querySelectorAll('nav.side button').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.v; }));
addEventListener('hashchange', view); view(); render(); radar(); settings();
(async () => { [TR, LS, MT, CM] = await Promise.all(['tracks', 'lessons', 'materials', 'commands'].map(load)); render(); })();
