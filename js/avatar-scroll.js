/* ============================================
   AVATAR QUE VIAJA CON EL SCROLL  (solo escritorio >= 1200px)

   1) Hero: el busto está al centro.
   2) "Sobre mí": el busto se desliza a la izquierda.
   3) Cambio al avatar sentado: el busto se apaga en su lugar y el avatar sentado
      aparece en el suyo (sin zoom ni deslizamiento). Después sale subiendo con el scroll.

   En pantallas más chicas no hay animación: el avatar queda en su lugar normal.
   ============================================ */
(function () {
  const wrap = document.getElementById('avatar-wrap');            // busto
  const placeholder = document.querySelector('.hero-visual');
  const about = document.getElementById('about');
  const intro = document.getElementById('about-intro');
  const que = document.getElementById('que-hago');
  const stage = que ? que.querySelector('.que-hago-stage') : null;
  const seated = document.getElementById('avatar-seated');        // sentado
  if (!wrap || !placeholder || !about || !intro) return;
  const hasSeated = !!(que && stage && seated);

  const mq = window.matchMedia('(min-width: 1200px)');
  let active = false;
  let raf = null;
  let W = 0, H = 0;

  // Dónde están los ojos y la cabeza dentro de cada imagen (medidos sobre las imágenes).
  // Sirven para que, al fundirse, las dos caras coincidan en posición y tamaño.
  const BUST = { eyeX: 0.503, eyeY: 0.4225, headH: 0.65 };                       // imagen cuadrada
  const SEAT = { w: 1164, h: 1351, eyeX: 0.319, eyeY: 0.2117, headH: 0.2165 };

  const start = { x: 0, y: 0, s: 1 };
  const end = { x: 0, y: 0, s: 1 };
  const seat = { k: 1, fx: 0, fy: 0 };

  const cur = { x: 0, y: 0, s: 1, o: 1 };
  const target = { x: 0, y: 0, s: 1, o: 1 };
  const scur = { x: 0, y: 0, s: 1, o: 0 };
  const starget = { x: 0, y: 0, s: 1, o: 0 };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t); // smoothstep
  const range = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

  function measure() {
    W = wrap.offsetWidth;
    H = wrap.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight;

    // tamaño del busto: grande, pero que la cabeza no choque con los textos ni con el menú
    const s = Math.max(0.6, Math.min(1.35, (vh - 100) / W, (vw * 0.46) / W, (vw * 0.5 - 80) / W));
    start.s = end.s = s;

    const ph = placeholder.getBoundingClientRect();
    start.x = ph.left + ph.width / 2 - (W * s) / 2; // centrado en su columna
    start.y = vh + 10 - H * s;                       // anclado abajo, recortado por el borde

    end.x = vw * 0.25 + 30 - (W * s) / 2;            // izquierda de "Sobre mí"
    end.y = vh + 30 - H * s;

    if (hasSeated) {
      const ratio = SEAT.w / SEAT.h;
      const Dh = Math.min(0.76 * vh, (0.36 * vw) / ratio); // alto final del avatar sentado
      const Dw = Dh * ratio;
      seat.k = Dh / SEAT.h;

      // ojos finales del sentado: centro de la columna "stage" del panel Qué hago
      const st = stage.getBoundingClientRect();
      seat.fx = st.left + st.width / 2 - Dw / 2 + SEAT.eyeX * Dw;
      seat.fy = vh * 0.54 - Dh / 2 + SEAT.eyeY * Dh;

    }
  }

  function computeTarget() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const aboutTop = about.getBoundingClientRect().top + y;
    const introH = intro.offsetHeight;

    // 1 y 2) hero -> izquierda de "Sobre mí"
    const e = ease(clamp(y / Math.max(aboutTop, 1), 0, 1));
    target.x = lerp(start.x, end.x, e);
    target.y = lerp(start.y, end.y, e);
    target.s = lerp(start.s, end.s, e);
    target.o = 1;

    if (hasSeated) {
      const queTop = que.getBoundingClientRect().top + y;
      const dwell = Math.max(0, que.offsetHeight - vh); // tramo donde el panel queda fijo

      // t: 0 cuando el panel asoma por abajo, 1 cuando ya casi llena la pantalla.
      // Es un tramo corto, así el cambio pasa rápido mientras bajas.
      const t = clamp((y - (queTop - 0.75 * vh)) / (0.55 * vh), 0, 1);

      // la descripción aparece cuando el avatar nuevo ya está completo
      que.style.setProperty('--qh', range(t, 0.62, 0.93).toFixed(3));

      // CAMBIO CASI INVISIBLE: el busto se apaga en su mismo lugar y, justo después, el avatar
      // sentado se enciende en SU lugar y tamaño final. Sin zoom, sin deslizamiento y sin que
      // se vean las dos caras al mismo tiempo (los dos desvanecidos casi no se solapan).
      target.o = 1 - range(t, 0.28, 0.47);
      starget.x = seat.fx - SEAT.eyeX * SEAT.w * seat.k;
      starget.y = seat.fy - SEAT.eyeY * SEAT.h * seat.k;
      starget.s = seat.k;
      starget.o = range(t, 0.45, 0.64);

      // salida: al terminar la pausa, sube con el scroll y se desvanece
      const past = Math.max(0, y - (queTop + dwell));
      const u = clamp(past / (0.5 * vh), 0, 1);
      starget.o *= 1 - u;
      starget.y -= past * 0.85;
    } else {
      // (sin panel "Qué hago"): el busto sale después de la intro
      const exitStart = aboutTop + introH * 0.15;
      const past = Math.max(0, y - exitStart);
      target.o = 1 - clamp(past / (introH * 0.4), 0, 1);
      target.y -= past * 0.85;
    }
  }

  function apply() {
    wrap.style.transform =
      `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0) scale(${cur.s.toFixed(4)})`;
    wrap.style.opacity = cur.o.toFixed(3);
    wrap.style.visibility = cur.o <= 0.01 ? 'hidden' : 'visible';

    if (hasSeated) {
      seated.style.transform =
        `translate3d(${scur.x.toFixed(1)}px, ${scur.y.toFixed(1)}px, 0) scale(${scur.s.toFixed(4)})`;
      seated.style.opacity = scur.o.toFixed(3);
      seated.style.visibility = scur.o <= 0.01 ? 'hidden' : 'visible';
    }
  }

  // Loop suave: sigue al scroll con un poquito de inercia, y se detiene al llegar
  function render() {
    raf = null;
    computeTarget();
    const k = 0.16;
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    cur.s += (target.s - cur.s) * k;
    cur.o += (target.o - cur.o) * k;
    scur.x += (starget.x - scur.x) * k;
    scur.y += (starget.y - scur.y) * k;
    scur.s += (starget.s - scur.s) * k;
    scur.o += (starget.o - scur.o) * k;
    apply();

    const done =
      Math.abs(target.x - cur.x) < 0.3 && Math.abs(target.y - cur.y) < 0.3 &&
      Math.abs(target.s - cur.s) < 0.0005 && Math.abs(target.o - cur.o) < 0.005 &&
      (!hasSeated || (
        Math.abs(starget.x - scur.x) < 0.3 && Math.abs(starget.y - scur.y) < 0.3 &&
        Math.abs(starget.s - scur.s) < 0.0005 && Math.abs(starget.o - scur.o) < 0.005));
    if (!done) raf = requestAnimationFrame(render);
  }
  function schedule() { if (active && !raf) raf = requestAnimationFrame(render); }

  function snap() {
    measure();
    computeTarget();
    Object.assign(cur, target);
    Object.assign(scur, starget);
    apply();
  }

  function enable() {
    if (active) return;
    active = true;
    placeholder.classList.add('avatar-detached'); // mantiene el hueco en el hero
    document.body.appendChild(wrap);               // fuera de contenedores con animación
    wrap.classList.add('is-fixed');
    snap();
  }

  function disable() {
    if (!active) return;
    active = false;
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    wrap.classList.remove('is-fixed');
    wrap.style.transform = '';
    wrap.style.opacity = '';
    wrap.style.visibility = '';
    if (hasSeated) {
      que.style.removeProperty('--qh');
      seated.style.transform = '';
      seated.style.opacity = '';
      seated.style.visibility = '';
    }
    placeholder.classList.remove('avatar-detached');
    placeholder.appendChild(wrap);                 // vuelve a su lugar (pantallas chicas)
  }

  function sync() { mq.matches ? enable() : disable(); }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { if (active) { snap(); schedule(); } });
  window.addEventListener('load', () => { if (active) { snap(); } });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (active) snap(); });
  }
  if (mq.addEventListener) mq.addEventListener('change', sync); else mq.addListener(sync);

  sync();
})();
