const FEE = 50000, FREE = 3;
const app = document.getElementById('app'), modal = document.getElementById('modal'), who = document.getElementById('who');
const USERS = {u1:'کاربر یک', u2:'کاربر دو', u3:'کاربر سه', admin:'مدیر'};
const EMPTY = () => ({user:'u1', ads:[], requests:[], payments:[], wallet:{}, edits:{}, notices:[]});
const load = () => { try { return {...EMPTY(), ...JSON.parse(localStorage.getItem('bookurage2'))}; } catch { return EMPTY(); } };
let db = load(), me = sessionStorage.getItem('me') || 'u1', recorder, replyTo;
const save = () => {
  try { localStorage.setItem('bookurage2', JSON.stringify(db)); return true; }
  catch { alert('حافظه‌ی مرورگر پر است؛ فایل کوچک‌تری بفرستید.'); db = load(); return false; }
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const books = () => [...db.ads, ...SAMPLE].map(b => ({...b, ...db.edits[b.id]}));
const book = id => books().find(b => b.id === id);
const money = n => n.toLocaleString('fa-IR') + ' تومان';
const doneReq = adId => db.requests.find(r => r.adId === adId && r.done);
const mineReqs = () => db.requests.filter(r => r.buyer === me || book(r.adId).owner === me);
// طرح روی جلد
const ART = {
  s0:'<path d="M50 15 28 45M50 15l22 30M28 45 15 75M28 45l13 30M72 45l13 30"/><g fill="#2C1810"><circle cx="50" cy="15" r="8"/><circle cx="28" cy="45" r="8"/><circle cx="72" cy="45" r="8"/><circle cx="15" cy="77" r="6"/><circle cx="41" cy="77" r="6"/><circle cx="85" cy="77" r="6"/></g>',
  s1:'<path d="M32 22h18a28 28 0 0 1 0 56H32zM5 35h27M5 65h27M78 50h17"/>',
  s2:'<path d="M65 14c-22-8-10 36-15 36s7 44-15 36M15 92h70"/>',
  s3:'<circle cx="50" cy="50" r="7"/><ellipse cx="50" cy="50" rx="45" ry="17"/><ellipse cx="50" cy="50" rx="45" ry="17" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="45" ry="17" transform="rotate(120 50 50)"/>',
  s4:'<path d="M5 75h90L72 35H28zM28 35l22 40 22-40M50 75V35M5 85h90"/>',
  s5:'<path d="M10 10v80h82M20 25q20 45 65 52M20 80q45-8 65-60"/>'
};
const BY_CAT = {'کامپیوتر':'s0','علوم پایه':'s3','مهندسی':'s4','مدیریت':'s5','سایر':'s2'};
const cover = b => `<div class="book" style="--c:${b.color || '#5a3825'}">${b.img
  ? `<img class="face" src="${b.img}" alt="${esc(b.title)}">`
  : `<div class="face"><b>${esc(b.title)}</b><svg viewBox="0 0 100 100" aria-hidden="true">${ART[b.id] || ART[BY_CAT[b.cat]]}</svg><span>${esc(b.author)}</span></div>`}</div>`;
const card = b => `<a class="card" href="#book/${b.id}">${cover(b)}<h3>${esc(b.title)}</h3><small>${esc(b.author)}، ${b.type}${doneReq(b.id) ? ' (انجام شد)' : ''}</small></a>`;
const cats = ['کامپیوتر','علوم پایه','مهندسی','مدیریت','سایر'];
const options = cats.map(c => `<option>${c}</option>`).join('');
function home() {
  app.innerHTML = `
  <section class="hero"><h1>کتاب ترم قبل تو،<br>کتاب ترم بعد یک نفر دیگر</h1>
    <div class="shelf">${SAMPLE.map(x => book(x.id)).map((b,i) =>
      `<a class="spine s${i%3}" href="#book/${b.id}" style="--c:${b.color};height:${185 + (i*37)%55}px;width:${42 + (i*13)%18}px"><span>${esc(b.title)}</span></a>` + (i === 5 ? '<i class="lean" aria-hidden="true"></i>' : '')).join('')}</div>
  </section>
  <div class="filters"><input id="q" placeholder="جست‌وجوی نام کتاب یا نویسنده" aria-label="جست‌وجو">
    <select id="cat" aria-label="دسته‌بندی"><option value="">همه‌ی دسته‌ها</option>${options}</select></div>
  <div class="grid" id="list"></div>`;
  const q = document.getElementById('q'), cat = document.getElementById('cat'), list = document.getElementById('list');
  const draw = () => list.innerHTML = books()
    .filter(b => (b.title + b.author).includes(q.value.trim()) && (!cat.value || b.cat === cat.value))
    .map(card).join('') || '<p>کتابی پیدا نشد. عبارت دیگری را امتحان کنید.</p>';
  q.oninput = cat.onchange = draw;
  draw();
}

function detail(id) {
  const b = book(id);
  if (!b) return home();
  const req = db.requests.find(r => r.adId === id && r.buyer === me);
  let action = '';
  if (req) action = `<a class="btn gold" href="#chat/${req.id}">رفتن به گفت‌وگو</a>`;
  else if (doneReq(id) && b.owner !== me) action = '<p><b>این کتاب تحویل داده شده است.</b></p>';
  else if (b.owner === me) action = `<a class="btn gold" href="#edit/${id}">ویرایش آگهی</a>`;
  else if (me !== 'admin') action = '<button class="btn gold" id="ask">ثبت درخواست</button>';
  app.innerHTML = `<section class="detail">${cover(b)}<div class="panel">
    <h1>${esc(b.title)}</h1><p>نویسنده: ${esc(b.author)}</p><p>دسته: ${esc(b.cat)}، وضعیت: ${esc(b.cond)}</p><p>نوع واگذاری: ${b.type}</p><p>آگهی‌دهنده: ${USERS[b.owner]}</p><p>${esc(b.desc)}</p>
    <div class="pages">${b.pages.map(p => `<img src="${p}" alt="صفحه‌ی داخلی">`).join('')}</div>${action}${me === 'admin' ? history(id) : ''}</div></section>`;
  const ask = document.getElementById('ask');
  if (ask) ask.onclick = () => charge(db.requests.filter(r => r.buyer === me).length, 'درخواست ' + b.title, () => {
    const r = {id:'r' + Date.now(), adId:id, buyer:me, msgs:[], ok:{}};
    db.requests.push(r);
    if (save()) location.hash = 'chat/' + r.id;
  });
}

// سه مورد اول هر کاربر رایگان، بعد از کیف پول کم می‌شود
const MAX = 10 * FEE;
const balance = () => db.wallet[me] || 0;
function charge(count, label, done) {
  if (count < FREE) return done();
  const enough = balance() >= FEE;
  modal.innerHTML = `<h2>${enough ? 'پرداخت از کیف پول' : 'موجودی کافی نیست'}</h2><p>${esc(label)}</p><p>هزینه: ${money(FEE)}<br>موجودی: ${money(balance())}</p>
    <button class="btn gold" id="pay">${enough ? 'پرداخت' : 'شارژ کیف پول'}</button><button class="btn" id="no">انصراف</button>`;
  modal.showModal();
  document.getElementById('no').onclick = () => modal.close();
  document.getElementById('pay').onclick = () => {
    modal.close();
    if (!enough) return location.hash = 'wallet';
    db.wallet[me] = balance() - FEE;
    db.payments.push({user:me, label, amount:-FEE});
    done();
  };
}

function wallet() {
  if (me === 'admin') return home();
  const room = Math.floor((MAX - db.payments.filter(p => p.user === me && p.amount > 0).reduce((t, p) => t + p.amount, 0)) / FEE);
  const opts = Array.from({length:room}, (_, i) => `<option value="${i + 1}">${(i + 1).toLocaleString('fa-IR')} آگهی، ${money((i + 1) * FEE)}</option>`).join('');
  app.innerHTML = `<section class="panel balance"><p>موجودی کیف پول (سقف کل شارژ: ۱۰ آگهی)</p><h1>${money(balance())}</h1>
    ${room ? `<label>چند آگهی شارژ شود؟<select id="count">${opts}</select></label><button class="btn gold" id="top">پرداخت و شارژ</button>` : '<p>سقف شارژ (۱۰ آگهی) را استفاده کرده‌اید.</p>'}</section>` +
    panel('تراکنش‌ها', db.payments.filter(p => p.user === me).reverse().map(p => `<p class="row">${esc(p.label)}: ${p.amount > 0 ? 'واریز' : 'برداشت'} ${money(Math.abs(p.amount))}</p>`));
  if (room) document.getElementById('top').onclick = () => {
    const amount = document.getElementById('count').value * FEE;
    db.wallet[me] = balance() + amount;
    db.payments.push({user:me, label:'شارژ کیف پول', amount});
    if (save()) wallet();
  };
}

// کوچک‌کردن تصویر تا در LocalStorage جا شود
async function shrink(file) {
  const img = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = img.height * 360 / img.width;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

function newAd() {
  if (me === 'admin') return home();
  const count = db.ads.filter(a => a.owner === me).length;
  const file = (name, label) => `<label>${label}<input type="file" name="${name}" accept="image/*" required></label>`;
  app.innerHTML = `<form class="panel" id="f"><h1>ثبت آگهی کتاب</h1>
    <p>${count < FREE ? `${(FREE - count).toLocaleString('fa-IR')} آگهی رایگان باقی مانده` : 'هزینه‌ی این آگهی: ' + money(FEE)}</p>
    <input name="title" placeholder="نام کتاب" required><input name="author" placeholder="نویسنده" required>
    <select name="cat" aria-label="دسته‌بندی">${options}</select>
    <select name="type" aria-label="نوع واگذاری"><option>مبادله</option><option>امانت</option><option>اهدا</option></select>
    <select name="cond" aria-label="وضعیت"><option>در حد نو</option><option>خوب</option><option>استفاده‌شده</option></select>
    <textarea name="desc" placeholder="توضیحات" required></textarea>
    ${file('cover','تصویر جلد')}${file('p1','صفحه‌ی داخلی اول')}${file('p2','صفحه‌ی داخلی دوم')}
    <button class="btn">ثبت آگهی</button></form>`;
  document.getElementById('f').onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(e.target);
    let images;
    try { images = await Promise.all(['cover','p1','p2'].map(n => shrink(d.get(n)))); }
    catch { return alert('فایل تصویر خوانده نشد.'); }
    const [img, ...pages] = images;
    const {title, author, cat, type, cond, desc} = Object.fromEntries(d);
    charge(count, 'آگهی ' + title, () => {
      db.ads.unshift({id:'a' + Date.now(), owner:me, title, author, cat, type, cond, desc, img, pages});
      if (save()) location.hash = 'mine';
    });
  };
}

const panel = (title, items, empty = 'هنوز موردی نیست.') => `<section class="panel"><h2>${title}</h2>${items.join('') || `<p>${empty}</p>`}</section>`;
const row = r => { const b = book(r.adId); return `<a class="row" href="#chat/${r.id}">${esc(b.title)}: ${USERS[b.owner]} و ${USERS[r.buyer]}${r.done ? ' (تحویل شد)' : ''}</a>`; };

const tiles = list => list.length ? `<div class="grid">${list.map(card).join('')}</div>` : '';
function mine() {
  app.innerHTML = panel('آگهی‌های من', [tiles(books().filter(b => b.owner === me))]);
}
const chats = () => app.innerHTML = panel('گفت‌وگوهای من', mineReqs().map(row));

const content = m => m.verdict === 'ok' && me !== 'admin' ? '<em>این پیام توسط مدیر حذف شد.</em>' : m.kind === 'image' ? `<img src="${m.data}" alt="عکس">`
  : m.kind === 'voice' ? `<audio controls src="${m.data}"></audio>`
  : m.kind === 'loc' ? `<a href="https://maps.google.com/?q=${m.data}" target="_blank" rel="noopener">📍 مشاهده‌ی موقعیت روی نقشه</a>`
  : esc(m.data);
const preview = m => m.verdict === 'ok' ? 'پیام حذف‌شده' : ({image:'عکس', voice:'پیام صوتی', loc:'موقعیت'})[m.kind] || esc(m.data.slice(0, 40));

function chat(id) {
  const r = db.requests.find(x => x.id === id);
  if (!r || !mineReqs().includes(r)) return chats();
  const b = book(r.adId), other = r.buyer === me ? b.owner : r.buyer;
  const bothLoc = [b.owner, r.buyer].every(u => r.msgs.some(m => m.from === u && m.kind === 'loc'));
  const closed = !r.done && doneReq(r.adId);
  let status = 'بعد از اینکه هر دو نفر موقعیت فرستادید، تأیید تحویل فعال می‌شود.';
  if (r.done) status = `✅ ${b.type} کتاب با تأیید هر دو طرف انجام شد.`;
  else if (closed) status = 'این کتاب به فرد دیگری تحویل داده شده است.';
  else if (bothLoc) status = r.ok[me] ? 'تأیید شما ثبت شد. منتظر تأیید طرف مقابل.' : '<button class="btn gold" id="confirm">تأیید تحویل کتاب</button>';
  app.innerHTML = `<section class="panel chat"><h2>${esc(b.title)}، گفت‌وگو با ${USERS[other]}</h2>
    <div class="msgs">${r.msgs.map(m => {
      const q = r.msgs.find(x => x.id === m.reply);
      return `<div class="msg ${m.from === me ? 'own' : ''}">${q ? `<blockquote>${preview(q)}</blockquote>` : ''}${content(m)}
        <div class="tools"><button data-reply="${m.id}">پاسخ</button>${m.from !== me ? (m.reported ? '<span>گزارش شد</span>' : `<button data-report="${m.id}">گزارش</button>`) : ''}</div></div>`;
    }).join('')}</div>
    <div class="status">${status}</div><div id="quote"></div>
    <form id="send"><input id="text" placeholder="پیام بنویسید" autocomplete="off"><button class="btn">ارسال</button></form>
    <div class="actions"><label class="btn">عکس<input type="file" id="photo" accept="image/*" hidden></label><button class="btn" id="voice">ضبط صدا</button><button class="btn" id="loc">ارسال موقعیت</button></div></section>`;
  const $ = x => document.getElementById(x);
  const box = app.querySelector('.msgs'); box.scrollTop = box.scrollHeight;
  const quote = () => { const q = r.msgs.find(x => x.id === replyTo); $('quote').innerHTML = q ? `<blockquote>پاسخ به: ${preview(q)}</blockquote>` : ''; };
  quote();
  const send = (kind, data) => {
    db = load();
    db.requests.find(x => x.id === id).msgs.push({id:'m' + Date.now(), from:me, kind, data, reply:replyTo});
    replyTo = null;
    if (save() && location.hash === '#chat/' + id) chat(id);
  };
  box.onclick = e => {
    const {reply, report} = e.target.dataset;
    if (reply) { replyTo = reply; quote(); $('text').focus(); }
    if (report) { r.msgs.find(m => m.id === report).reported = me; if (save()) chat(id); }
  };
  $('send').onsubmit = e => { e.preventDefault(); const t = $('text').value.trim(); if (t) send('text', t); };
  $('photo').onchange = async e => {
    try { send('image', await shrink(e.target.files[0])); } catch { alert('عکس خوانده نشد.'); }
  };
  $('loc').onclick = () => navigator.geolocation.getCurrentPosition(
    p => send('loc', p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5)),
    () => alert('دسترسی به موقعیت داده نشد.'));
  $('voice').onclick = async () => {
    if (recorder) return recorder.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true}), parts = [];
      const rec = recorder = new MediaRecorder(stream);
      rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); recorder = null;
        if (rec.cancelled) return;
        const fr = new FileReader();
        fr.onload = () => send('voice', fr.result);
        fr.readAsDataURL(new Blob(parts, {type:rec.mimeType}));
      };
      rec.start(); $('voice').textContent = '⏹ توقف و ارسال';
      setTimeout(() => rec.state === 'recording' && rec.stop(), 30000);
    } catch { alert('دسترسی به میکروفون ممکن نشد.'); }
  };
  if ($('confirm')) $('confirm').onclick = () => {
    r.ok[me] = true;
    r.done = !!(r.ok[b.owner] && r.ok[r.buyer]);
    if (save()) chat(id);
  };
}

const history = id => '<h3>درخواست‌های این آگهی</h3>' + (db.requests.filter(r => r.adId === id).map(r =>
  `<p class="row">${USERS[r.buyer]}: ${r.done ? 'تحویل تأیید شده' : 'در حال گفت‌وگو'}</p>`).join('') || '<p>درخواستی ثبت نشده.</p>');

function admin() {
  if (me !== 'admin') return home();
  const users = Object.keys(USERS).filter(u => u !== 'admin').map(u =>
    `<p class="row">${USERS[u]}: ${books().filter(a => a.owner === u).length.toLocaleString('fa-IR')} آگهی، ${db.requests.filter(x => x.buyer === u).length.toLocaleString('fa-IR')} درخواست، کیف پول ${money(db.wallet[u] || 0)}</p>`);
  const done = db.requests.filter(r => r.done).map(r => { const b = book(r.adId); return `<a class="row" href="#book/${b.id}">${esc(b.title)} (${b.type}): از ${USERS[b.owner]} به ${USERS[r.buyer]}</a>`; });
  const reports = db.requests.flatMap(r => r.msgs.filter(m => m.reported).map(m =>
    `<div class="row"><a href="#book/${r.adId}"><b>${esc(book(r.adId).title)}</b></a><br><small>فرستنده: ${USERS[m.from]}، گزارش‌دهنده: ${USERS[m.reported]}</small><div>${content(m)}</div>
    <details><summary>مشاهده‌ی کل گفت‌وگو</summary>${r.msgs.map(x => `<div class="row ${x.id === m.id ? 'flag' : ''}"><small>${USERS[x.from]}</small><div>${content(x)}</div></div>`).join('')}</details>
    ${m.verdict ? `<b>${m.verdict === 'ok' ? 'تأیید شد و پیام حذف شد' : 'گزارش رد شد'}</b>` : `<button class="btn gold" data-m="${m.id}" data-v="ok">تأیید گزارش</button> <button class="btn" data-m="${m.id}" data-v="no">رد گزارش</button>`}</div>`));
  app.innerHTML = panel('کاربران', users) + panel('تحویل‌های تأییدشده', done) + panel('پیام‌های گزارش‌شده', reports);
  app.querySelectorAll('[data-v]').forEach(btn => btn.onclick = () => {
    db.requests.flatMap(r => r.msgs).find(m => m.id === btn.dataset.m).verdict = btn.dataset.v;
    if (save()) admin();
  });
}

const FIELDS = {title:'نام کتاب', author:'نویسنده', cat:'دسته‌بندی', type:'نوع واگذاری', cond:'وضعیت', desc:'توضیحات'};
function editAd(id) {
  const b = book(id);
  if (!b || b.owner !== me) return home();
  const pick = (name, list) => `<label>${FIELDS[name]}<select name="${name}">${list.map(v => `<option ${v === b[name] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
  app.innerHTML = `<form class="panel" id="f"><h1>ویرایش آگهی</h1>
    <label>نام کتاب<input name="title" value="${esc(b.title)}" required></label>
    <label>نویسنده<input name="author" value="${esc(b.author)}" required></label>
    ${pick('cat', cats)}${pick('type', ['مبادله','امانت','اهدا'])}${pick('cond', ['در حد نو','خوب','استفاده‌شده'])}
    <label>توضیحات<textarea name="desc" required>${esc(b.desc)}</textarea></label>
    <label>تصویر جلد جدید (اختیاری)<input type="file" name="cover" accept="image/*"></label>
    <button class="btn">ذخیره‌ی تغییرات</button></form>`;
  document.getElementById('f').onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(e.target), change = {}, lines = [];
    for (const k in FIELDS) {
      const v = d.get(k).trim();
      if (v !== b[k]) { change[k] = v; lines.push(`${FIELDS[k]}: «${b[k]}» ← «${v}»`); }
    }
    if (d.get('cover').size) {
      try { change.img = await shrink(d.get('cover')); } catch { return alert('فایل تصویر خوانده نشد.'); }
      lines.push('تصویر جلد عوض شد');
    }
    if (lines.length) {
      db = load();
      db.edits[id] = {...db.edits[id], ...change};
      const to = ['admin', ...new Set(db.requests.filter(r => r.adId === id).map(r => r.buyer))];
      db.notices.push({adId:id, by:me, to, seen:[], lines});
      if (!save()) return;
    }
    location.hash = 'book/' + id;
  };
}

const myNotices = () => db.notices.filter(n => n.to.includes(me));
function notices() {
  const list = myNotices();
  app.innerHTML = panel('اعلان‌ها', [...list].reverse().map(n =>
    `<div class="row ${n.seen.includes(me) ? '' : 'flag'}"><a href="#book/${n.adId}"><b>${USERS[n.by]} آگهی «${esc(book(n.adId).title)}» را ویرایش کرد</b></a>${n.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`));
  list.forEach(n => n.seen.includes(me) || n.seen.push(me));
  save();
  badge();
}
const badge = () => {
  const n = myNotices().filter(x => !x.seen.includes(me)).length;
  document.getElementById('bell').textContent = 'اعلان‌ها' + (n ? ` (${n.toLocaleString('fa-IR')})` : '');
};

function route() {
  modal.close();
  if (recorder) { recorder.cancelled = true; recorder.stop(); }
  const [page, id] = location.hash.slice(1).split('/');
  ({edit:editAd, notices, wallet, book:detail, new:newAd, mine, chats, chat, admin}[page] || home)(id);
  badge();
}
who.innerHTML = Object.entries(USERS).map(([k,v]) => `<option value="${k}">${v}</option>`).join('');
who.value = me;
const nav = () => document.body.classList.toggle('is-admin', me === 'admin');
who.onchange = () => { me = who.value; sessionStorage.setItem('me', me); replyTo = null; nav(); location.hash = me === 'admin' ? 'admin' : 'home'; route(); };
addEventListener('hashchange', () => { replyTo = null; route(); scrollTo(0, 0); });
// به‌روزرسانی زنده وقتی کاربر دیگر در تب دیگری است
addEventListener('storage', () => {
  db = load();
  badge();
  if (recorder || !location.hash.startsWith('#chat')) return;
  const text = document.getElementById('text')?.value;
  route();
  if (text) document.getElementById('text').value = text;
});
nav(); route();
