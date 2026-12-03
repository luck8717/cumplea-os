/* ==========================================================
   JessyOS v2.0 — lógica del escritorio (Vanilla JS)
   ========================================================== */
(() => {
  'use strict';

  /* ────────────────────────────────────────────────────────
     CONFIGURACIÓN — rutas exactas de los archivos
     ──────────────────────────────────────────────────────── */
  const MUSIC_FILE = 'muisca/Bôa - Duvet (Clean Instrumental) [QmnFNmv6bv4].m4a';
  const FOTOS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '12'].map(n => `imagenes/${n}.jpeg`);

  const BRUNO_WAKE = '¡Mrrrp! ¿Quién me despierta? Ah, es Jessy. ¡Feliz cumpleaños! 🎉';
  const BRUNO_MSGS = [
    'Miau-ravilloso cumpleaños, Jessy 🐾',
    'Hoy mandas tú. Yo mando el resto de los días, pero hoy mandas tú.',
    'Te regalo un ronroneo. No se los doy a cualquiera.',
    'Si hay pastel, yo no vi nada y tampoco toqué nada.',
    'Los gatos tenemos 9 vidas. A ti te deseo 9 años de pastel por año.',
    'Hoy es legal tirar cosas de la mesa. Es tradición de cumpleaños. 😼',
    'Pídele un deseo a las velas. Yo ya pedí atún.',
    'Eres más linda que una caja de cartón vacía. Y eso es muchísimo.',
    'Prrrr… (traducción: te quiero mucho, humana).',
    'Dicen que soy el regalo, pero en realidad soy el invitado de honor.',
    'Un año más de vida y yo sigo sin entender los tulipanes. Pero se ven bonitos. 🌷',
    'Atención: acariciar a Bruno aumenta la felicidad un 200 %. Dato científico.'
  ];
  const WISH_MSG = '✨ Deseo enviado al universo ✨ ¡Que se cumpla todo, Jessy!';

  /* ────────────────────────────────────────────────────────
     Utilidades
     ──────────────────────────────────────────────────────── */
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const rand  = (a, b) => a + Math.random() * (b - a);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mq = matchMedia('(max-width: 899px)');
  const isMobile = () => mq.matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const desktop = $('#desktop');
  const taskbar = $('#taskbar');
  const boot = $('#boot');

  /* ────────────────────────────────────────────────────────
     CONFETI (canvas-confetti por CDN, con tulipanes 🌷)
     ──────────────────────────────────────────────────────── */
  const COLORS = ['#ff9cc8', '#d9c9ff', '#fff0a6', '#bff0da', '#8ec5ff', '#ffffff'];
  let emojiShapes = null;

  function shapes() {
    if (emojiShapes) return emojiShapes;
    try { emojiShapes = ['🌷', '✨', '💗'].map(text => confetti.shapeFromText({ text, scalar: 2 })); }
    catch { emojiShapes = []; }
    return emojiShapes;
  }
  function fire(opts) {
    if (typeof confetti !== 'function') return;
    confetti({ zIndex: 10000, disableForReducedMotion: true, colors: COLORS, ...opts });
  }
  function tulipRain(opts = {}) {
    const s = shapes();
    if (s.length) fire({ shapes: s, scalar: 2, ...opts });
  }
  const party = {
    boot() {
      const end = Date.now() + 900;
      (function frame() {
        fire({ particleCount: 6, angle: 60,  spread: 65, origin: { x: 0, y: .85 } });
        fire({ particleCount: 6, angle: 120, spread: 65, origin: { x: 1, y: .85 } });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
      tulipRain({ particleCount: 26, spread: 110, startVelocity: 42, origin: { x: .5, y: .75 } });
    },
    spark(el) {
      const r = el.getBoundingClientRect();
      fire({
        particleCount: 14, spread: 70, startVelocity: 22, scalar: .7, ticks: 60, gravity: .8,
        origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }
      });
    },
    wish() {
      const end = Date.now() + 2600;
      (function frame() {
        fire({ particleCount: 28, spread: 360, startVelocity: 30, ticks: 90, origin: { x: rand(.1, .9), y: rand(0, .5) } });
        if (Date.now() < end) setTimeout(frame, 210);
      })();
      fire({ particleCount: 90, angle: 60,  spread: 70, origin: { x: 0, y: .9 } });
      fire({ particleCount: 90, angle: 120, spread: 70, origin: { x: 1, y: .9 } });
      tulipRain({ particleCount: 34, spread: 120, startVelocity: 45, origin: { x: .5, y: .8 } });
    },
    bruno(el) {
      const r = el.getBoundingClientRect();
      tulipRain({
        particleCount: 10, spread: 80, startVelocity: 22, ticks: 70,
        origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 3) / innerHeight }
      });
    }
  };

  /* ────────────────────────────────────────────────────────
     MÚSICA + REPRODUCTOR
     ──────────────────────────────────────────────────────── */
  const audio = $('#musica');
  const player = $('#player');
  const pPlay = $('#p-play');
  const pSeek = $('#p-seek');
  const pVol  = $('#p-vol');

  const ICON_PLAY  = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 0h2v12H2zM4 1h2v10H4zM6 2h2v8H6zM8 3h2v6H8zM10 4h1v4h-1z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor"/></svg>';

  // Variantes de la ruta (por si el sistema guardó la "ô" descompuesta)
  const sources = [...new Set([MUSIC_FILE.normalize('NFC'), MUSIC_FILE.normalize('NFD')])].map(encodeURI);
  let srcIdx = 0;
  let wantPlay = false;
  audio.src = sources[0];
  audio.volume = parseFloat(pVol.value);

  audio.addEventListener('error', () => {
    if (srcIdx < sources.length - 1) {
      srcIdx++;
      audio.src = sources[srcIdx];
      audio.load();
      if (wantPlay) audio.play().catch(() => {});
    } else {
      $('#p-title').textContent = '⚠ No se encontró la canción en /muisca';
    }
  });

  function paintPlayer() {
    const playing = !audio.paused;
    player.classList.toggle('is-playing', playing);
    pPlay.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    pPlay.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
  }
  audio.addEventListener('play', paintPlayer);
  audio.addEventListener('pause', paintPlayer);
  audio.addEventListener('timeupdate', () => {
    if (audio.duration) pSeek.value = Math.round(audio.currentTime / audio.duration * 1000);
  });
  pSeek.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = pSeek.value / 1000 * audio.duration;
  });
  pVol.addEventListener('input', () => { audio.volume = parseFloat(pVol.value); });
  pPlay.addEventListener('click', () => {
    if (audio.paused) { wantPlay = true; audio.play().catch(() => {}); }
    else { wantPlay = false; audio.pause(); }
  });
  paintPlayer();

  // Ecualizador animado
  const eq = $('#eq');
  eq.innerHTML = Array.from({ length: 18 }, () =>
    `<i style="--d:${Math.round(rand(380, 900))}ms;--dl:${-Math.round(rand(0, 900))}ms;--m:${rand(.45, 1).toFixed(2)}"></i>`
  ).join('');

  /* ────────────────────────────────────────────────────────
     PRADERA DE TULIPANES
     ──────────────────────────────────────────────────────── */
  const TULIPS = [
    ['#ff8fc0', '#ffc7e0'], ['#c3a6ff', '#e5d9ff'], ['#ffe27a', '#fff3b8'],
    ['#ff9f80', '#ffd0c0'], ['#ffffff', '#ffe8f3'], ['#ff6fae', '#ffb3d4']
  ];
  function buildMeadow() {
    const m = $('#meadow');
    const size = innerWidth < 600 ? 44 : 58;
    const n = Math.ceil(innerWidth / (size * .62));
    let html = '';
    for (let i = 0; i < n; i++) {
      const s = Math.round(size * rand(.7, 1.25));
      const [a, b] = TULIPS[Math.floor(Math.random() * TULIPS.length)];
      html += `<div class="t" style="--x:${Math.round(i * innerWidth / n + rand(-8, 8))}px;--s:${s}px;--b:${Math.round(rand(6, 26))}px;--d:${rand(3, 6).toFixed(1)}s;--dl:${(-rand(0, 5)).toFixed(1)}s">` +
        `<svg viewBox="0 0 32 48"><use href="#tulip" style="--t1:${a};--t2:${b}"/></svg></div>`;
    }
    m.innerHTML = html;
  }
  let meadowW = 0;
  buildMeadow(); meadowW = innerWidth;

  /* ────────────────────────────────────────────────────────
     BOOT
     ──────────────────────────────────────────────────────── */
  const bootBar = $('#boot-bar');
  const bootLog = $('#boot-log');
  const btnGo = $('#btn-entrar');
  const BLOCKS = 20;
  bootBar.innerHTML = '<i></i>'.repeat(BLOCKS);

  const LOG = [
    'Despertando a los tulipanes… OK',
    'Buscando buenos recuerdos… 10 fotos encontradas',
    'Calentando el pastel… OK',
    'Avisándole a Bruno… (sigue dormido)'
  ];

  async function runBoot() {
    const blocks = $$('i', bootBar);
    const speed = reduceMotion ? 0 : 1;
    for (let i = 0; i < BLOCKS; i++) {
      blocks[i].classList.add('on');
      const pct = Math.round((i + 1) / BLOCKS * 100);
      bootBar.setAttribute('aria-valuenow', pct);
      const logAt = Math.floor(i / (BLOCKS / LOG.length));
      if (i % (BLOCKS / LOG.length) === 0 && logAt < LOG.length) {
        const li = document.createElement('li');
        li.textContent = LOG[logAt];
        bootLog.appendChild(li);
      }
      await sleep(speed ? rand(60, 130) : 0);
    }
    await sleep(speed ? 250 : 0);
    btnGo.hidden = false;
  }

  function enter() {
    // 1) música (dentro del gesto del usuario)
    wantPlay = true;
    audio.play().catch(() => {});
    // 2) confeti
    party.boot();
    // 3) escritorio
    boot.classList.add('is-leaving');
    desktop.classList.add('is-on');
    taskbar.classList.add('is-on');
    desktop.removeAttribute('aria-hidden');
    taskbar.removeAttribute('aria-hidden');
    setTimeout(() => { boot.hidden = true; }, 750);
    // Bruno aparece dormidito en la esquina (solo en pantallas grandes)
    if (!isMobile()) setTimeout(() => openWin('bruno'), 1100);
  }
  btnGo.addEventListener('click', enter);

  /* ────────────────────────────────────────────────────────
     GESTOR DE VENTANAS
     ──────────────────────────────────────────────────────── */
  const backdrop = $('#backdrop');
  const tasksEl = $('#tasks');
  const startBtn = $('#start-btn');
  const startMenu = $('#start-menu');

  const APPS = {
    carta:  { title: 'Carta.txt',   icon: 'ic-carta' },
    fotos:  { title: 'Fotos_Jessy', icon: 'ic-fotos' },
    bruno:  { title: 'Bruno.exe',   icon: 'ic-bruno' },
    pastel: { title: 'Pastel.app',  icon: 'ic-pastel' }
  };
  const wins = {};
  let zTop = 60;
  let cascade = 0;
  let activeId = null;

  $$('.win').forEach(el => {
    const id = el.dataset.app;
    wins[id] = { id, el, min: false, pos: null, opened: false };
    $('.wbtn--close', el).addEventListener('click', () => closeWin(id));
    $('.wbtn--min', el).addEventListener('click', () => minimizeWin(id));
    el.addEventListener('pointerdown', () => { if (activeId !== id) focusWin(id); }, true);
    wireDrag(id);
  });

  const openIds = () => Object.values(wins).filter(w => !w.el.hidden).map(w => w.id);

  function place(w) {
    const el = w.el;
    const vw = $('#windows').clientWidth;
    const vh = $('#windows').clientHeight;
    const W = el.offsetWidth, H = el.offsetHeight;
    if (!w.pos) {
      let x = 150 + (cascade % 5) * 34;
      let y = 34 + (cascade % 5) * 30;
      cascade++;
      if (w.id === 'bruno') { x = vw - W - 28; y = vh - H - 22; }
      w.pos = { x, y };
    }
    w.pos.x = clamp(w.pos.x, 8, Math.max(8, vw - W - 8));
    w.pos.y = clamp(w.pos.y, 8, Math.max(8, vh - H - 8));
    el.style.left = w.pos.x + 'px';
    el.style.top = w.pos.y + 'px';
  }

  function openWin(id) {
    const w = wins[id];
    if (!w) return;
    closeStart();
    if (isMobile()) openIds().filter(k => k !== id).forEach(hideWin);

    if (w.el.hidden) {
      w.el.hidden = false;
      w.el.classList.remove('is-opening'); void w.el.offsetWidth;
      w.el.classList.add('is-opening');
      if (!isMobile()) place(w);
      if (!w.opened) { w.opened = true; onFirstOpen(id); }
      onOpen(id);
    }
    w.min = false;
    w.el.classList.remove('is-min');
    focusWin(id);
    sync();
  }

  function hideWin(id) {
    const w = wins[id];
    w.el.hidden = true; w.min = false; w.el.classList.remove('is-min');
    if (activeId === id) activeId = null;
  }
  function closeWin(id) {
    hideWin(id);
    onClose(id);
    // al cerrar, trae al frente la ventana de arriba
    const next = openIds().filter(k => !wins[k].min).sort((a, b) => wins[b].el.style.zIndex - wins[a].el.style.zIndex)[0];
    if (next) focusWin(next);
    sync();
  }
  function minimizeWin(id) {
    const w = wins[id];
    w.min = true; w.el.classList.add('is-min');
    if (activeId === id) activeId = null;
    sync();
  }
  function focusWin(id) {
    const w = wins[id];
    zTop++;
    w.el.style.zIndex = zTop;
    activeId = id;
    Object.values(wins).forEach(o => o.el.classList.toggle('is-active', o.id === id));
    syncTasks();
  }

  function sync() {
    backdrop.hidden = !(isMobile() && openIds().length);
    syncTasks();
  }
  function syncTasks() {
    tasksEl.innerHTML = '';
    openIds().forEach(id => {
      const w = wins[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'task' + (activeId === id && !w.min ? ' is-active' : '') + (w.min ? ' is-min' : '');
      b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#${APPS[id].icon}"/></svg><span>${APPS[id].title}</span>`;
      b.addEventListener('click', () => {
        if (w.min) { w.min = false; w.el.classList.remove('is-min'); focusWin(id); }
        else if (activeId === id) minimizeWin(id);
        else focusWin(id);
      });
      tasksEl.appendChild(b);
    });
  }

  // arrastrar (escritorio) / deslizar hacia abajo para cerrar (celular)
  function wireDrag(id) {
    const w = wins[id];
    const bar = $('.win__bar', w.el);
    let on = false, sx = 0, sy = 0, ox = 0, oy = 0;
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.button > 0) return;
      on = true; sx = e.clientX; sy = e.clientY;
      ox = w.el.offsetLeft; oy = w.el.offsetTop;
      w.el.classList.add('is-dragging');
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', e => {
      if (!on) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (isMobile()) {
        w.el.style.transform = `translateY(${Math.max(0, dy)}px)`;
      } else {
        const host = $('#windows');
        w.el.style.left = clamp(ox + dx, 120 - w.el.offsetWidth, host.clientWidth - 80) + 'px';
        w.el.style.top  = clamp(oy + dy, 0, host.clientHeight - 42) + 'px';
      }
    });
    const end = e => {
      if (!on) return;
      on = false;
      w.el.classList.remove('is-dragging');
      if (isMobile()) {
        const dy = e.clientY - sy;
        w.el.style.transform = '';
        if (dy > 90) closeWin(id);
      } else {
        w.pos = { x: w.el.offsetLeft, y: w.el.offsetTop };
      }
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  }

  backdrop.addEventListener('click', () => { if (activeId) closeWin(activeId); else openIds().forEach(closeWin); });

  // abrir desde iconos y menú
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openWin(b.dataset.open)));

  /* ----- Menú inicio ----- */
  function closeStart() { startMenu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); }
  startBtn.addEventListener('click', e => {
    e.stopPropagation();
    const show = startMenu.hidden;
    startMenu.hidden = !show;
    startBtn.setAttribute('aria-expanded', String(show));
  });
  document.addEventListener('pointerdown', e => {
    if (!startMenu.hidden && !e.target.closest('#start-menu, #start-btn')) closeStart();
  });
  $('#start-reboot').addEventListener('click', () => location.reload());

  /* ----- Reloj ----- */
  function tick() {
    $('#clock').textContent = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  tick(); setInterval(tick, 20000);

  /* ----- Cambios de tamaño ----- */
  mq.addEventListener('change', () => {
    if (isMobile()) {
      const keep = activeId && !wins[activeId].el.hidden ? activeId : openIds()[0];
      openIds().filter(k => k !== keep).forEach(hideWin);
      Object.values(wins).forEach(w => { w.el.style.transform = ''; w.el.classList.remove('is-min'); w.min = false; });
    } else {
      Object.values(wins).forEach(w => { if (!w.el.hidden) place(w); });
    }
    sync();
  });
  let rz;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (Math.abs(innerWidth - meadowW) > 40) { buildMeadow(); meadowW = innerWidth; }
      if (!isMobile()) Object.values(wins).forEach(w => { if (!w.el.hidden) place(w); });
    }, 150);
  });

  /* ----- Teclado global ----- */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!viewer.hidden) { closeViewer(); return; }
      if (!startMenu.hidden) { closeStart(); return; }
      if (activeId) closeWin(activeId);
      return;
    }
    if (!viewer.hidden && !wins.fotos.el.hidden) {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    }
  });

  /* Hooks por aplicación */
  function onFirstOpen(id) {
    if (id === 'carta') startTyping();
  }
  function onOpen(id) { /* reservado */ }
  function onClose(id) {
    if (id === 'carta' && !typingDone) finishTyping();   // si la cierra a la mitad, queda completa
  }

  /* ────────────────────────────────────────────────────────
     CARTA.TXT — escritura suave
     ──────────────────────────────────────────────────────── */
  const FULL = ($('#dedicatoria').textContent || '').replace(/\r\n?/g, '\n').trim();
  const CHARS = [...FULL];                        // seguro con emojis
  const cartaNode = document.createTextNode('');
  $('#carta-text').appendChild(cartaNode);
  const caret = $('#carta-caret');
  const paper = $('#carta-paper');
  const notePos = $('#note-pos');
  let typingTimer = null, typingIdx = 0, typingDone = false;

  function paintPos() {
    const lines = cartaNode.nodeValue.split('\n');
    notePos.textContent = `Ln ${lines.length}, Col ${[...lines[lines.length - 1]].length + 1}`;
  }
  function finishTyping() {
    clearTimeout(typingTimer);
    typingIdx = CHARS.length;
    cartaNode.nodeValue = FULL;
    typingDone = true;
    caret.classList.add('is-done');
    paintPos();
  }
  function startTyping() {
    clearTimeout(typingTimer);
    typingDone = false; typingIdx = 0;
    cartaNode.nodeValue = '';
    caret.classList.remove('is-done');
    paper.scrollTop = 0;
    paintPos();
    if (reduceMotion) { finishTyping(); return; }

    const step = () => {
      const chunk = CHARS.slice(typingIdx, typingIdx + 2);
      typingIdx += chunk.length;
      cartaNode.nodeValue += chunk.join('');
      paintPos();
      const nearBottom = paper.scrollHeight - paper.scrollTop - paper.clientHeight < 90;
      if (nearBottom) paper.scrollTop = paper.scrollHeight;
      if (typingIdx >= CHARS.length) { finishTyping(); return; }
      const last = chunk[chunk.length - 1];
      let d = 30;
      if ('.!?…'.includes(last) || last === '\n') d = 170;
      else if (',:;'.includes(last)) d = 80;
      typingTimer = setTimeout(step, d);
    };
    typingTimer = setTimeout(step, 350);
  }
  $('#carta-replay').addEventListener('click', startTyping);
  $('#carta-skip').addEventListener('click', finishTyping);
  paper.addEventListener('click', () => { if (!typingDone) finishTyping(); });

  /* ────────────────────────────────────────────────────────
     FOTOS_JESSY — galería + visor
     ──────────────────────────────────────────────────────── */
  const thumbs = $('#thumbs');
  const viewer = $('#viewer');
  const vImg = $('#v-img');
  const vStage = $('#v-stage');
  const vDots = $('#v-dots');
  let cur = 0;

  $('#fotos-count').textContent = `${FOTOS.length} objetos`;
  thumbs.innerHTML = FOTOS.map((src, i) =>
    `<li><button class="thumb" type="button" data-i="${i}" aria-label="Abrir foto ${i + 1} de ${FOTOS.length}">` +
    `<img src="${src}" alt="Jessy, foto ${i + 1}" loading="lazy" decoding="async" draggable="false"><span>Foto ${i + 1}</span></button></li>`
  ).join('');
  vDots.innerHTML = FOTOS.map(() => '<i></i>').join('');

  thumbs.addEventListener('click', e => {
    const b = e.target.closest('.thumb');
    if (b) showPhoto(+b.dataset.i, 0);
  });

  function showPhoto(i, dir) {
    cur = (i + FOTOS.length) % FOTOS.length;
    viewer.hidden = false;
    vImg.classList.remove('slide');
    vImg.style.transform = '';
    vImg.style.setProperty('--dir', dir || 1);
    vImg.src = FOTOS[cur];
    vImg.alt = `Jessy, foto ${cur + 1} de ${FOTOS.length}`;
    void vImg.offsetWidth;
    if (!reduceMotion) vImg.classList.add('slide');
    $('#v-count').textContent = `${cur + 1} / ${FOTOS.length}`;
    $$('i', vDots).forEach((d, k) => d.classList.toggle('on', k === cur));
    // precarga vecinas
    [cur - 1, cur + 1].forEach(k => { new Image().src = FOTOS[(k + FOTOS.length) % FOTOS.length]; });
  }
  function go(dir) { showPhoto(cur + dir, dir); }
  function closeViewer() {
    viewer.hidden = true;
    const t = $(`.thumb[data-i="${cur}"]`);
    if (t) t.focus({ preventScroll: false });
  }
  $('#v-prev').addEventListener('click', () => go(-1));
  $('#v-next').addEventListener('click', () => go(1));
  $('#v-back').addEventListener('click', closeViewer);

  // swipe táctil / arrastre con mouse
  let sw = null;
  vStage.addEventListener('pointerdown', e => {
    if (e.target.closest('.vnav')) return;
    sw = { x: e.clientX, y: e.clientY, dx: 0 };
    vStage.setPointerCapture(e.pointerId);
  });
  vStage.addEventListener('pointermove', e => {
    if (!sw) return;
    sw.dx = e.clientX - sw.x;
    vImg.classList.remove('slide');
    vImg.style.transform = `translateX(${sw.dx * .6}px)`;
  });
  const swEnd = () => {
    if (!sw) return;
    const dx = sw.dx; sw = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    else vImg.style.transform = '';
  };
  vStage.addEventListener('pointerup', swEnd);
  vStage.addEventListener('pointercancel', swEnd);

  /* ────────────────────────────────────────────────────────
     BRUNO.EXE — mascota virtual
     ──────────────────────────────────────────────────────── */
  const bBubble = $('#bruno-bubble');
  const bFrame = $('#bruno-frame');
  const bSleep = $('#bruno-sleep');
  const bAwake = $('#bruno-awake');
  const bBtn = $('#bruno-btn');
  const bHearts = $('#bruno-hearts');
  const bPurrs = $('#purrs');
  let awake = false, purrs = 0, lastMsg = -1, idleTimer = null;

  function say(t) {
    bBubble.textContent = t;
    bBubble.classList.remove('pop'); void bBubble.offsetWidth; bBubble.classList.add('pop');
  }
  function setAwake(v) {
    awake = v;
    bSleep.classList.toggle('is-on', !v);
    bAwake.classList.toggle('is-on', v);
    bBtn.textContent = v ? 'Acariciar 🐾' : 'Despertar ☀️';
    bFrame.setAttribute('aria-label', v ? 'Acariciar a Bruno' : 'Despertar a Bruno');
  }
  function floatHeart() {
    const h = document.createElement('b');
    h.textContent = ['💗', '🌷', '💜', '✨'][Math.floor(Math.random() * 4)];
    h.style.left = rand(15, 80) + '%';
    h.style.setProperty('--r', rand(-25, 25) + 'deg');
    h.addEventListener('animationend', () => h.remove());
    bHearts.appendChild(h);
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { setAwake(false); say('zzz… 💤 (Bruno volvió a dormirse)'); }, 22000);
  }
  function brunoTouch() {
    if (!awake) {
      setAwake(true);
      say(BRUNO_WAKE);
      party.bruno(bFrame);
    } else {
      purrs++;
      bPurrs.textContent = purrs;
      let k; do { k = Math.floor(Math.random() * BRUNO_MSGS.length); } while (k === lastMsg);
      lastMsg = k;
      say(BRUNO_MSGS[k]);
      for (let i = 0; i < 3; i++) setTimeout(floatHeart, i * 120);
    }
    resetIdle();
  }
  bFrame.addEventListener('click', brunoTouch);
  bBtn.addEventListener('click', brunoTouch);
  setAwake(false);

  /* ────────────────────────────────────────────────────────
     PASTEL.APP — velas
     ──────────────────────────────────────────────────────── */
  const candlesG = $('#candles');
  const hint = $('#cake-hint');
  const leftEl = $('#candles-left');
  const resetBtn = $('#cake-reset');
  const CANDLE_COLORS = ['#fff0a6', '#8ee3c0', '#ff9cc8', '#8ec5ff', '#fff0a6'];
  const HINT = 'Toca las velas para apagarlas y pide un deseo ✨';

  function candleSVG(i) {
    const x = 66 + i * 24;
    return `<g class="candle" role="button" tabindex="0" data-i="${i}" aria-label="Vela ${i + 1}, encendida" transform="translate(${x} 40)">
      <rect class="candle__hit" x="-6" y="-42" width="24" height="80"/>
      <rect x="0" y="0" width="12" height="32" fill="${CANDLE_COLORS[i]}" stroke="#3a2c63" stroke-width="3"/>
      <rect x="0" y="9" width="12" height="4" fill="#fff" opacity=".6"/><rect x="0" y="21" width="12" height="4" fill="#fff" opacity=".6"/>
      <rect x="5" y="-8" width="2" height="8" fill="#3a2c63"/>
      <circle class="glow" cx="6" cy="-20" r="17" fill="#fff0a6" opacity=".45"/>
      <g class="flame"><rect x="4" y="-32" width="4" height="6" fill="#ff9a3d"/><rect x="2" y="-26" width="8" height="18" fill="#ff9a3d"/><rect x="4" y="-21" width="4" height="13" fill="#fff0a6"/></g>
      <g class="smoke" fill="#b9aee0"><rect x="3" y="-12" width="4" height="4"/><rect x="7" y="-22" width="4" height="4"/><rect x="3" y="-32" width="4" height="4"/></g>
    </g>`;
  }
  candlesG.innerHTML = CANDLE_COLORS.map((_, i) => candleSVG(i)).join('');
  const candles = $$('.candle', candlesG);

  function litCount() { return candles.filter(c => !c.classList.contains('out')).length; }

  function blow(c) {
    if (c.classList.contains('out')) return;
    c.classList.add('out');
    c.setAttribute('aria-label', `Vela ${+c.dataset.i + 1}, apagada`);
    party.spark(c);
    const n = litCount();
    leftEl.textContent = n;
    if (n === 0) {
      hint.textContent = WISH_MSG;
      resetBtn.hidden = false;
      party.wish();
      resetBtn.focus({ preventScroll: true });
    } else {
      hint.textContent = n === 1 ? '¡Solo falta una!' : `Te faltan ${n} velas…`;
    }
  }
  candles.forEach(c => {
    c.addEventListener('click', () => blow(c));
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); blow(c); } });
  });
  resetBtn.addEventListener('click', () => {
    candles.forEach((c, i) => { c.classList.remove('out'); c.setAttribute('aria-label', `Vela ${i + 1}, encendida`); });
    leftEl.textContent = candles.length;
    hint.textContent = HINT;
    resetBtn.hidden = true;
  });

  /* ────────────────────────────────────────────────────────
     ¡A arrancar!
     ──────────────────────────────────────────────────────── */
  runBoot();
})();
