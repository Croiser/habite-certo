const WA = '5545999960366';
// a página de origem vai junto na mensagem, para saber quais páginas trazem clientes
const ORIGEM = document.body.dataset.origem;
const waURL = m => `https://wa.me/${WA}?text=${encodeURIComponent(ORIGEM ? `${m}\n\n(Vim pela página: ${ORIGEM})` : m)}`;
document.querySelectorAll('.wa-link').forEach(a => { a.href = waURL(a.dataset.msg || 'Olá!'); a.target = '_blank'; a.rel = 'noopener'; });
document.getElementById('y').textContent = new Date().getFullYear();

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// counters
const co = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; co.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || ''; let t0;
  const tick = t => { t0 ??= t; const p = Math.min((t - t0) / 1600, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), { threshold: .5 });
document.querySelectorAll('[data-count]').forEach(el => co.observe(el));

// cursor glow + spotlight on service cards
const glow = document.querySelector('.cursor-glow');
const fine = matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (glow && !fine) glow.style.display = 'none';
addEventListener('pointermove', e => { if (fine && glow) { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; } });
document.querySelectorAll('.svc').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}));

// 3D tilt hero card
const tilt = document.getElementById('tilt');
if (fine && tilt) {
  tilt.addEventListener('pointermove', e => {
    const r = tilt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    tilt.style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
  });
  tilt.addEventListener('pointerleave', () => tilt.style.transform = '');
}

// nav: mobile menu toggle (sem onclick inline, compatível com CSP)
const menu = document.getElementById('menu'), mbtn = document.querySelector('.menu-btn');
if (menu && mbtn) {
  mbtn.addEventListener('click', () => { const o = menu.classList.toggle('open'); mbtn.setAttribute('aria-expanded', o); });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); mbtn.setAttribute('aria-expanded', 'false'); }));
}

// quiz: 3 perguntas + resultado, com voltar e refazer
const quiz = document.querySelector('.quiz');
if (quiz) {
  const steps = [...quiz.querySelectorAll('.q-step')], bar = document.getElementById('qbar'), prog = quiz.querySelector('.q-progress');
  const back = quiz.querySelector('.q-back'), reset = quiz.querySelector('.q-reset'), send = document.getElementById('qsend');
  const rtitle = document.getElementById('rtitle'), rtext = document.getElementById('rtext');
  const def = { t: rtitle.textContent, x: rtext.textContent }, last = steps.length - 1, answers = [];
  let i = 0;
  const go = n => {
    steps[i].classList.remove('on'); i = n; steps[i].classList.add('on');
    bar.style.width = (i / last * 100) + '%'; prog.setAttribute('aria-valuenow', i);
    back.hidden = i === 0; reset.hidden = i !== last;
    if (i === last) {
      const ok = answers[1]?.includes('tudo averbado') && answers[2]?.endsWith('Sim');
      rtitle.textContent = ok ? 'Ótimo sinal! Vale uma conferência rápida' : def.t;
      rtext.textContent = ok ? 'Pelo que respondeu, seu imóvel parece em ordem. Envie para o engenheiro confirmar antes de vender ou financiar.' : def.x;
      send.href = waURL('Olá! Fiz o diagnóstico no site:\n• ' + answers.slice(0, last).join('\n• '));
      send.target = '_blank'; send.rel = 'noopener';
    }
    // marca a opção já escolhida ao voltar
    steps.forEach((s, k) => s.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', answers[k] === `${s.dataset.q}: ${b.textContent}`)));
    (steps[i].querySelector('h3') || steps[i]).focus({ preventScroll: true });
  };
  steps.forEach((s, idx) => {
    const h = s.querySelector('h3'); if (h) h.tabIndex = -1;
    s.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { answers[idx] = `${s.dataset.q}: ${b.textContent}`; go(idx + 1); }));
  });
  back.addEventListener('click', () => go(i - 1));
  reset.addEventListener('click', () => { answers.length = 0; go(0); });
}

// checklist de documentos: progresso, salva no aparelho, imprime e envia no WhatsApp
const ck = document.getElementById('checklist');
if (ck) {
  const boxes = [...ck.querySelectorAll('input[type=checkbox]')], KEY = 'hc-checklist';
  const cnt = document.getElementById('ck-count'), cbar = document.getElementById('ck-bar'), cprog = ck.querySelector('.q-progress'), csend = document.getElementById('ck-send');
  try { const saved = JSON.parse(localStorage.getItem(KEY) || '[]'); boxes.forEach(b => { b.checked = saved.includes(b.value); }); } catch { }
  const upd = () => {
    const have = boxes.filter(b => b.checked).map(b => b.value), miss = boxes.filter(b => !b.checked).map(b => b.value);
    cnt.textContent = `${have.length} de ${boxes.length} itens`;
    cbar.style.width = (have.length / boxes.length * 100) + '%'; cprog.setAttribute('aria-valuenow', have.length);
    let m = 'Olá! Fiz o checklist de documentos no site.';
    if (have.length) m += '\n\nJá tenho:\n• ' + have.join('\n• ');
    if (miss.length) m += '\n\nAinda não tenho:\n• ' + miss.join('\n• ');
    csend.href = waURL(m);
    try { localStorage.setItem(KEY, JSON.stringify(have)); } catch { }
  };
  boxes.forEach(b => b.addEventListener('change', upd)); upd();
  document.getElementById('ck-print').addEventListener('click', () => print());
}
