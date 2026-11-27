'use strict';
/* المجد - مدارس المجد الجديد الأهلية - نسخة تجريبية للعرض
   لا توجد قاعدة بيانات: كل البيانات تُحفظ في المتصفح فقط (localStorage) */
const KEY = 'almajd_demo_v2';
const RN = { admin: 'الإدارة', teacher: 'معلم', parent: 'ولي أمر', supervisor: 'مراقب', screen: 'شاشة الفصل' };
const ROLES = [
  { k: 'parent', n: 'ولي أمر', i: '👨‍👧', u: 'parent1' },
  { k: 'teacher', n: 'معلم', i: '🎓', u: 'teacher1' },
  { k: 'screen', n: 'شاشة الفصل', i: '🖥️', u: 'screen1' },
  { k: 'supervisor', n: 'مراقب', i: '🛡️', u: 'guard1' },
  { k: 'admin', n: 'الإدارة', i: '🏛️', u: 'admin' }
];
const PERMS = [
  ['request', 'إرسال طلب استدعاء'],
  ['addChild', 'إضافة ابن من حساب ولي الأمر'],
  ['view', 'عرض الطلبات'],
  ['send', 'إرسال الطالب للمراقب (أنا قادم)'],
  ['reject', 'رفض طلب الاستدعاء'],
  ['deliver', 'تأكيد تسليم الطالب']
];
const ST = { sent: 'بانتظار الطالب', onway: 'الطالب في الطريق', delivered: 'تم التسليم', rejected: 'مرفوض', unfinished: 'لم يكتمل' };
const TABS = [['home', 'نظرة عامة', '📊'], ['reqs', 'الطلبات', '📋'], ['stu', 'الطلاب', '🎒'], ['par', 'أولياء الأمور', '👨‍👧'],
  ['tea', 'المعلمون', '🎓'], ['cls', 'الفصول', '🏫'], ['acc', 'الحسابات والدخول', '🔑'], ['perm', 'الصلاحيات', '⚙️'], ['close', 'تقفيل اليوم', '📁']];

function makeDefault() {
  const A = (id, user, pass, role, name, x = {}) => ({ id, user, pass, role, name, phone: '', cls: '', ...x });
  const on = (...k) => Object.fromEntries(PERMS.map(([p]) => [p, k.includes(p)]));
  return {
    classes: ['الأول أ', 'الأول ب', 'الثاني أ', 'الثالث أ'],
    accounts: [
      A('a0', 'admin', 'admin123', 'admin', 'إدارة المدرسة'),
      A('t1', 'teacher1', '1234', 'teacher', 'أ. سلطان الحربي', { phone: '0500000001', cls: 'الأول أ' }),
      A('t2', 'teacher2', '1234', 'teacher', 'أ. بدر الدوسري', { cls: 'الثاني أ' }),
      A('g1', 'guard1', '1234', 'supervisor', 'مراقب البوابة', { phone: '0500000003' }),
      A('c1', 'screen1', '1234', 'screen', 'شاشة الأول أ', { cls: 'الأول أ' }),
      A('c2', 'screen2', '1234', 'screen', 'شاشة الأول ب', { cls: 'الأول ب' }),
      A('c3', 'screen3', '1234', 'screen', 'شاشة الثاني أ', { cls: 'الثاني أ' }),
      A('c4', 'screen4', '1234', 'screen', 'شاشة الثالث أ', { cls: 'الثالث أ' }),
      A('p1', 'parent1', '1234', 'parent', 'محمد العتيبي', { phone: '0501234567' }),
      A('p2', 'parent2', '1234', 'parent', 'عبدالله الشمري', { phone: '0557654321' }),
      A('p3', 'parent3', '1234', 'parent', 'سعد القحطاني', { phone: '0533344455' })
    ],
    students: [
      { id: 's1', name: 'فهد محمد العتيبي', cls: 'الأول أ', parent: 'p1' },
      { id: 's2', name: 'ناصر محمد العتيبي', cls: 'الثالث أ', parent: 'p1' },
      { id: 's3', name: 'يوسف عبدالله الشمري', cls: 'الأول أ', parent: 'p2' },
      { id: 's4', name: 'خالد عبدالله الشمري', cls: 'الثاني أ', parent: 'p2' },
      { id: 's5', name: 'عمر سعد القحطاني', cls: 'الأول ب', parent: 'p3' },
      { id: 's6', name: 'تركي سعد القحطاني', cls: 'الثاني أ', parent: 'p3' }
    ],
    pending: [], requests: [], history: [],
    settings: { delayMin: 5 },
    perms: {
      parent: on('request', 'addChild'),
      teacher: on('view', 'send'),
      screen: on('view', 'send'),
      supervisor: on('view', 'deliver')
    }
  };
}

/* ---------- state & helpers ---------- */
const $ = s => document.querySelector(s);
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const time = t => t ? new Date(t).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : '';
const mins = ms => Math.max(0, Math.round(ms / 60000));
let state = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.accounts) return s; } catch (e) {} return makeDefault(); }
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
const sess = () => { try { return JSON.parse(sessionStorage.getItem('s')); } catch (e) { return null; } };
const me = () => { const s = sess(); return s && state.accounts.find(a => a.id === s.id); };
const acc = id => state.accounts.find(a => a.id === id);
const par = id => acc(id) || { name: '—' };
const stu = id => state.students.find(s => s.id === id) || { name: 'طالب محذوف', cls: '—', parent: '' };
const can = (role, k) => role === 'admin' || !!(state.perms[role] && state.perms[role][k]);
const isActive = r => r.status === 'sent' || r.status === 'onway';
const late = r => isActive(r) && (Date.now() - r.t) / 60000 >= state.settings.delayMin;
function missing(a) {
  const m = [];
  if (['teacher', 'parent', 'supervisor'].includes(a.role) && !a.phone) m.push('الجوال');
  if ((a.role === 'teacher' || a.role === 'screen') && !a.cls) m.push('الفصل');
  if (a.role === 'parent' && !state.students.some(s => s.parent === a.id)) m.push('الأبناء');
  return m;
}
const typing = () => { const e = document.activeElement; return e && /INPUT|SELECT|TEXTAREA/.test(e.tagName); };
addEventListener('storage', e => { if (e.key === KEY) { state = load(); if (me() && !typing()) render(); } });
setInterval(() => { if (me() && !typing()) render(); }, 20000);

/* ---------- confetti ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d');
let P = [], running = false, cont = false;
const COL = ['#d4af37', '#f6e08f', '#18a8d0', '#8fd6ee', '#ffffff'];
function fit() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', fit); fit();
function spawn(n, burst) {
  for (let i = 0; i < n; i++) P.push({
    x: Math.random() * cv.width, y: burst ? -20 - Math.random() * 250 : -10,
    w: 6 + Math.random() * 6, h: 10 + Math.random() * 8, vy: 1.5 + Math.random() * 2.5,
    vx: -1 + Math.random() * 2, r: Math.random() * 6, vr: -.1 + Math.random() * .2, c: COL[Math.random() * COL.length | 0]
  });
}
function loop() {
  cx.clearRect(0, 0, cv.width, cv.height);
  if (cont && P.length < 60) spawn(1);
  P = P.filter(p => p.y < cv.height + 20);
  for (const p of P) {
    p.x += p.vx; p.y += p.vy; p.r += p.vr;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.globalAlpha = .85; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
  }
  if (cont || P.length) requestAnimationFrame(loop); else running = false;
}
function confetti(mode) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (mode === 'loop') cont = true; else if (mode === 'stop') { if (cont) P = []; cont = false; } else spawn(130, true);
  if (!running) { running = true; loop(); }
}

/* ---------- shared pieces ---------- */
const logoImg = `<img src="assets/logo.png" alt="شعار المدرسة" onerror="this.replaceWith('م')">`;
function header(title, sub, a) {
  return `<header class="top"><div class="brand"><span class="tile mini">${logoImg}</span><div><h1>${title}</h1><p>${sub}</p></div></div>
  <div class="who"><span>${esc(a.name)}</span><button class="ghost sm" data-act="logout">خروج</button></div></header>`;
}
function kidSvg(x, col) {
  return `<g transform="translate(${x},0)"><rect x="-4" y="104" width="26" height="40" rx="9" fill="${col}"/>
  <rect x="-12" y="158" width="10" height="26" rx="4" fill="#1d2f5c"/><rect x="2" y="158" width="10" height="26" rx="4" fill="#1d2f5c"/>
  <rect x="-16" y="102" width="30" height="60" rx="12" fill="#fff"/><circle cx="-1" cy="88" r="14" fill="#e8b88a"/>
  <path d="M-15 86a14 14 0 0 1 28 0z" fill="#2b2118"/></g>`;
}
const hero = () => `<section class="hero">
  <img src="assets/students.jpg" alt="" onload="this.nextElementSibling.style.display='none'" onerror="this.remove()">
  <svg viewBox="0 0 600 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd6ee"/><stop offset="1" stop-color="#203070"/></linearGradient>
    <radialGradient id="gl" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#d4af37"/></radialGradient></defs>
    <rect width="600" height="230" fill="url(#bg)"/>
    <circle cx="300" cy="40" r="3" fill="#f6e08f"/><circle cx="420" cy="26" r="2.5" fill="#fff"/><circle cx="520" cy="60" r="3" fill="#f6e08f"/><circle cx="260" cy="70" r="2" fill="#fff"/>
    <rect x="30" y="34" width="130" height="160" rx="10" fill="url(#gl)" stroke="#d4af37" stroke-width="5"/>
    <rect x="0" y="190" width="600" height="40" fill="#0a1438"/>
    ${kidSvg(230, '#d4af37')}${kidSvg(310, '#18a8d0')}${kidSvg(390, '#d4af37')}${kidSvg(470, '#8fd6ee')}
  </svg>
  <div class="hero-t"><h2>إلى اللقاء، وغداً نلتقي بإذن الله</h2><p>انصراف آمن ومنظّم</p></div></section>`;

function reqCard(r, role) {
  const s = stu(r.sid), p = par(s.parent), isLate = late(r);
  let b = '';
  if (r.status === 'sent' && can(role, 'send')) b += `<button class="gold" data-act="send" data-id="${r.id}">أنا قادم</button>`;
  if (r.status === 'onway' && can(role, 'deliver')) b += `<button class="gold" data-act="deliver" data-id="${r.id}">تأكيد التسليم</button>`;
  if (isActive(r) && can(role, 'reject')) b += `<button class="danger" data-act="reject" data-id="${r.id}">رفض</button>`;
  const wait = isActive(r) ? ` - منذ ${mins(Date.now() - r.t)} د` : r.tDone ? ` - استغرق ${mins(r.tDone - r.t)} د` : '';
  return `<div class="req ${r.status}${isLate ? ' late' : ''}"><div class="av">${esc(s.name[0])}</div>
  <div><h3>${esc(s.name)}</h3><p>${esc(s.cls)} - ولي الأمر: ${esc(p.name)} - طُلب ${time(r.t)}${wait}</p></div>
  <div class="tags"><span class="chip ${r.status}">${ST[r.status]}</span>${isLate ? '<span class="chip late">متأخر</span>' : ''}</div><div class="btns">${b}</div></div>`;
}
const noView = `<div class="empty">ليس لديك صلاحية عرض الطلبات. تواصل مع الإدارة.</div>`;

/* ---------- login ---------- */
function loginView() {
  return `<main class="auth"><section class="brandside">
  <div class="tile">${logoImg}</div>
  <h1 class="school">مدارس المجد الجديد الأهلية</h1>
  <p class="sys">نظام المجد لاستدعاء الطلاب عند الانصراف</p>
  <div class="award"><div class="medal">★</div><div><b>حائزة على جائزة التميز</b><div class="years"><i>2024</i><i>2025</i><i>2026</i></div></div></div></section>
  <section class="formside"><form id="lf" class="card login"><h2>تسجيل الدخول</h2>
  <label class="field">اسم المستخدم<input id="lu" autocomplete="username" autocapitalize="off" dir="ltr"></label>
  <label class="field">الرمز السري<span class="pw"><input id="lp" type="password" autocomplete="current-password" dir="ltr"><button type="button" class="eye" data-act="eye" aria-label="إظهار الرمز السري">👁</button></span></label>
  <p class="err" id="err" role="alert"></p><button class="gold big" type="submit">دخول</button>
  <div class="quick"><span>دخول سريع للعرض التجريبي</span><div>${ROLES.map(r => `<button type="button" class="pill" data-act="quick" data-u="${r.u}">${r.i} ${r.n}</button>`).join('')}</div></div>
  </form></section></main>`;
}
function doLogin(u, p) {
  const a = state.accounts.find(x => x.user.toLowerCase() === String(u).trim().toLowerCase() && x.pass === p);
  if (!a) { const e = $('#err'); if (e) e.textContent = 'اسم المستخدم أو الرمز السري غير صحيح'; return; }
  sessionStorage.setItem('s', JSON.stringify({ id: a.id }));
  sessionStorage.removeItem('tab');
  render(true);
}

/* ---------- parent ---------- */
function steps(r) {
  if (r.status === 'rejected') return `<div class="chip rejected">تم رفض الطلب، تواصل مع الإدارة</div>`;
  const n = { sent: 1, onway: 2, delivered: 3 }[r.status] || 0;
  return `<div class="track">${['وصل الفصل', 'الطالب في الطريق', 'تم التسليم'].map((t, i) => `<div class="st ${i < n ? 'done' : ''}"><i></i><span>${t}</span></div>`).join('')}</div>`;
}
function parentView(a) {
  const kids = state.students.filter(s => s.parent === a.id), ok = can('parent', 'request');
  const cards = kids.map(k => {
    const r = state.requests.filter(x => x.sid === k.id).sort((x, y) => y.t - x.t)[0];
    const active = r && isActive(r);
    return `<div class="kid"><div class="av big">${esc(k.name[0])}</div><h3>${esc(k.name)}</h3><p>${esc(k.cls)}</p>
    ${r && r.status !== 'delivered' ? steps(r) : ''}
    <button class="gold big" data-act="request" data-id="${k.id}" ${active || !ok ? 'disabled' : ''}>${active ? 'تم إرسال الطلب' : 'أنا قادم'}</button></div>`;
  }).join('');
  const mine = new Set(kids.map(k => k.id));
  const hist = state.requests.filter(r => mine.has(r.sid) && !isActive(r)).sort((x, y) => y.t - x.t).slice(0, 6);
  const pend = state.pending.filter(x => x.parent === a.id);
  const add = can('parent', 'addChild') ? `<h2 class="sec">إضافة ابن</h2><div class="card form"><input id="cn" placeholder="اسم الطالب الكامل"><select id="cc">${clsOpts()}</select><button class="gold" data-act="addChild">إرسال للإدارة للموافقة</button></div>` : '';
  return header(`أهلاً ${esc(a.name)}`, 'اضغط "أنا قادم" عند وصولك إلى المدرسة', a) + `<div class="wrap">
  <div class="kids">${cards || '<div class="empty">لا يوجد أبناء مرتبطون بحسابك. أضف ابنك من الأسفل أو تواصل مع الإدارة.</div>'}</div>
  ${pend.length ? `<h2 class="sec">طلبات الإضافة</h2><div class="hist">${pend.map(x => `<div><span>${esc(x.name)} - ${esc(x.cls)}</span><span><span class="chip ${x.status === 'pending' ? 'sent' : 'rejected'}">${x.status === 'pending' ? 'بانتظار موافقة الإدارة' : 'رفضتها الإدارة'}</span> <button class="ghost sm" data-act="delPend" data-id="${x.id}">إخفاء</button></span></div>`).join('')}</div>` : ''}
  ${add}
  <h2 class="sec">آخر العمليات</h2><div class="hist">${hist.map(r => `<div><span>${esc(stu(r.sid).name)}</span><span class="chip ${r.status}">${ST[r.status]} - ${time(r.t)}</span></div>`).join('') || '<div class="empty">لا توجد عمليات سابقة</div>'}</div></div>`;
}

/* ---------- class screen / teacher / supervisor ---------- */
function classView(a) {
  const role = a.role, cls = a.cls;
  const reqs = state.requests.filter(r => stu(r.sid).cls === cls && isActive(r)).sort((x, y) => x.t - y.t);
  const kids = state.students.filter(s => s.cls === cls);
  const body = !cls ? '<div class="empty">لم يتم ربط هذا الحساب بفصل. تواصل مع الإدارة.</div>' : !can(role, 'view') ? noView : reqs.length ? reqs.map(r => reqCard(r, role)).join('') : '<div class="empty">لا توجد طلبات استدعاء حالياً</div>';
  return header(`${role === 'screen' ? 'شاشة الفصل' : 'لوحة المعلم'}: ${esc(cls || '—')}`, 'الطلبات الواردة من أولياء الأمور', a) +
  `<div class="wrap">${role === 'screen' ? hero() : ''}<h2 class="sec">الطلبات الواردة</h2><div class="list">${body}</div>
  <h2 class="sec">طلاب الفصل (${kids.length})</h2><div class="chips">${kids.map(k => `<span class="pill">${esc(k.name)}</span>`).join('') || '<div class="empty">لا يوجد طلاب في هذا الفصل</div>'}</div></div>`;
}
function supView(a) {
  const reqs = state.requests.filter(r => r.status === 'onway').sort((x, y) => x.t - y.t);
  const waiting = state.requests.filter(r => r.status === 'sent').length;
  return header('بوابة الانصراف', 'تأكد من اسم ولي الأمر ثم سلّم الطالب', a) + `<div class="wrap">
  <div class="stats"><div class="stat"><b>${reqs.length}</b><span>طلاب عند البوابة</span></div><div class="stat"><b>${waiting}</b><span>بانتظار نزول الطالب</span></div></div>
  <h2 class="sec">بانتظار التسليم</h2><div class="list">${!can('supervisor', 'view') ? noView : reqs.length ? reqs.map(r => reqCard(r, 'supervisor')).join('') : '<div class="empty">لا يوجد طلاب عند البوابة الآن</div>'}</div></div>`;
}

/* ---------- admin ---------- */
const clsOpts = sel => state.classes.map(c => `<option${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('');
const parOpts = sel => state.accounts.filter(a => a.role === 'parent').map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
function adminView(a) {
  const tab = sessionStorage.getItem('tab') || 'home';
  const badge = { stu: state.pending.filter(x => x.status === 'pending').length, home: state.requests.filter(late).length };
  const side = `<nav class="side" aria-label="أقسام لوحة الإدارة">${TABS.map(([k, n, i]) => `<button class="${k === tab ? 'on' : ''}" data-act="tab" data-id="${k}"><span>${i}</span>${n}${badge[k] ? `<em>${badge[k]}</em>` : ''}</button>`).join('')}</nav>`;
  const V = { home: aHome, reqs: aReqs, stu: aStu, par: aPar, tea: aTea, cls: aCls, acc: aAcc, perm: aPerm, close: aClose }[tab] || aHome;
  return header('لوحة الإدارة', 'مدارس المجد الجديد الأهلية', a) + `<div class="dash">${side}<section class="main">${V()}</section></div>`;
}
function aHome() {
  const c = s => state.requests.filter(r => r.status === s).length;
  const lt = state.requests.filter(late).length;
  const S = [['طلبات اليوم', state.requests.length], ['بانتظار الطالب', c('sent')], ['في الطريق', c('onway')], ['تم التسليم', c('delivered')], ['مرفوضة', c('rejected')], ['متأخرة الآن', lt, lt ? 'warn' : ''], ['إضافات بانتظار القبول', state.pending.filter(x => x.status === 'pending').length]];
  const act = state.requests.filter(isActive).sort((x, y) => x.t - y.t);
  return `<div class="stats">${S.map(([n, v, w]) => `<div class="stat ${w || ''}"><b>${v}</b><span>${n}</span></div>`).join('')}</div>
  <h2 class="sec">الطلبات الحالية</h2><div class="btns" style="margin-bottom:12px"><button class="gold" data-act="demo">إنشاء طلب تجريبي</button></div>
  <div class="list">${act.map(r => reqCard(r, 'admin')).join('') || '<div class="empty">لا توجد طلبات حالية. أنشئ طلباً تجريبياً لتجربة النظام.</div>'}</div>`;
}
function aReqs() {
  const all = [...state.requests].sort((x, y) => y.t - x.t).slice(0, 60);
  return `<h2 class="sec" style="margin-top:0">طلبات اليوم</h2><div class="list">${all.map(r => reqCard(r, 'admin')).join('') || '<div class="empty">لا توجد طلبات اليوم</div>'}</div>`;
}
function aStu() {
  const pend = state.pending.filter(x => x.status === 'pending');
  return `${pend.length ? `<h2 class="sec" style="margin-top:0">طلبات إضافة من أولياء الأمور</h2><div class="list" style="margin-bottom:18px">${pend.map(x => `<div class="req"><div class="av">${esc(x.name[0])}</div><div><h3>${esc(x.name)}</h3><p>${esc(x.cls)} - ولي الأمر: ${esc(par(x.parent).name)}</p></div><div></div><div class="btns"><button class="gold" data-act="okPend" data-id="${x.id}">قبول</button><button class="danger" data-act="noPend" data-id="${x.id}">رفض</button></div></div>`).join('')}</div>` : ''}
  <h2 class="sec" style="margin-top:0">إضافة طالب</h2>
  <div class="card form"><input id="sn" placeholder="اسم الطالب"><select id="sc">${clsOpts()}</select><select id="sp">${parOpts()}</select><button class="gold" data-act="addStu">إضافة طالب</button></div>
  <div class="card scroll"><table><tr><th>الطالب</th><th>الفصل</th><th>ولي الأمر (الربط)</th><th class="c">حذف</th></tr>
  ${state.students.map(s => `<tr><td>${esc(s.name)}</td><td><select data-act="reclass" data-id="${s.id}">${clsOpts(s.cls)}</select></td><td><select data-act="relink" data-id="${s.id}"><option value="">بدون ولي أمر</option>${parOpts(s.parent)}</select></td><td class="c"><button class="danger sm" data-act="delStu" data-id="${s.id}">حذف</button></td></tr>`).join('')}</table></div>
  <p class="note">غيّر الفصل أو ولي الأمر من القوائم مباشرة، ويُحفظ التغيير فوراً.</p>`;
}
function accForm(role) {
  const sel = role ? '' : `<select id="ar">${['parent', 'teacher', 'supervisor', 'screen'].map(r => `<option value="${r}">${RN[r]}</option>`).join('')}</select>`;
  const needCls = !role || role === 'teacher' || role === 'screen';
  return `<div class="card form">${sel}<input id="an" placeholder="الاسم"><input id="ap" placeholder="الجوال" inputmode="tel">
  ${needCls ? `<select id="ac"><option value="">${role ? 'الفصل' : 'الفصل (للمعلم والشاشة)'}</option>${clsOpts()}</select>` : ''}
  <input id="au" placeholder="اسم المستخدم" dir="ltr" autocapitalize="off"><input id="aw" placeholder="الرمز السري" dir="ltr"><button class="gold" data-act="addAcc" data-role="${role || ''}">إضافة</button></div>`;
}
function aPar() {
  const L = state.accounts.filter(a => a.role === 'parent');
  return `<h2 class="sec" style="margin-top:0">إضافة ولي أمر</h2>${accForm('parent')}
  <div class="card scroll"><table><tr><th>الاسم</th><th>الجوال</th><th>اسم المستخدم</th><th class="c">الأبناء</th><th class="c">إجراءات</th></tr>
  ${L.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.phone) || '<span class="chip rejected">ناقص</span>'}</td><td dir="ltr">${esc(p.user)}</td><td class="c">${state.students.filter(s => s.parent === p.id).length}</td><td class="c"><button class="ghost sm" data-act="editPhone" data-id="${p.id}">الجوال</button> <button class="danger sm" data-act="delAcc" data-id="${p.id}">حذف</button></td></tr>`).join('')}</table></div>`;
}
function aTea() {
  const L = state.accounts.filter(a => a.role === 'teacher');
  return `<h2 class="sec" style="margin-top:0">إضافة معلم</h2>${accForm('teacher')}
  <div class="card scroll"><table><tr><th>الاسم</th><th>الجوال</th><th>الفصل (الربط)</th><th>اسم المستخدم</th><th class="c">إجراءات</th></tr>
  ${L.map(t => `<tr><td>${esc(t.name)}</td><td>${esc(t.phone) || '<span class="chip rejected">ناقص</span>'}</td><td><select data-act="accCls" data-id="${t.id}"><option value="">بدون فصل</option>${clsOpts(t.cls)}</select></td><td dir="ltr">${esc(t.user)}</td><td class="c"><button class="ghost sm" data-act="editPhone" data-id="${t.id}">الجوال</button> <button class="danger sm" data-act="delAcc" data-id="${t.id}">حذف</button></td></tr>`).join('')}</table></div>`;
}
function aCls() {
  return `<h2 class="sec" style="margin-top:0">إضافة فصل</h2><div class="card form"><input id="cname" placeholder="اسم الفصل"><button class="gold" data-act="addCls">إضافة فصل</button></div>
  <div class="card scroll"><table><tr><th>الفصل</th><th class="c">الطلاب</th><th>المعلم</th><th class="c">حذف</th></tr>
  ${state.classes.map((c, i) => `<tr><td>${esc(c)}</td><td class="c">${state.students.filter(s => s.cls === c).length}</td><td>${state.accounts.filter(a => a.role === 'teacher' && a.cls === c).map(a => esc(a.name)).join('، ') || '<span class="chip rejected">بدون معلم</span>'}</td><td class="c"><button class="danger sm" data-act="delCls" data-id="${i}">حذف</button></td></tr>`).join('')}</table></div>`;
}
function aAcc() {
  return `<h2 class="sec" style="margin-top:0">إضافة حساب</h2>${accForm('')}
  <div class="card scroll"><table><tr><th>الاسم</th><th>الدور</th><th>اسم المستخدم</th><th>الرمز السري</th><th>اكتمال البيانات</th><th class="c">إجراءات</th></tr>
  ${state.accounts.map(a => { const m = missing(a); return `<tr><td>${esc(a.name)}</td><td>${RN[a.role]}</td><td dir="ltr">${esc(a.user)}</td><td dir="ltr">${esc(a.pass)}</td>
  <td>${m.length ? `<span class="chip rejected">ناقص: ${m.join('، ')}</span>` : '<span class="chip delivered">مكتمل</span>'}</td>
  <td class="c"><button class="ghost sm" data-act="editAcc" data-id="${a.id}">تعديل الدخول</button>${a.role === 'admin' ? '' : ` <button class="danger sm" data-act="delAcc" data-id="${a.id}">حذف</button>`}</td></tr>`; }).join('')}</table></div>
  <p class="note">هذه نسخة تجريبية تعرض الرموز السرية للإدارة. في النسخة الحقيقية تُحفظ مشفّرة ولا تظهر.</p>`;
}
function aPerm() {
  return `<div class="card scroll"><table><tr><th>الصلاحية</th>${ROLES.map(r => `<th class="c">${r.n}</th>`).join('')}</tr>
  ${PERMS.map(([k, n]) => `<tr><td>${n}</td>${ROLES.map(r => `<td class="c"><input type="checkbox" aria-label="${n} - ${r.n}" data-act="perm" data-role="${r.k}" data-key="${k}" ${can(r.k, k) ? 'checked' : ''} ${r.k === 'admin' ? 'disabled' : ''}></td>`).join('')}</tr>`).join('')}</table></div>
  <p class="note">التغييرات تُطبّق فوراً على كل الشاشات. صلاحيات الإدارة ثابتة.</p>
  <button class="danger" data-act="reset">إعادة البيانات التجريبية</button>`;
}

/* ---------- end of day + excel ---------- */
const dStr = t => new Date(t).toLocaleDateString('en-CA');
const tStr = t => t ? new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
function rowsOf(reqs) {
  const dl = state.settings.delayMin, now = Date.now();
  return reqs.map(r => {
    const s = stu(r.sid), end = r.tDone || r.tRej || r.tEnd;
    const isLate = r.status === 'rejected' ? false : ((end || now) - r.t) / 60000 >= dl;
    return { r, n: r.n || s.name, c: r.c || s.cls, p: r.p || par(s.parent).name, wait: r.tDone ? mins(r.tDone - r.t) : '', isLate };
  });
}
function statsOf(reqs) {
  const R = rowsOf(reqs), done = R.filter(x => x.r.tDone), w = done.map(x => x.wait);
  return {
    total: R.length, done: done.length, rej: R.filter(x => x.r.status === 'rejected').length,
    open: R.filter(x => isActive(x.r) || x.r.status === 'unfinished').length,
    avg: w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : 0, max: w.length ? Math.max(...w) : 0,
    late: R.filter(x => x.isLate).length
  };
}
function sheetsOf(reqs, label) {
  const R = rowsOf(reqs), S = statsOf(reqs), dl = state.settings.delayMin;
  const H = ['التاريخ', 'الطالب', 'الفصل', 'ولي الأمر', 'وقت الطلب', 'وقت نزول الطالب', 'وقت التسليم', 'مدة الانتظار (دقيقة)', 'الحالة', 'متأخر'];
  const line = x => [dStr(x.r.t), x.n, x.c, x.p, tStr(x.r.t), tStr(x.r.tOn), tStr(x.r.tDone), x.wait, ST[x.r.status], x.isLate ? 'نعم' : 'لا'];
  const lateRows = R.filter(x => x.isLate).map(line);
  const classes = [...new Set([...state.classes, ...R.map(x => x.c)])];
  return [
    { name: 'ملخص', rows: [['البند', 'القيمة'], ['التقرير', label], ['إجمالي الطلبات', S.total], ['تم التسليم', S.done], ['مرفوضة', S.rej], ['لم تكتمل', S.open],
      ['متوسط مدة الانتظار (دقيقة)', S.avg], ['أطول انتظار (دقيقة)', S.max], [`عدد المتأخرين (الحد ${dl} دقيقة)`, S.late]] },
    { name: 'الطلبات', rows: [H, ...R.map(line)] },
    { name: 'المتأخرون', rows: [H, ...(lateRows.length ? lateRows : [['لا يوجد متأخرون']])] },
    { name: 'حسب الفصل', rows: [['الفصل', 'الطلبات', 'تم التسليم', 'متوسط الانتظار (دقيقة)', 'المتأخرون'], ...classes.map(c => {
      const x = R.filter(y => y.c === c), d = x.filter(y => y.r.tDone), w = d.map(y => y.wait);
      return [c, x.length, d.length, w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : 0, x.filter(y => y.isLate).length];
    })] }
  ];
}
function download(name, sheets) {
  if (window.XLSX) {
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    sheets.forEach(s => {
      const ws = XLSX.utils.aoa_to_sheet(s.rows);
      ws['!cols'] = s.rows[0].map((_, i) => ({ wch: Math.min(34, Math.max(10, ...s.rows.map(r => String(r[i] == null ? '' : r[i]).length + 2))) }));
      XLSX.utils.book_append_sheet(wb, ws, s.name);
    });
    XLSX.writeFile(wb, name + '.xlsx');
  } else {
    const csv = '\ufeff' + sheets[1].rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click();
    alert('تعذر تحميل مكتبة Excel (تحتاج إنترنت). تم تنزيل ملف CSV يفتح في Excel.');
  }
}
function aClose() {
  const S = statsOf(state.requests), open = state.requests.filter(isActive);
  const cards = [['إجمالي الطلبات', S.total], ['تم التسليم', S.done], ['لم تكتمل', S.open], ['متوسط الانتظار (د)', S.avg], ['أطول انتظار (د)', S.max], ['المتأخرون', S.late, S.late ? 'warn' : '']];
  return `<h2 class="sec" style="margin-top:0">ملخص اليوم</h2>
  <div class="stats">${cards.map(([n, v, w]) => `<div class="stat ${w || ''}"><b>${v}</b><span>${n}</span></div>`).join('')}</div>
  <h2 class="sec">حد التأخير</h2><div class="card setting"><span>يُعتبر الطلب متأخراً إذا مرّ عليه</span><input id="dl" type="number" min="1" max="60" value="${state.settings.delayMin}" aria-label="دقائق حد التأخير"><span>دقيقة بدون تسليم</span><button class="ghost" data-act="saveDelay">حفظ</button></div>
  ${open.length ? `<h2 class="sec">طلبات لم تكتمل (${open.length})</h2><div class="list">${open.map(r => reqCard(r, 'admin')).join('')}</div>` : ''}
  <h2 class="sec">التقفيل والتقرير</h2><div class="btns"><button class="ghost" data-act="dl">تنزيل تقرير اليوم دون تقفيل</button><button class="gold" data-act="close">تقفيل اليوم وتنزيل Excel</button></div>
  <p class="note">عند التقفيل تُحفظ طلبات اليوم في السجل، وما لم يكتمل يُسجَّل "لم يكتمل"، ثم يبدأ يوم جديد فارغ. يحتوي الملف على: ملخص، كل الطلبات بأوقاتها، المتأخرون، وتقرير حسب الفصل.</p>
  <h2 class="sec">سجل الأيام السابقة</h2><div class="hist">${[...state.history].reverse().map(h => `<div><span>${h.date} - ${h.reqs.length} طلب</span><button class="ghost sm" data-act="dlDay" data-id="${h.id}">تنزيل Excel</button></div>`).join('') || '<div class="empty">لا توجد أيام مقفلة بعد</div>'}</div>`;
}

/* ---------- render ---------- */
function render(top) {
  const a = me(), app = $('#app');
  if (!a) { sessionStorage.removeItem('s'); app.innerHTML = loginView(); confetti('loop'); if (top) scrollTo(0, 0); return; }
  confetti('stop');
  app.innerHTML = a.role === 'parent' ? parentView(a) : a.role === 'admin' ? adminView(a) : a.role === 'supervisor' ? supView(a) : classView(a);
  if (top) scrollTo(0, 0);
}

/* ---------- actions ---------- */
function setStatus(id, st) {
  const r = state.requests.find(x => x.id === id); if (!r) return;
  const now = Date.now(); r.status = st;
  if (st === 'onway') r.tOn = now; else if (st === 'delivered') r.tDone = now; else if (st === 'rejected') r.tRej = now;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'lf') return;
  e.preventDefault(); doLogin($('#lu').value, $('#lp').value);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.type === 'checkbox' || b.tagName === 'SELECT' || b.disabled) return;
  const a = b.dataset.act, id = b.dataset.id, v = x => ($('#' + x) || { value: '' }).value.trim();
  const user = me();
  if (a === 'eye') { const p = $('#lp'); p.type = p.type === 'password' ? 'text' : 'password'; return; }
  if (a === 'quick') { const x = state.accounts.find(y => y.user === b.dataset.u); return x ? doLogin(x.user, x.pass) : undefined; }
  if (a === 'logout') { sessionStorage.removeItem('s'); return render(true); }
  if (a === 'tab') { sessionStorage.setItem('tab', id); return render(true); }
  if (!user) return;
  const admin = user.role === 'admin';
  if (a === 'request') {
    if (user.role !== 'parent' || !can('parent', 'request')) return;
    const k = stu(id); if (k.parent !== user.id) return;
    if (!state.requests.some(r => r.sid === id && isActive(r))) state.requests.push({ id: uid(), sid: id, status: 'sent', t: Date.now() });
  } else if (a === 'addChild') {
    if (user.role !== 'parent' || !can('parent', 'addChild')) return;
    if (!v('cn') || !v('cc')) return alert('اكتب اسم الطالب واختر الفصل');
    state.pending.push({ id: uid(), name: v('cn'), cls: v('cc'), parent: user.id, status: 'pending', t: Date.now() });
  } else if (a === 'delPend') {
    state.pending = state.pending.filter(x => x.id !== id || (x.parent !== user.id && !admin));
  } else if (a === 'send') { if (can(user.role, 'send')) setStatus(id, 'onway'); }
  else if (a === 'deliver') { if (can(user.role, 'deliver')) setStatus(id, 'delivered'); }
  else if (a === 'reject') { if (can(user.role, 'reject')) setStatus(id, 'rejected'); }
  else if (!admin) return;
  else if (a === 'demo') {
    const free = state.students.filter(s => !state.requests.some(r => r.sid === s.id && isActive(r)));
    if (!free.length) return alert('كل الطلاب لديهم طلبات حالية');
    state.requests.push({ id: uid(), sid: free[Math.random() * free.length | 0].id, status: 'sent', t: Date.now() });
  } else if (a === 'okPend') {
    const x = state.pending.find(p => p.id === id); if (!x) return;
    state.students.push({ id: uid(), name: x.name, cls: x.cls, parent: x.parent }); state.pending = state.pending.filter(p => p.id !== id);
  } else if (a === 'noPend') {
    const x = state.pending.find(p => p.id === id); if (x) x.status = 'rejected';
  } else if (a === 'addStu') {
    if (!v('sn') || !v('sc')) return alert('اكتب اسم الطالب واختر الفصل');
    state.students.push({ id: uid(), name: v('sn'), cls: v('sc'), parent: v('sp') });
  } else if (a === 'delStu') {
    state.students = state.students.filter(s => s.id !== id); state.requests = state.requests.filter(r => r.sid !== id);
  } else if (a === 'addAcc') {
    const role = b.dataset.role || v('ar'), u = v('au'), pw = v('aw');
    if (!v('an') || !u || !pw) return alert('اكتب الاسم واسم المستخدم والرمز السري');
    if (state.accounts.some(x => x.user.toLowerCase() === u.toLowerCase())) return alert('اسم المستخدم مستخدم من قبل');
    if ((role === 'teacher' || role === 'screen') && !v('ac')) return alert('اختر الفصل لهذا الحساب');
    state.accounts.push({ id: uid(), user: u, pass: pw, role, name: v('an'), phone: v('ap'), cls: (role === 'teacher' || role === 'screen') ? v('ac') : '' });
  } else if (a === 'editPhone') {
    const x = acc(id); if (!x) return; const n = prompt('رقم الجوال', x.phone || ''); if (n === null) return; x.phone = n.trim();
  } else if (a === 'editAcc') {
    const x = acc(id); if (!x) return;
    const u = prompt('اسم المستخدم', x.user); if (u === null) return;
    if (!u.trim() || state.accounts.some(y => y.id !== id && y.user.toLowerCase() === u.trim().toLowerCase())) return alert('اسم المستخدم فارغ أو مستخدم من قبل');
    const p = prompt('الرمز السري', x.pass); if (p === null || !p.trim()) return;
    x.user = u.trim(); x.pass = p.trim();
  } else if (a === 'delAcc') {
    const x = acc(id); if (!x || x.role === 'admin') return;
    if (x.role === 'parent' && state.students.some(s => s.parent === id)) return alert('انقل أبناء ولي الأمر أو احذفهم أولاً');
    if (!confirm('حذف الحساب "' + x.name + '"؟')) return;
    state.accounts = state.accounts.filter(y => y.id !== id);
  } else if (a === 'addCls') {
    const n = v('cname'); if (!n) return alert('اكتب اسم الفصل');
    if (!state.classes.includes(n)) state.classes.push(n);
  } else if (a === 'delCls') {
    const c = state.classes[+id];
    if (state.students.some(s => s.cls === c) || state.accounts.some(x => x.cls === c)) return alert('انقل طلاب وحسابات هذا الفصل أولاً');
    state.classes.splice(+id, 1);
  } else if (a === 'saveDelay') {
    const n = parseInt(v('dl'), 10); if (!(n >= 1 && n <= 60)) return alert('اكتب رقماً من 1 إلى 60');
    state.settings.delayMin = n;
  } else if (a === 'dl') {
    download('almajd-' + dStr(Date.now()), sheetsOf(state.requests, 'تقرير اليوم ' + dStr(Date.now())));
    return;
  } else if (a === 'close') {
    if (!confirm('تقفيل اليوم؟ سيتم حفظ الطلبات في السجل وبدء يوم جديد.')) return;
    const now = Date.now();
    const reqs = state.requests.map(r => ({ ...r, ...(isActive(r) ? { status: 'unfinished', tEnd: now } : {}), n: stu(r.sid).name, c: stu(r.sid).cls, p: par(stu(r.sid).parent).name }));
    const day = { id: uid(), date: dStr(now), closedAt: now, reqs };
    state.history.push(day); state.requests = []; save(); render();
    return download('almajd-' + day.date + '-closed', sheetsOf(reqs, 'تقفيل ' + day.date));
  } else if (a === 'dlDay') {
    const h = state.history.find(x => x.id === id); if (h) download('almajd-' + h.date, sheetsOf(h.reqs, 'يوم ' + h.date));
    return;
  } else if (a === 'reset') {
    if (!confirm('سيتم حذف كل التغييرات وإعادة البيانات التجريبية. متأكد؟')) return;
    state = makeDefault(); sessionStorage.removeItem('s'); save(); return render(true);
  } else return;
  save(); render();
  if (a === 'deliver') confetti();
});
document.addEventListener('change', e => {
  const c = e.target, a = c.dataset && c.dataset.act, u = me();
  if (!a || !u || u.role !== 'admin') return;
  if (a === 'perm') (state.perms[c.dataset.role] = state.perms[c.dataset.role] || {})[c.dataset.key] = c.checked;
  else if (a === 'reclass') { const s = state.students.find(x => x.id === c.dataset.id); if (s) s.cls = c.value; }
  else if (a === 'relink') { const s = state.students.find(x => x.id === c.dataset.id); if (s) s.parent = c.value; }
  else if (a === 'accCls') { const x = acc(c.dataset.id); if (x) x.cls = c.value; }
  else return;
  save(); render();
});
render(true);
