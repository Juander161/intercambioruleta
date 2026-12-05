'use strict';

/* ============ Utilidades ============ */
const $ = (id) => document.getElementById(id);
const enc = new TextEncoder();
const dec = new TextDecoder();

function randInt(max) {
  // Entero aleatorio uniforme en [0, max) usando crypto
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Sorteo: baraja a los participantes y cada quien le regala al siguiente
 * (el último al primero). Así se forma un solo círculo: nadie se saca a sí
 * mismo, nadie recibe dos regalos y no hay "parejas" que se regalen entre sí
 * (con 3 o más personas).
 */
function draw(names) {
  const order = shuffle(names);
  const pairs = new Map();
  order.forEach((giver, i) => pairs.set(giver, order[(i + 1) % order.length]));
  return pairs;
}

function b64url(bytes) {
  let s = '';
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

// El destinatario va cifrado con una llave aleatoria (XOR) para que no se lea
// a simple vista dentro del enlace.
function seal(text) {
  const data = enc.encode(text);
  const key = new Uint8Array(data.length);
  crypto.getRandomValues(key);
  const out = data.map((b, i) => b ^ key[i]);
  return { k: b64url(key), c: b64url(out) };
}
function unseal(k, c) {
  const key = fromB64url(k);
  const data = fromB64url(c);
  return dec.decode(data.map((b, i) => b ^ key[i]));
}

function encodePayload(obj) { return b64url(enc.encode(JSON.stringify(obj))); }
function decodePayload(str) { return JSON.parse(dec.decode(fromB64url(str))); }

function baseUrl() { return location.origin + location.pathname; }

function hashKey(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nada */ } },
};

function show(view) {
  ['create', 'links', 'reveal', 'error'].forEach((v) => { $('view-' + v).hidden = v !== view; });
  window.scrollTo(0, 0);
}

/* ============ Organizador ============ */
let people = [];

function renderPeople() {
  const ul = $('people');
  ul.innerHTML = '';
  people.forEach((p, i) => {
    const li = document.createElement('li');
    li.textContent = p;
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Quitar a ' + p);
    del.onclick = () => { people.splice(i, 1); renderPeople(); };
    li.appendChild(del);
    ul.appendChild(li);
  });
}

function addPerson() {
  const input = $('personInput');
  const name = input.value.trim().replace(/\s+/g, ' ');
  $('createError').textContent = '';
  if (!name) return;
  if (people.some((p) => p.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) {
    $('createError').textContent = `"${name}" ya está en la lista.`;
    return;
  }
  people.push(name);
  input.value = '';
  input.focus();
  renderPeople();
}

function createDraw(e) {
  e.preventDefault();
  if ($('personInput').value.trim()) addPerson();
  const event = $('eventName').value.trim();
  if (people.length < 3) {
    $('createError').textContent = 'Agrega al menos 3 participantes.';
    return;
  }
  const pairs = draw(people);
  const links = people.map((giver) => {
    const { k, c } = seal(pairs.get(giver));
    const payload = {
      v: 1,
      e: event,
      b: $('budget').value.trim(),
      d: $('date').value.trim(),
      n: giver,
      o: shuffle(people.filter((p) => p !== giver)),
      k, c,
    };
    return { name: giver, url: baseUrl() + '#r=' + encodePayload(payload), sent: false };
  });
  store.set('draw', { event, links });
  renderLinks();
}

function shareText(event, name, url) {
  return `🎁 ${event || 'Intercambio de regalos'}\nHola ${name}, este es tu enlace personal para saber a quién le regalas. ¡No se lo pases a nadie!\n${url}`;
}

function markSent(i) {
  const d = store.get('draw');
  if (!d) return;
  d.links[i].sent = true;
  store.set('draw', d);
  renderLinks();
}

function renderLinks() {
  const d = store.get('draw');
  if (!d) { show('create'); return; }
  $('linksTitle').textContent = d.event ? `¡${d.event} listo!` : '¡Sorteo listo!';
  const ul = $('links');
  ul.innerHTML = '';
  d.links.forEach((l, i) => {
    const li = document.createElement('li');
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = l.name;
    if (l.sent) {
      const s = document.createElement('span');
      s.className = 'sent';
      s.textContent = ' ✓ enviado';
      who.appendChild(s);
    }
    const text = shareText(d.event, l.name, l.url);

    const wa = document.createElement('a');
    wa.className = 'btn small green';
    wa.textContent = 'WhatsApp';
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(text);
    wa.target = '_blank';
    wa.rel = 'noopener noreferrer';
    wa.onclick = () => setTimeout(() => markSent(i), 300);

    const copy = document.createElement('button');
    copy.className = 'btn small';
    copy.textContent = 'Copiar';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = '¡Copiado!';
      } catch {
        prompt('Copia este mensaje:', text);
      }
      setTimeout(() => markSent(i), 800);
    };

    li.append(who, wa, copy);

    if (navigator.share) {
      const sh = document.createElement('button');
      sh.className = 'btn small ghost';
      sh.textContent = 'Compartir';
      sh.onclick = async () => {
        try { await navigator.share({ title: d.event || 'Intercambio', text }); markSent(i); } catch { /* cancelado */ }
      };
      li.appendChild(sh);
    }
    ul.appendChild(li);
  });
  show('links');
}

/* ============ Participante ============ */
let payload = null;
let target = null;
let revealKey = null;

function initReveal(raw) {
  try {
    payload = decodePayload(raw);
    target = unseal(payload.k, payload.c);
    if (!payload.n || !Array.isArray(payload.o) || !payload.o.includes(target)) throw new Error('bad');
  } catch {
    show('error');
    return;
  }
  revealKey = 'rev:' + hashKey(raw);
  $('revealEvent').textContent = payload.e || 'Intercambio de regalos';
  $('revealHello').textContent = `Hola, ${payload.n} 👋`;
  $('revealInfo').textContent = 'Gira la ruleta o escoge un papelito para descubrir a quién le regalas.';
  const extra = [];
  if (payload.b) extra.push('Monto: ' + payload.b);
  if (payload.d) extra.push('Fecha: ' + payload.d);
  $('resultExtra').textContent = extra.join(' · ');

  drawWheel(payload.o);
  buildPapers(payload.o.length);
  show('reveal');

  if (store.get(revealKey)) {
    // Ya lo había descubierto en este dispositivo
    $('revealInfo').textContent = 'Ya hiciste tu sorteo. Este es tu resultado:';
    document.querySelector('.mode-switch').hidden = true;
    $('wheelBox').hidden = true;
    $('papersBox').hidden = true;
    showResult(false);
  }
}

const COLORS = ['#b3122e', '#1f7a4d', '#f2b632', '#d94f30', '#2c6e91', '#7b3fa0', '#e07a5f', '#3d9970'];

function drawWheel(names) {
  const cv = $('wheel');
  const ctx = cv.getContext('2d');
  const r = cv.width / 2;
  const seg = (Math.PI * 2) / names.length;
  ctx.clearRect(0, 0, cv.width, cv.height);
  names.forEach((name, i) => {
    const start = -Math.PI / 2 + i * seg;
    ctx.beginPath();
    ctx.moveTo(r, r);
    ctx.arc(r, r, r, start, start + seg);
    ctx.closePath();
    let color = COLORS[i % COLORS.length];
    if (i === names.length - 1 && names.length % COLORS.length === 1 && names.length > 1) color = COLORS[1];
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(start + seg / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color === '#f2b632' ? '#3a2a00' : '#fff';
    const size = Math.max(16, Math.min(34, 260 / names.length + 12));
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    let label = name;
    while (ctx.measureText(label).width > r - 70 && label.length > 3) label = label.slice(0, -2) + '…';
    ctx.fillText(label, r - 24, 0);
    ctx.restore();
  });
  // Centro
  ctx.beginPath();
  ctx.arc(r, r, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.font = '44px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎁', r, r + 2);
}

function spin() {
  const btn = $('spinBtn');
  btn.disabled = true;
  document.querySelectorAll('.tab').forEach((t) => { t.disabled = true; });
  const names = payload.o;
  const idx = names.indexOf(target);
  const segDeg = 360 / names.length;
  const jitter = (Math.random() - 0.5) * segDeg * 0.6;
  const turns = 6 + randInt(3);
  const deg = turns * 360 - (idx + 0.5) * segDeg + jitter;
  const cv = $('wheel');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cv.style.transition = reduce ? 'none' : 'transform 5.5s cubic-bezier(.12,.75,.12,1)';
  cv.style.transform = `rotate(${deg}deg)`;
  setTimeout(() => {
    btn.hidden = true;
    showResult(true);
  }, reduce ? 50 : 5700);
}

function buildPapers(n) {
  const box = $('papersBox');
  box.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const p = document.createElement('button');
    p.className = 'paper';
    p.textContent = '📜';
    p.setAttribute('aria-label', 'Papelito ' + (i + 1));
    p.onclick = () => {
      document.querySelectorAll('.paper').forEach((x) => { x.disabled = true; x.classList.add('faded'); });
      document.querySelectorAll('.tab').forEach((t) => { t.disabled = true; });
      p.classList.remove('faded');
      p.classList.add('chosen');
      p.textContent = '🎁';
      setTimeout(() => showResult(true), 900);
    };
    box.appendChild(p);
  }
}

function setMode(mode) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
  $('wheelBox').hidden = mode !== 'wheel';
  $('papersBox').hidden = mode !== 'papers';
}

function showResult(celebrate) {
  $('targetName').textContent = target;
  $('result').hidden = false;
  store.set(revealKey, true);
  if (celebrate) confetti();
  $('result').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = $('confetti');
  const ctx = cv.getContext('2d');
  cv.width = innerWidth;
  cv.height = innerHeight;
  const parts = Array.from({ length: 160 }, () => ({
    x: Math.random() * cv.width,
    y: -20 - Math.random() * cv.height * 0.5,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    s: 6 + Math.random() * 6,
    r: Math.random() * Math.PI,
    c: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const end = performance.now() + 4000;
  (function frame(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.r += 0.1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    });
    if (t < end) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, cv.width, cv.height);
  })(performance.now());
}

/* ============ Arranque ============ */
function route() {
  const m = location.hash.match(/^#r=([A-Za-z0-9_-]+)/);
  if (m) { initReveal(m[1]); return; }
  if (store.get('draw')) renderLinks();
  else show('create');
}

$('addPerson').onclick = addPerson;
$('personInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); addPerson(); }
});
$('createForm').addEventListener('submit', createDraw);
$('newDraw').onclick = () => {
  if (!confirm('¿Borrar este sorteo y hacer uno nuevo? Los enlaces que ya mandaste seguirán funcionando con el sorteo anterior.')) return;
  store.del('draw');
  people = [];
  renderPeople();
  show('create');
};
$('spinBtn').onclick = spin;
document.querySelectorAll('.tab').forEach((t) => { t.onclick = () => setMode(t.dataset.mode); });
window.addEventListener('hashchange', () => location.reload());

// Instalación como app
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('installBtn').hidden = false;
});
$('installBtn').onclick = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('installBtn').hidden = true;
};

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

route();

// Para pruebas automáticas
if (typeof window !== 'undefined') window.__intercambio = { draw, seal, unseal, encodePayload, decodePayload };
