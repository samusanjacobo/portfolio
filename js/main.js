// Contador de visitas. Los datos se ven en https://samusanjacobo.goatcounter.com
const GOATCOUNTER = 'samusanjacobo';

// Formulario de contacto: los mensajes llegan al correo por https://web3forms.com
// Esta clave es pública, no es una contraseña. Si se deja vacía, el formulario abre el correo del visitante.
const WEB3FORMS = '13da05ba-16c1-494f-a340-c87fb6d3697f';

const $ = id => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } },
};
const RED = '#c42a17';
const rubber = (d, max) => Math.sign(d) * max * (1 - Math.exp(-Math.abs(d) / max));

$('year').textContent = new Date().getFullYear();

/* ── Inglés / español ── */
const t = en => root.lang === 'es' && ES[en] || en;
const words = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode, en = node.data.trim();
  if (ES[en]) words.push(() => { node.data = node.data.replace(node.data.trim(), () => t(en)); });
}
document.querySelectorAll('[aria-label]').forEach(el => {
  const en = el.getAttribute('aria-label');
  words.push(() => el.setAttribute('aria-label', t(en)));
});
document.querySelectorAll('img[data-es]').forEach(im => {
  const en = im.alt;
  words.push(() => { im.alt = root.lang === 'es' ? im.dataset.es : en; });
});
document.querySelectorAll('.cta').forEach(a => {
  const to = a.href.split('?')[0];
  words.push(() => { a.href = `${to}?subject=${encodeURIComponent(t('Photo or video project'))}`; });
});
const enTitle = document.title, meta = document.querySelector('meta[name=description]'), enMeta = meta.content;
words.push(() => { document.title = t(enTitle); meta.content = t(enMeta); });
function setLang(lang) {
  root.lang = lang;
  words.forEach(w => w());
  root.classList.remove('wait');
}
setLang(root.lang);
$('lang').addEventListener('click', () => {
  const next = root.lang === 'es' ? 'en' : 'es';
  store.set('lang', next);
  setLang(next);
});

/* ── Partículas ── */
let bits = [], canvas, ctx;
function sparks(x, y, colors, n = 26) {
  if (calm.matches) return;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'sparks';
    canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d');
  }
  if (!bits.length) {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    (document.querySelector('dialog[open]') || document.body).append(canvas); // encima de la ventana abierta
    requestAnimationFrame(drawSparks);
  }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, s: 3 + Math.random() * 7, life: 1, c: colors[i % colors.length] });
  }
}
let sparkTime = 0;
function drawSparks(now) {
  const dt = Math.min((now - sparkTime) / 16.7, 3) || 1;
  sparkTime = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const b of bits) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .28 * dt; b.vx *= .98; b.life -= .024 * dt;
    ctx.globalAlpha = Math.max(b.life, 0);
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
  }
  bits = bits.filter(b => b.life > 0);
  if (bits.length) requestAnimationFrame(drawSparks); else canvas.remove();
}
// Con el teclado no hay coordenadas del ratón: se usa el centro del botón.
const origin = e => {
  const r = e.currentTarget.getBoundingClientRect();
  return e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.x + r.width / 2, r.y + r.height / 2];
};
document.querySelectorAll('.cta').forEach(a => a.addEventListener('click', e =>
  sparks(...origin(e), a.closest('.top') ? [RED, '#fc8122', '#05718b'] : ['#fff', '#fc8122', '#121211'], 40)));

/* ── Tema claro / oscuro ── */
const themeBtn = $('theme');
function paintTheme(t) {
  root.dataset.theme = t;
  themeBtn.setAttribute('aria-checked', t === 'dark');
  document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#1a1a18' : '#dcddd2';
}
paintTheme(root.dataset.theme);
themeBtn.addEventListener('click', e => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', next);
  const [x, y] = origin(e);
  if (!document.startViewTransition || calm.matches) return paintTheme(next);
  const t = document.startViewTransition(() => paintTheme(next));
  t.ready.then(() => {
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => { });
});
// Si no has elegido tema, sigue al del dispositivo aunque cambie con la página abierta.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  if (!store.get('theme')) paintTheme(e.matches ? 'dark' : 'light');
});

/* ── Skeleton mientras carga ── */
function skeleton(box, media) {
  if (media.complete && media.naturalWidth) return;
  box.classList.remove('loaded');
  box.classList.add('loading');
  const done = () => { box.classList.remove('loading'); box.classList.add('loaded'); };
  media.addEventListener('load', done, { once: true });
  media.addEventListener('error', done, { once: true });
}
document.querySelectorAll('.door, .ph, .portrait').forEach(b => skeleton(b, b.querySelector('img')));

/* ── Muro masonry ── */
const wall = $('wall');
const photos = [...wall.querySelectorAll('.ph')];
let shown = photos;
function layout() {
  const W = wall.clientWidth, gap = parseFloat(getComputedStyle(wall).columnGap) || 8;
  const n = W < 700 ? 2 : W < 1100 ? 3 : 4, cw = (W - gap * (n - 1)) / n;
  const h = Array(n).fill(0), last = Array(n).fill(null), tail = h.map(() => []);
  const boxes = shown.map(el => {
    const r = parseFloat(el.style.getPropertyValue('--r'));
    let c = h.indexOf(Math.min(...h)), span = 1;
    if (el.classList.contains('wide')) {
      // Dos columnas vecinas con alturas parecidas; la más corta se estira para no dejar huecos.
      let best = 0;
      const cost = i => Math.max(h[i], h[i + 1]) + 2 * Math.abs(h[i] - h[i + 1]);
      for (let i = 1; i < n - 1; i++) if (cost(i) < cost(best)) best = i;
      const low = h[best] < h[best + 1] ? best : best + 1, diff = Math.abs(h[best] - h[best + 1]);
      if (diff < 1 || (last[low] && last[low].span === 1 && diff < last[low].h * .35)) {
        if (diff >= 1) { last[low].h += diff; h[low] += diff; }
        c = best; span = 2;
      }
    }
    const w = cw * span + gap * (span - 1);
    const box = { el, x: c * (cw + gap), y: h[c], w, h: w / r, span };
    for (let i = c; i < c + span; i++) { h[i] = box.y + box.h + gap; last[i] = box; tail[i] = span > 1 ? [] : [...tail[i], box]; }
    return box;
  });
  // Para que el muro acabe recto, el ajuste se reparte entre las fotos sueltas del final de cada columna.
  const used = h.filter(Boolean), end = used.reduce((a, b) => a + b, 0) / used.length;
  tail.forEach((col, i) => {
    // Una foto ancha también se estira si es la última de sus dos columnas.
    if (!col.length && last[i] && last[i] === last[i + 1]) col = [last[i]];
    if (!col.length) return;
    const sum = col.reduce((a, b) => a + b.h, 0);
    const k = Math.min(Math.max((sum + end - h[i]) / sum, .6), 1.75);
    let y = col[0].y;
    for (const b of col) { b.y = y; b.h *= k; y += b.h + gap; }
  });
  const bottom = Math.max(0, ...boxes.map(b => b.y + b.h));
  for (const b of boxes) {
    b.el.style.width = b.w + 'px';
    b.el.style.height = b.h + 'px';
    b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
    b.el.classList.add('set');
  }
  wall.style.height = bottom + 'px';
}
layout();
let wallW = wall.clientWidth;
new ResizeObserver(() => {
  if (wall.clientWidth !== wallW) { wallW = wall.clientWidth; layout(); }
}).observe(wall);

const filterBtns = document.querySelectorAll('.filters button');
function filter(album) {
  shown = photos.filter(p => album === 'all' || p.dataset.album === album);
  photos.forEach(p => p.classList.toggle('off', !shown.includes(p)));
  filterBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === album));
  wall.classList.add('moving');
  layout();
  setTimeout(() => wall.classList.remove('moving'), 650);
}
const tones = album => photos.filter(p => p.dataset.album === album || album === 'all').slice(0, 6).map(p => p.style.getPropertyValue('--tone'));
filterBtns.forEach(b => b.addEventListener('click', e => {
  sparks(...origin(e), tones(b.dataset.filter), 18);
  filter(b.dataset.filter);
}));
document.querySelectorAll('.door').forEach(a => a.addEventListener('click', () => filter(a.dataset.filter)));

/* ── Progreso de lectura, con el color de la foto que tienes delante ── */
const bar = $('progress');
const menu = [...document.querySelectorAll('.top nav a')];
let ticking = false;
function onScroll() {
  ticking = false;
  const max = root.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  // Marca en el menú la sección en la que estás.
  let here = '';
  for (const a of menu) if ($(a.hash.slice(1)).getBoundingClientRect().top < innerHeight * .35) here = a.hash;
  menu.forEach(a => a.hash === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();
const vivid = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(...c) - Math.min(...c) > 60;
};
const toneObs = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  const t = e.target.style.getPropertyValue('--tone');
  root.style.setProperty('--bar', t && vivid(t) ? t : 'var(--red)');
}), { rootMargin: '-49% 0px -49% 0px' });
[...photos, $('contact'), document.querySelector('.board')].forEach(p => toneObs.observe(p));

/* ── Viaje animado hasta la sección ── */
let trip = 0;
function travel(el) {
  const from = scrollY, id = ++trip;
  // Descuenta la cabecera y el aire que cada sección deja por encima.
  const goal = () => Math.max(0, Math.min(root.scrollHeight - innerHeight,
    el.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(el).paddingTop) - 80));
  if (calm.matches) return scrollTo({ top: goal(), behavior: 'instant' });
  const ms = Math.min(1700, 750 + Math.abs(goal() - from) * .18), start = performance.now();
  const step = now => {
    if (id !== trip) return;
    const t = Math.min(Math.max((now - start) / ms, 0), 1);
    const ease = t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
    scrollTo({ top: from + (goal() - from) * ease, behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// Si mueves la página tú, el viaje se para.
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(n => addEventListener(n, () => trip++, { passive: true }));
document.querySelectorAll('.top nav a, .door').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const el = $(a.hash.slice(1));
  if (location.hash !== a.hash) history.pushState(null, '', a.hash);
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  travel(el);
}));

/* ── El botón de la cabecera aparece cuando no hay otro igual a la vista ── */
const topCta = $('topCta'), inView = new Set();
const ctaObs = new IntersectionObserver(list => {
  list.forEach(e => e.isIntersecting ? inView.add(e.target) : inView.delete(e.target));
  const on = !inView.size;
  topCta.classList.toggle('on', on);
  topCta.tabIndex = on ? 0 : -1;
  topCta.setAttribute('aria-hidden', !on);
});
document.querySelectorAll('#page .cta').forEach(c => ctaObs.observe(c));

/* ── Rebote elástico al llegar arriba o abajo ──
   Apple y Android ya lo traen de serie; aquí se añade para rueda y trackpad en el resto. */
if (!/Mac|iPhone|iPad/.test(navigator.platform)) {
  const page = $('page');
  let raw = 0, pos = 0, vel = 0, hold = 0, running = false;
  const step = () => {
    if (performance.now() > hold) raw = 0;
    vel = (vel + (rubber(raw, 110) - pos) * .12) * .72;
    pos += vel;
    if (!raw && Math.abs(pos) < .3 && Math.abs(vel) < .3) {
      pos = vel = 0; running = false; page.style.transform = '';
      return;
    }
    page.style.transform = `translateY(${pos}px)`;
    requestAnimationFrame(step);
  };
  addEventListener('wheel', e => {
    if (calm.matches || e.ctrlKey || document.querySelector('dialog[open]')) return;
    const atTop = scrollY <= 0 && e.deltaY < 0;
    const atEnd = scrollY >= root.scrollHeight - innerHeight - 1 && e.deltaY > 0;
    if (!atTop && !atEnd) return;
    raw = Math.max(-300, Math.min(300, raw - e.deltaY * .6));
    hold = performance.now() + 90;
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: true });
}

/* ── Clips: vídeo mudo encima de su portada, solo mientras se ve ── */
function addClip(parent, src) {
  const v = document.createElement('video');
  v.muted = v.loop = v.playsInline = true;
  v.setAttribute('aria-hidden', 'true');
  v.src = src;
  parent.append(v);
  v.play().catch(() => { });
  return v;
}
const dropClip = parent => {
  const v = parent.querySelector('video');
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
};
const clipObs = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting || calm.matches) dropClip(e.target);
  else if (!e.target.querySelector('video')) addClip(e.target, e.target.dataset.video);
}), { threshold: .2 });
photos.filter(p => p.dataset.video).forEach(p => clipObs.observe(p));

/* ── Visor ── */
const lb = $('lb'), stage = $('lbStage'), box = $('lbBox'), big = $('lbImg');
let at = 0;
function show() {
  const el = shown[at], im = el.querySelector('img');
  box.style.setProperty('--r', im.getAttribute('width') / im.getAttribute('height'));
  big.removeAttribute('srcset');
  big.src = el.href;
  big.alt = im.alt;
  box.classList.remove('loading', 'loaded');
  skeleton(box, big);
  dropClip(box);
  if (el.dataset.video) {
    const v = addClip(box, el.dataset.video);
    if (calm.matches) { v.pause(); v.controls = true; v.removeAttribute('aria-hidden'); }
  }
  $('lbName').textContent = t(el.dataset.name);
  $('lbCount').textContent = `${at + 1} ${t('of')} ${shown.length}`;
  $('lbPrev').disabled = at === 0;
  $('lbNext').disabled = at === shown.length - 1;
  $('lbProgress').style.transform = `scaleX(${(at + 1) / shown.length})`;
  if (shown[at + 1]) new Image().src = shown[at + 1].href;
}
function slide(from) {
  if (!calm.matches) box.animate({ transform: [`translateX(${from}px)`, 'none'] }, { duration: 450, easing: 'cubic-bezier(.22,1.3,.36,1)' });
}
function go(d) {
  if (!shown[at + d]) return slide(d * -40);
  at += d; show(); slide(d * 60);
}
wall.addEventListener('click', e => {
  const el = e.target.closest('.ph');
  if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  at = shown.indexOf(el);
  lb.showModal();
  root.style.overflow = 'hidden';
  show();
});
lb.addEventListener('close', () => {
  dropClip(box);
  root.style.overflow = '';
  shown[at].focus({ preventScroll: true });
  shown[at].scrollIntoView({ block: 'nearest', behavior: 'instant' });
});
$('lbClose').addEventListener('click', () => lb.close());
$('lbPrev').addEventListener('click', () => go(-1));
$('lbNext').addEventListener('click', () => go(1));
lb.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') go(-1);
  if (e.key === 'ArrowRight') go(1);
});
let startX = null, dx = 0;
stage.addEventListener('pointerdown', e => {
  if (e.button || !e.isPrimary) return;
  startX = e.clientX; dx = 0; stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (startX === null) return;
  dx = e.clientX - startX;
  const edge = !shown[at + (dx > 0 ? -1 : 1)];
  box.style.transform = `translateX(${edge ? rubber(dx, 90) : dx}px)`;
});
const drop = cancel => {
  if (startX === null) return;
  const moved = dx, d = dx > 0 ? -1 : 1;
  startX = null; dx = 0; box.style.transform = '';
  if (cancel || Math.abs(moved) < 60 || !shown[at + d]) return moved && slide(rubber(moved, 90));
  go(d);
};
stage.addEventListener('pointerup', () => drop(false));
stage.addEventListener('pointercancel', () => drop(true));

/* ── Cuestionario de contacto ── */
const brief = $('brief'), briefForm = $('briefForm'), briefDone = $('briefDone'), sendBtn = $('briefSend');
document.querySelectorAll('.cta').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  briefForm.hidden = false;
  briefDone.hidden = true;
  brief.showModal();
  brief.scrollTop = 0;
  root.style.overflow = 'hidden';
}));
brief.addEventListener('close', () => { root.style.overflow = ''; });
brief.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => brief.close()));
// Pulsar fuera también cierra; lo escrito se conserva por si vuelves a abrir.
brief.addEventListener('pointerdown', e => { if (e.target === brief) brief.close(); });

const briefMailto = d => {
  const body = [d.message, '', d.name, d.email, d.phone].filter((x, i) => x || i === 1).join('\n');
  return `${$('heroCta').href.split('?')[0]}?subject=${encodeURIComponent(`${d.type}: ${d.name}`)}&body=${encodeURIComponent(body)}`;
};
function briefFinish(d, title, text) {
  $('briefThanks').textContent = `${t(title)} ${d.name.split(/\s+/)[0]}`;
  $('briefReply').textContent = text;
  briefForm.hidden = true;
  briefDone.hidden = false;
  brief.scrollTop = 0;
  $('briefThanks').focus();
}
briefForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (sendBtn.disabled) return;
  const d = Object.fromEntries([...new FormData(briefForm)].map(([k, v]) => [k, v.trim()]));
  $('briefError').hidden = true;
  if (!WEB3FORMS) {
    location.href = briefMailto(d);
    return briefFinish(d, 'Almost there,', t('Your email app should have opened with the message ready. Just press send.'));
  }
  sendBtn.disabled = true;
  sendBtn.textContent = t('Sending…');
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        access_key: WEB3FORMS,
        from_name: 'Portfolio',
        subject: `${d.type}: ${d.name}`,
        name: d.name,
        email: d.email,
        'Teléfono': d.phone || 'No lo ha dejado',
        'Quiere': d.type,
        message: d.message,
        'Idioma': root.lang === 'es' ? 'Español' : 'Inglés',
        botcheck: 'botcheck' in d,
      }),
    });
    if (!res.ok || !(await res.json()).success) throw new Error('envío');
    const r = brief.getBoundingClientRect();
    briefFinish(d, 'Thanks,', `${t('Got it. I’ll write back to')} ${d.email}`);
    sparks(r.x + r.width / 2, r.y + r.height / 3, [RED, '#fc8122', '#05718b'], 40);
    briefForm.reset();
  } catch {
    $('briefMail').href = briefMailto(d);
    $('briefError').hidden = false;
  }
  sendBtn.disabled = false;
  sendBtn.textContent = t('Send');
});

/* ── Reel y cookies: Vimeo no se carga hasta que hay permiso ── */
const notice = $('cookies');
function playReel() {
  const reel = $('reel'), f = document.createElement('iframe');
  f.src = 'https://player.vimeo.com/video/1022295533?autoplay=1&title=0&byline=0&portrait=0&dnt=1';
  f.allow = 'autoplay; fullscreen; picture-in-picture';
  f.title = 'Samuel Cobo, showreel';
  reel.replaceChildren(f);
  skeleton(reel, f);
  f.focus();
}
$('play').addEventListener('click', () => {
  if (store.get('vimeo') === 'yes') return playReel();
  $('ask').hidden = false;
  $('askYes').focus();
});
$('askYes').addEventListener('click', playReel);
if (!store.get('vimeo')) notice.hidden = false;
$('cookieOpen').addEventListener('click', () => { notice.hidden = false; notice.querySelector('button').focus(); });
notice.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
  store.set('vimeo', b.dataset.vimeo);
  notice.hidden = true;
}));

/* ── Visitas, sin cookies ── */
if (GOATCOUNTER && !navigator.webdriver && !/^(localhost|127\.|\[::1\])/.test(location.hostname)) {
  const q = new URLSearchParams({ p: location.pathname, t: document.title, r: document.referrer });
  navigator.sendBeacon(`https://${GOATCOUNTER}.goatcounter.com/count?${q}`);
}
