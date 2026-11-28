const K=['home','courses','mats','cmds','channels','hub','tagline','all','copy','launch','buy','free'];
const R={
 ar:'الرئيسية|الكورسات والمسارات|الماتريال والأدوات|الأوامر الجاهزة|القنوات والتواصل|رادار الثغرات الحي|منصة الأمن السيبراني الأولى للشباب العربي|الكل|نسخ|الانتقال للموقع / التحميل|اشترِ عبر واتساب|مجاني',
 en:'Home|Courses & Tracks|Materials & Tools|Command Center|Channels & Contact|Live Vulnerability Hub|Next-gen cybersecurity platform|All|Copy|Open Site / Download|Buy via WhatsApp|Free',
 fr:'Accueil|Cours|Matériel & Outils|Commandes|Chaînes & Contact|Radar des vulnérabilités|Plateforme de cybersécurité|Tout|Copier|Ouvrir / Télécharger|Acheter via WhatsApp|Gratuit',
 de:'Start|Kurse|Material & Tools|Befehle|Kanäle & Kontakt|Schwachstellen-Radar|Cybersicherheits-Plattform|Alle|Kopieren|Öffnen / Laden|Über WhatsApp kaufen|Gratis',
 es:'Inicio|Cursos|Material y Herramientas|Comandos|Canales y Contacto|Radar de vulnerabilidades|Plataforma de ciberseguridad|Todo|Copiar|Abrir / Descargar|Comprar por WhatsApp|Gratis',
 ru:'Главная|Курсы|Материалы и инструменты|Команды|Каналы и контакты|Радар уязвимостей|Платформа кибербезопасности|Все|Копировать|Открыть / Скачать|Купить через WhatsApp|Бесплатно',
 zh:'首页|课程|资料与工具|命令中心|频道与联系|漏洞雷达|网络安全平台|全部|复制|打开 / 下载|通过WhatsApp购买|免费',
 ja:'ホーム|コース|教材とツール|コマンド|チャンネル・連絡先|脆弱性レーダー|サイバーセキュリティ|すべて|コピー|開く / ダウンロード|WhatsAppで購入|無料',
 ko:'홈|코스|자료 및 도구|명령어|채널 및 연락|취약점 레이더|사이버 보안 플랫폼|전체|복사|열기 / 다운로드|WhatsApp으로 구매|무료'};
export const I18N=Object.fromEntries(Object.entries(R).map(([l,s])=>[l,Object.fromEntries(s.split('|').map((v,i)=>[K[i],v]))]));
export const cur=()=>localStorage.getItem('m3_lang')||'ar';
export const t=k=>(I18N[cur()]||I18N.ar)[k]||I18N.en[k]||k;
export function applyLang(l){if(!I18N[l])l='ar';localStorage.setItem('m3_lang',l);document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=I18N[l][e.dataset.i18n]||I18N.en[e.dataset.i18n]});}
