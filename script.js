/* ==========================================================
   ACUARIO · script.js  (vanilla, sin librerías)
   Todo efecto es una mejora: si algo falla, el contenido queda visible.
   ========================================================== */
(() => {
'use strict';
window.__acuario = true;

/* ---- Único lugar con el número de WhatsApp (formato 52 + 10 dígitos) ---- */
const WHATSAPP_NUMBER = "525511281571";

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const safe = fn => { try { fn(); } catch (e) { /* una mejora que falla no debe romper el resto */ } };

/* ================= WhatsApp ================= */
const waLink = msg => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
function setWA(el, msg) {
  el.dataset.wa = msg;
  if (WHATSAPP_NUMBER) { el.href = waLink(msg); el.target = '_blank'; el.rel = 'noopener'; }
}
safe(() => {
  if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
  $$('[data-wa]').forEach(a => setWA(a, a.dataset.wa));
});

/* ================= Cargador ================= */
const loader = $('#loader');
let readyDone = false;
function setReady() {
  if (readyDone) return; readyDone = true;
  root.classList.add('ready');
  safe(() => $$('.hero h1 .w').forEach((w, i) => w.firstElementChild && w.style.setProperty('--i', i)));
}
safe(() => {
  const num = $('#ld-num'), fillEl = $('#ld-fill');
  const t0 = performance.now();
  const step = now => {
    const p = clamp((now - t0) / 1500);
    const e = 1 - Math.pow(1 - p, 3);
    if (num) num.textContent = String(Math.round(e * 100)).padStart(3, '0');
    if (fillEl) fillEl.style.height = (e * 100) + '%';
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => loader && loader.classList.add('done'), 1600);
  setTimeout(() => { if (loader) loader.style.display = 'none'; setReady(); }, 2250);
});
setTimeout(setReady, 3000);
// Los h1 .w necesitan su índice para el escalonado aun si el cargador falla
safe(() => $$('.hero h1 .w').forEach((w, i) => w.style.setProperty('--i', i)));

/* ================= Revelado + respaldo por geometría ================= */
const rvs = $$('.rv');
const reveal = e => e.classList.add('in');
safe(() => {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
    }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(e => io.observe(e));
  } else rvs.forEach(reveal);
});
function geoReveal() {
  const lim = innerHeight * .95;
  rvs.forEach(e => { if (!e.classList.contains('in') && e.getBoundingClientRect().top < lim) reveal(e); });
}
setTimeout(geoReveal, 2000);
setTimeout(geoReveal, 3500);

/* ================= Medidas de efectos anclados ================= */
const catalog = $('#catalogo'), galWrap = $('#gal-wrap'), galTrack = $('#gal-track'), galBar = $('#gal-bar');
const cards = $$('.card', galTrack || document);
let galOn = false, galDist = 0;
const almacen = $('#almacen'), triWrap = $('#tri-wrap'), triGrid = $('#tri-grid'), triCopy = $('#tri-copy');
const tps = $$('.tp', triGrid || document);
let triOn = false;

function measure() {
  safe(() => {
    galOn = !RM && innerWidth >= 900 && !!galTrack;
    catalog.classList.toggle('gal-on', galOn);
    if (galOn) {
      galTrack.style.transform = 'translate3d(0,0,0)';
      galDist = Math.max(0, galTrack.offsetWidth - innerWidth);
      galWrap.style.height = (galDist + innerHeight) + 'px';
    } else {
      galWrap.style.height = ''; galTrack.style.transform = '';
      cards.forEach(c => { c.style.removeProperty('--px'); const ci = $('.card-in', c); if (ci) ci.style.transform = ''; });
    }
  });
  safe(() => {
    triOn = !RM && innerWidth >= 700 && !!triWrap;
    almacen.classList.toggle('tri-on', triOn);
    if (!triOn) {
      tps.forEach(t => { t.style.transform = ''; const im = $('img', t); if (im) im.style.transform = ''; });
      triGrid.style.removeProperty('--gap'); triGrid.style.removeProperty('--rad');
      triCopy.style.opacity = ''; triCopy.classList.remove('vis');
    }
  });
}

/* ================= Manifiesto: palabras ================= */
const mf = $('#manifiesto'), mfPin = $('#mf-pin'), mfEmb = $('#mf-emb');
let mWords = [];
safe(() => {
  const p = $('#mf-text');
  const words = p.textContent.trim().split(/\s+/);
  p.textContent = '';
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'mw' + (/^(agua|tanque|puerta)\b/i.test(w.replace(/[^\wáéíóúñ]/gi, '')) ? ' k' : '');
    s.textContent = w;
    p.appendChild(s);
    if (i < words.length - 1) p.appendChild(document.createTextNode(' '));
    mWords.push(s);
  });
  if (!RM) { mf.classList.add('mf-on'); mWords.forEach(s => s.style.opacity = .14); }
});

/* ================= Medidor, cabecera, scroll-spy ================= */
const header = $('.site-header'), gauge = $('.gauge');
const topBar = $('#top-bar'), gFill = $('#gauge-fill'), gNum = $('#gauge-n');
const navLinks = $$('.nav a'), navDot = $('.nav-dot');
const spySecs = ['catalogo', 'calculadora', 'colores', 'almacen', 'mayoreo', 'cobertura', 'contacto'].map(id => $('#' + id)).filter(Boolean);
const themed = $$('[data-th]');
let activeLink = null;

const hero = $('#inicio'), tankPar = $('#tank-par'), heroLvl = $('#hero-lvl');
let heroProg = 0;

const band = $('#band-track');
let bandX = 0, bandDir = 1, bandSpeed = 1.1, bandVel = 0, lastY = scrollY, bandHover = false, bandW = 0;

const contact = $('#contacto'), fillEl = $('#fill');
const steps = $$('.step'), stepsFill = $('#steps-fill'), stepsBox = $('#steps');

let ticking = false;
const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };

function tick() {
  ticking = false;
  const y = scrollY, vh = innerHeight;
  const max = Math.max(1, root.scrollHeight - vh);
  const pr = clamp(y / max);

  /* medidor */
  if (topBar) topBar.style.transform = `scaleX(${pr})`;
  if (gFill) gFill.style.transform = `scaleY(${pr})`;
  if (gNum) gNum.textContent = Math.round(pr * 100);

  /* cabecera: encoge y tema claro/oscuro según la sección bajo ella */
  header.classList.toggle('shrink', y > 80);
  let th = 'dark', thG = 'dark';
  for (const s of themed) {
    const r = s.getBoundingClientRect();
    if (r.top <= 40 && r.bottom > 40) th = s.dataset.th;
    if (r.top <= vh / 2 && r.bottom > vh / 2) thG = s.dataset.th;
  }
  header.classList.toggle('on-light', th === 'light' && !document.body.classList.contains('menu-open'));
  if (gauge) gauge.classList.toggle('on-light', thG === 'light');

  /* scroll-spy + gota */
  let act = null;
  spySecs.forEach(s => { if (s.getBoundingClientRect().top <= vh * .4) act = s.id; });
  if (act !== activeLink) {
    activeLink = act;
    navLinks.forEach(a => a.classList.toggle('act', a.getAttribute('href') === '#' + act));
    const cur = navLinks.find(a => a.classList.contains('act'));
    if (cur && navDot) { navDot.style.opacity = 1; navDot.style.transform = `translateX(${cur.offsetLeft + cur.offsetWidth / 2}px)`; }
    else if (navDot) navDot.style.opacity = 0;
  }

  /* hero: parallax + nivel */
  safe(() => {
    const hr = hero.getBoundingClientRect();
    heroProg = clamp(-hr.top / Math.max(1, hr.height));
    if (!RM && tankPar) tankPar.style.transform = `translateY(${heroProg * -90}px) rotate(${heroProg * 7}deg)`;
  });

  /* manifiesto */
  if (mf.classList.contains('mf-on')) {
    const r = mfPin.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const n = mWords.length;
    mWords.forEach((s, i) => {
      const t = (i / n) * .85;
      s.style.opacity = (.14 + .86 * clamp((p * 1.08 - t) / .09)).toFixed(3);
    });
    if (mfEmb) mfEmb.style.transform = `rotate(${p * 180}deg)`;
  }

  /* galería horizontal anclada */
  if (galOn) {
    const r = galWrap.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    galTrack.style.transform = `translate3d(${-p * galDist}px,0,0)`;
    if (galBar) galBar.style.transform = `scaleX(${p})`;
    const reads = cards.map(c => { const b = c.getBoundingClientRect(); return (b.left + b.width / 2 - innerWidth / 2) / innerWidth; });
    cards.forEach((c, i) => {
      const d = clamp(reads[i], -1, 1);
      c.style.setProperty('--px', (-d * 8).toFixed(2) + '%');
      const ci = $('.card-in', c); if (ci) ci.style.transform = `rotateY(${(d * 6).toFixed(2)}deg)`;
    });
  }

  /* tríptico que se abre */
  if (triOn) {
    const r = triWrap.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const q = 1 - p, e = 1 - Math.pow(1 - p, 2);
    const qe = 1 - e;
    triGrid.style.setProperty('--gap', (3 * qe) + 'vw');
    triGrid.style.setProperty('--rad', (28 * qe) + 'px');
    const sc = .72 + .28 * e;
    const ty = [-7 * qe, 5 * qe, -7 * qe].map((v, i) => i === 0 ? -v * -1 * 0 + 7 * qe * -1 * -1 : v);
    // izquierda sube +7vh? el diseño: laterales ∓7vh, central +5vh
    const offs = [7 * qe, 5 * qe, -7 * qe];
    const rot = [14 * qe, 0, -14 * qe];
    tps.forEach((t, i) => {
      t.style.transform = `translateY(${offs[i]}vh) rotateY(${rot[i]}deg) scale(${sc})`;
      const im = $('img', t); if (im) im.style.transform = `scale(${1 + .15 * qe})`;
    });
    const v = clamp((p - .5) / .15) * (1 - clamp((p - .92) / .08) * 0);
    triCopy.style.opacity = clamp((p - .5) / .3).toFixed(3);
    triCopy.classList.toggle('vis', p > .6);
  }

  /* pasos de mayoreo */
  if (stepsBox) {
    const r = stepsBox.getBoundingClientRect();
    const p = clamp((vh * .75 - r.top) / Math.max(1, r.height));
    if (stepsFill) stepsFill.style.transform = `scaleY(${p})`;
    steps.forEach((s, i) => s.classList.toggle('on', p >= (i + .35) / steps.length));
  }

  /* contacto: sube el agua */
  if (fillEl) {
    const r = contact.getBoundingClientRect();
    const p = clamp((vh - r.top) / (r.height * .95));
    fillEl.style.transform = RM ? '' : `translateY(${(1 - p) * 100}%)`;
  }

  /* cinta: impulso por velocidad de scroll */
  const dy = y - lastY; lastY = y;
  bandVel = lerp(bandVel, clamp(dy, -60, 60) * .25, .2);
  if (dy !== 0) bandDir = dy > 0 ? 1 : -1;
}
addEventListener('scroll', req, { passive: true });
addEventListener('resize', () => { measure(); safe(sizeCanvas); req(); geoReveal(); });

/* cinta (bucle propio) */
safe(() => {
  if (!band || RM) return;
  band.classList.add('drv');
  const one = () => band.children[0].offsetWidth;
  band.parentElement.addEventListener('pointerenter', () => bandHover = true);
  band.parentElement.addEventListener('pointerleave', () => bandHover = false);
  let sv = 0;
  const loop = () => {
    bandW = one();
    sv = lerp(sv, bandHover ? 0 : (1 + Math.abs(bandVel) * 1.4) * bandDir, .08);
    bandX -= sv * bandSpeed;
    if (bandW) { if (bandX <= -bandW) bandX += bandW; if (bandX > 0) bandX -= bandW; }
    band.style.transform = `translate3d(${bandX}px,0,0)`;
    bandVel *= .94;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});

/* ================= Canvas del hero + agua del tanque ================= */
const cv = $('#hero-canvas'), ctx = cv ? cv.getContext('2d') : null;
let parts = [], cw = 0, ch = 0, heroVisible = true, mouse = { x: -999, y: -999 }, dpr = 1;
function sizeCanvas() {
  if (!cv) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  const r = hero.getBoundingClientRect();
  cw = r.width; ch = r.height;
  cv.width = cw * dpr; cv.height = ch * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = innerWidth < 700 ? 18 : 36;
  parts = Array.from({ length: n }, (_, i) => ({
    x: Math.random() * cw, y: Math.random() * ch, s: 4 + Math.random() * 10,
    v: .25 + Math.random() * .8, ph: Math.random() * 6.28, sq: i % 2 === 0, a: .25 + Math.random() * .5, ox: 0
  }));
}
function drawCanvas(t) {
  ctx.clearRect(0, 0, cw, ch);
  for (const p of parts) {
    p.y -= p.v;
    if (p.y < -20) { p.y = ch + 20; p.x = Math.random() * cw; }
    const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
    if (d < 120) p.ox += (dx / (d || 1)) * (120 - d) * .02;
    p.ox *= .95;
    const x = p.x + Math.sin(t / 1100 + p.ph) * 18 + p.ox;
    if (p.sq) { ctx.fillStyle = `rgba(34,225,240,${p.a})`; ctx.fillRect(x, p.y, p.s * .7, p.s * .7); }
    else { ctx.strokeStyle = `rgba(190,240,255,${p.a + .1})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, p.y, p.s * .6, 0, 6.283); ctx.stroke(); }
  }
}
safe(() => {
  sizeCanvas();
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }).observe(hero);
  if (heroLvl) heroLvl.classList.add('live');
  const loop = t => {
    if (heroVisible && !document.hidden) {
      if (!RM) drawCanvas(t);
      const base = .70 + .08 * Math.sin(t / 1800);
      heroLvl && heroLvl.style.setProperty('--lvl', (base + (1 - base) * clamp(heroProg * 1.6)).toFixed(4));
    }
    if (!RM) requestAnimationFrame(loop);
  };
  if (RM) { drawCanvas(0); heroLvl && heroLvl.style.setProperty('--lvl', .72); }
  else requestAnimationFrame(loop);
});

/* ================= Inclinación 3D, foco de luz, botones magnéticos ================= */
safe(() => {
  if (!FINE) return;
  $$('.tilt').forEach(el => {
    const max = parseFloat(el.dataset.tilt) || 8;
    const isCell = el.classList.contains('cell');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${((.5 - py) * max * 2).toFixed(2)}deg) rotateY(${((px - .5) * max * 2).toFixed(2)}deg)`;
      if (el.classList.contains('spot')) { el.style.setProperty('--mx', (px * 100) + '%'); el.style.setProperty('--my', (py * 100) + '%'); }
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      const dx = clamp((e.clientX - (r.left + r.width / 2)) * .18, -8, 8), dy = clamp((e.clientY - (r.top + r.height / 2)) * .18, -8, 8);
      b.style.translate = `${dx}px ${dy}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
  /* abanico del mayoreo */
  const fan = $('#fan');
  if (fan) {
    fan.addEventListener('pointermove', e => {
      const r = fan.getBoundingClientRect();
      fan.style.setProperty('--fx', (((e.clientX - r.left) / r.width - .5) * 14).toFixed(2) + 'deg');
      fan.style.setProperty('--fy', ((.5 - (e.clientY - r.top) / r.height) * 10).toFixed(2) + 'deg');
    });
    fan.addEventListener('pointerleave', () => { fan.style.setProperty('--fx', '0deg'); fan.style.setProperty('--fy', '0deg'); });
  }
});

/* ================= Cursor ================= */
safe(() => {
  if (!FINE || RM) return;
  const c = $('.cursor');
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('on'); });
  addEventListener('pointerdown', e => {
    const r = document.createElement('i'); r.className = 'ripple';
    r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 750);
  });
  document.addEventListener('pointerover', e => { c.classList.toggle('big', !!e.target.closest('a,button,label,input,select,textarea,summary')); });
  const loop = () => { x = lerp(x, tx, .2); y = lerp(y, ty, .2); c.style.transform = `translate3d(${x}px,${y}px,0)`; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});

/* ================= Menú móvil ================= */
safe(() => {
  const b = $('#burger'), m = $('#menu');
  const set = open => {
    m.classList.toggle('open', open); b.setAttribute('aria-expanded', open); m.setAttribute('aria-hidden', !open);
    b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open); document.body.style.overflow = open ? 'hidden' : '';
    req();
  };
  b.addEventListener('click', () => set(!m.classList.contains('open')));
  $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
});

/* ================= Calculadora ================= */
safe(() => {
  const ppl = $('#personas'), out = $('#personas-out'), lit = $('#litros'), gar = $('#garrafones');
  const cta = $('#calc-cta'), ctaL = $('#cta-l'), tank = $('#calc-tank'), lvl = $('#calc-lvl');
  const fmt = n => n.toLocaleString('es-MX');
  let shown = 1200, raf = 0, fastT = 0;
  const animate = to => {
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now();
    const f = now => {
      const p = clamp((now - t0) / 700), e = 1 - Math.pow(1 - p, 3);
      shown = Math.round(lerp(from, to, e));
      lit.textContent = fmt(shown); gar.textContent = fmt(Math.round(shown / 20)); ctaL.textContent = fmt(shown);
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };
  const update = () => {
    const n = +ppl.value, d = +($('input[name=dias]:checked') || { value: 2 }).value;
    const L = n * 150 * d;
    out.textContent = n;
    ppl.style.setProperty('--pct', ((n - 1) / 11 * 100) + '%');
    lvl.style.setProperty('--lvl', clamp(L / 5400, .04, 1).toFixed(3));
    tank.classList.add('fast'); clearTimeout(fastT); fastT = setTimeout(() => tank.classList.remove('fast'), 1100);
    if (RM) { lit.textContent = fmt(L); gar.textContent = fmt(Math.round(L / 20)); ctaL.textContent = fmt(L); shown = L; } else animate(L);
    setWA(cta, `Hola Acuario, somos ${n} personas y queremos ${d} día(s) de reserva (≈ ${fmt(L)} L). ¿Qué tinaco o cisterna me recomiendan?`);
  };
  ppl.addEventListener('input', update);
  $$('input[name=dias]').forEach(r => r.addEventListener('change', update));
  update();
});

/* ================= Colores ================= */
safe(() => {
  const stage = $('#col-stage'), name = $('#col-name'), cta = $('#col-cta');
  const names = { negro: 'Negro', gris: 'Gris', arena: 'Arena' };
  const set = v => {
    stage.dataset.c = v;
    $$('.photo-reveal').forEach(p => p.classList.toggle('on', p.dataset.for === v));
    name.textContent = names[v];
    setWA(cta, `Hola Acuario, me interesa un tanque color ${names[v]}. ¿Tienen disponibilidad?`);
  };
  $$('input[name=color]').forEach(r => r.addEventListener('change', () => set(r.value)));
});

/* ================= FAQ ================= */
safe(() => {
  $$('.qa').forEach(q => {
    const b = $('button', q);
    b.addEventListener('click', () => {
      const open = !q.classList.contains('open');
      $$('.qa.open').forEach(o => { if (o !== q) { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); } });
      q.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
    });
  });
});

/* ================= Bento: píxeles y chat ================= */
safe(() => {
  const g = $('#pxgrid');
  if (g) for (let i = 0; i < 32; i++) { const s = document.createElement('i'); s.style.setProperty('--i', i); g.appendChild(s); }
});
safe(() => {
  const t = $('#chat-typed'), ok = $('#chat-ok');
  if (!t || !ok || RM) return;
  const txt = 'Hola, necesito una cisterna…';
  let i = 0;
  const type = () => {
    ok.classList.add('hide');
    t.textContent = ''; i = 0;
    const iv = setInterval(() => {
      t.textContent = txt.slice(0, ++i);
      if (i >= txt.length) { clearInterval(iv); setTimeout(() => ok.classList.remove('hide'), 600); setTimeout(type, 4200); }
    }, 70);
  };
  type();
});

/* ================= Formulario → WhatsApp ================= */
safe(() => {
  const f = $('#wa-form');
  if (!f) return;
  if (!WHATSAPP_NUMBER) { $('#f-send').hidden = true; $('.form-note', f).textContent = 'Escríbenos por los datos de contacto.'; return; }
  const check = (el, msg) => {
    const box = el.closest('.fld'), er = $('.err', box);
    const bad = !el.value.trim();
    box.classList.toggle('bad', bad);
    if (er) er.textContent = bad ? msg : '';
    return !bad;
  };
  f.addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#f-nombre'), c = $('#f-ciudad');
    const a = check(n, 'Cuéntanos tu nombre para atenderte mejor.');
    const b = check(c, 'Dinos tu ciudad o municipio para confirmar la entrega.');
    if (!a) { n.focus(); return; }
    if (!b) { c.focus(); return; }
    const extra = $('#f-msg').value.trim();
    const msg = `Hola Acuario, soy ${n.value.trim()} de ${c.value.trim()}. Necesito: ${$('#f-prod').value} para ${$('#f-uso').value}.${extra ? ' ' + extra + '.' : ''} ¿Me ayudan con una cotización?`;
    window.open(waLink(msg), '_blank', 'noopener');
  });
  $$('input[required]', f).forEach(i => i.addEventListener('input', () => { if (i.value.trim()) { i.closest('.fld').classList.remove('bad'); $('.err', i.closest('.fld')).textContent = ''; } }));
});

/* ================= Etiqueta del botón flotante ================= */
safe(() => {
  const l = $('#wa-label');
  if (!l) return;
  setTimeout(() => l.classList.add('show'), 5000);
  setTimeout(() => l.classList.remove('show'), 11000);
});

/* ================= Arranque ================= */
measure();
tick();
geoReveal();
addEventListener('load', () => { measure(); req(); geoReveal(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); req(); });
})();
