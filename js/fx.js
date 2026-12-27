// جلوه‌های ظاهری؛ منطق سایت در app.js است
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) { e.target.classList.remove('wait'); seen.unobserve(e.target); }
}));

function decorate() {
  const hero = app.querySelector('.hero:not([data-fx])');
  if (hero) {
    hero.dataset.fx = 1;
    const title = hero.querySelector('h1'), intro = document.createElement('div');
    intro.className = 'intro';
    intro.append(title);
    intro.insertAdjacentHTML('beforeend', `<p>کتاب‌هایت را مبادله کن، امانت بده یا هدیه کن.</p>
      <a class="btn gold" href="#new">ثبت آگهی</a><a class="btn" href="#chats">گفت‌وگوها</a>
      <div class="stats"><span><b data-n="${books().length}">۰</b>کتاب</span><span><b data-n="${db.requests.filter(r => r.done).length}">۰</b>تحویل موفق</span></div>`);
    hero.prepend(intro);
    intro.insertAdjacentHTML('afterend', `<div class="stack" aria-hidden="true">${books().slice(0, 3).map(b => `<div>${cover(b)}</div>`).join('')}</div>`);
    intro.querySelectorAll('[data-n]').forEach(el => {
      const end = +el.dataset.n, start = performance.now();
      const step = t => {
        const p = Math.max(0, Math.min(1, (t - start) / 1200));
        el.textContent = Math.round(end * p).toLocaleString('fa-IR');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  app.querySelectorAll('.card:not([data-fx])').forEach(c => {
    c.dataset.fx = 1;
    c.classList.add('wait');
    seen.observe(c);
    c.onpointermove = e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 24 + 'deg');
      c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 14 + 'deg');
    };
  });
}
new MutationObserver(decorate).observe(app, {childList:true, subtree:true});
decorate();

const bar = document.body.appendChild(Object.assign(document.createElement('div'), {id:'bar'}));
addEventListener('scroll', () => bar.style.width = scrollY / (document.documentElement.scrollHeight - innerHeight || 1) * 100 + '%');
