/* ============================================
   MI STACK — Esferas 3D con física propia
   (sin librerías de física externas, hecho a mano)
   ============================================ */
(function () {
  const wrap = document.getElementById('stack-3d-wrap');
  const canvas = document.getElementById('stack-canvas');
  if (!wrap || !canvas || typeof THREE === 'undefined') return;

  // ── Tecnologías: logo OFICIAL real de cada una (vía CDN público de íconos) ──
  const TECHS = [
    { name: 'HTML5',     slug: 'html5' },
    { name: 'CSS3',      slug: 'css3' },
    { name: 'JavaScript',slug: 'javascript' },
    { name: 'TypeScript',slug: 'typescript' },
    { name: 'React',     slug: 'react' },
    { name: 'Node.js',   slug: 'nodedotjs' },
    { name: 'Laravel',   slug: 'laravel' },
    { name: 'MySQL',     slug: 'mysql' },
    { name: 'MongoDB',   slug: 'mongodb' },
    { name: 'GitHub',    slug: 'github' },
    { name: 'Python',    slug: 'python' },
    { name: 'Tailwind',  slug: 'tailwindcss' },
    { name: 'PHP',       slug: 'php' },
    { name: 'Docker',    slug: 'docker' },
    { name: 'Figma',     slug: 'figma' },
    { name: 'Vue.js',    slug: 'vuedotjs' },
    { name: 'Sass',      slug: 'sass' },
    { name: 'Bootstrap', slug: 'bootstrap' },
    { name: 'VS Code',   slug: 'visualstudiocode' },
    { name: 'C#',        slug: 'csharp' },
  ];

  // Pelota blanca con el logo OFICIAL cargado desde cdn.simpleicons.org
  // (misma fuente de íconos que usan la mayoría de portafolios para esto).
  // Se dibuja primero en blanco, y cuando el logo carga se actualiza la textura.
  function makeSphereTexture(t) {
    const w = 1024, h = 512, mid = h / 2; // más ancho y HD — espacio para repetir el logo
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 16;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    function drawTextFallback() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.font = `800 70px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2a2a2a';
      [1 / 6, 1 / 2, 5 / 6].forEach((frac) => {
        ctx.fillText(t.name, w * frac, mid);
      });
      tex.needsUpdate = true;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      // el logo se repite 3 veces alrededor del ecuador de la pelota, así
      // sin importar hacia dónde haya girado, siempre hay uno mirando a cámara
      const logoSize = w * 0.26;
      [1 / 6, 1 / 2, 5 / 6].forEach((frac) => {
        ctx.drawImage(img, w * frac - logoSize / 2, mid - logoSize / 2, logoSize, logoSize);
      });
      tex.needsUpdate = true;
    };
    // si el logo no carga (slug roto, sin internet, etc.) nunca queda en blanco
    img.onerror = drawTextFallback;
    img.src = `https://cdn.simpleicons.org/${t.slug}`;

    return tex;
  }

  // ── Lienzo a PANTALLA COMPLETA ──────────────────────────────
  // El canvas se saca de su cajita y se pega a toda la ventana (fixed), así las
  // bolas pueden volar por TODA la pantalla. Solo rebotan en los bordes de la
  // ventana y después vuelven solas a su punto medio (el centro de la sección).
  canvas.classList.add('stack-canvas-full');
  document.body.appendChild(canvas);

  let vw = window.innerWidth, vh = window.innerHeight;
  let ppu = 37;                     // píxeles por unidad 3D (en el plano z=0)
  const half = { x: 20, y: 12 };    // mitad visible de la pantalla, en unidades 3D

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, vw / vh, 0.1, 300);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  // (sin tone mapping a propósito: así el blanco se queda blanco y no gris)

  // Luces "direccionales": iluminan parejo en toda la pantalla, sin importar
  // dónde esté la bola (las luces puntuales solo alumbraban bien el centro).
  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 0.62);
  key.position.set(6, 9, 10);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.25);
  fill.position.set(-8, 2, 6);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xff3355, 0.3);
  rim.position.set(-6, -5, 4);
  scene.add(rim);

  // ── Física ──
  const RADIUS = 1.0;
  const SPRING = 140;         // qué tan fuerte "jala" cada esfera hacia su punto medio (regresan muy rápido)
  const DAMPING = 21;         // freno por segundo: casi crítico = vuelve rápido y casi sin rebotar
  const MAX_SPEED = 140;      // velocidad máxima de los disparos (unidades/seg)
  const SIZE_BOOST = 1.2;     // bolas 20 % más grandes (todo el racimo escala igual)
  const CURSOR_R = 0.45;      // "tamaño" del cursor: toca las bolas que tiene debajo
  const MAX_TOUCHED = 3;      // el cursor empuja como máximo 3 bolas a la vez (las del frente)
  const PUSH = 6000;          // qué tan fuerte empuja al tocar (disparo)
  const KICK = 14;            // cuánto "arrastra" a la bola si mueves el cursor rápido
  const EDGE_BOUNCE = 0.75;   // cuánto rebotan al chocar con el borde de la pantalla
  const Z_LIMIT = 4.6;        // profundidad máxima (las bolas se apilan en 3D sin cruzarse)
  const SUBSTEPS = 3;         // la física corre 3 veces por cuadro: así a alta velocidad no se atraviesan
  const COLLIDE_ITERS = 2;    // pasadas de choque por sub-paso
  const COLLIDE_SOFT = 0.9;   // qué tan rápido se separan al chocar
  const RESTITUTION = 0.3;    // rebote entre bolas
  const VEL_SHARE = 0.35;     // cuánto movimiento le pasa una bola a otra al chocar (suave: no se arma un "desparrame")
  const HOME_FIT = 0.8;       // separación de las posiciones de reposo (1 = sin cruzarse ni al tamaño máximo)

  const spheres = [];
  const geo = new THREE.SphereGeometry(RADIUS, 64, 64);

  // Racimo alrededor del centro de la sección. Cada bola guarda su posición
  // LOCAL dentro del racimo; la "casa" real = centro de la sección + local.
  const cols = 4;
  const totalRows = Math.ceil(TECHS.length / cols);
  TECHS.forEach((t, i) => {
    const tex = makeSphereTexture(t);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.45,
      reflectivity: 0.3,
      envMapIntensity: 0.6,
    });
    const mesh = new THREE.Mesh(geo, mat);

    // Cada bola "respira": nace chica, crece hasta su tamaño máximo y vuelve a encogerse,
    // una y otra vez, a su propio ritmo (y arrancan en momentos distintos).
    const minScale = 0.45 + Math.random() * 0.25;   // tamaño mínimo
    const maxScale = 1.15 + Math.random() * 0.35;   // tamaño máximo
    const period = 5 + Math.random() * 6;           // segundos por ciclo completo
    const phase = Math.random();
    const scale0 = minScale + (maxScale - minScale) * 0.5 * (1 - Math.cos(Math.PI * 2 * phase));
    mesh.scale.setScalar(scale0);

    // arranque provisional en cuadrícula; abajo se acomodan en 3D para que no se crucen
    const col = i % cols;
    const row = Math.floor(i / cols);
    const local = new THREE.Vector3(
      (col - (cols - 1) / 2) * 1.8,
      (row - (totalRows - 1) / 2) * 1.8,
      (Math.random() - 0.5) * 4
    );
    mesh.lookAt(0, 0, 100);   // arranca de frente a la cámara
    scene.add(mesh);

    spheres.push({
      mesh,
      local,
      home: new THREE.Vector3(),
      minScale, maxScale, period, phase,
      scale: scale0,
      radius: RADIUS * scale0,
      maxR: RADIUS * maxScale,
      vel: new THREE.Vector3(0, 0, 0),
      spinAxis: new THREE.Vector3(Math.random() - 0.5, 1, (Math.random() - 0.5) * 0.4).normalize(),
    });
  });

  // Acomoda las posiciones de reposo en 3D (adelante/atrás también) para que ninguna bola
  // se cruce con otra, ni siquiera al crecer: así se tapan por profundidad pero no se mezclan.
  (function relaxHomes() {
    const n = spheres.length;
    for (let it = 0; it < 400; it++) {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const A = spheres[i].local, B = spheres[j].local;
          let dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z;
          let d = Math.hypot(dx, dy, dz);
          const need = (spheres[i].maxR + spheres[j].maxR) * HOME_FIT;
          if (d < need) {
            if (d < 1e-4) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dz = Math.random() - 0.5; d = Math.hypot(dx, dy, dz); }
            const k = (need - d) * 0.5 / d;
            A.x += dx * k; A.y += dy * k; A.z += dz * k;
            B.x -= dx * k; B.y -= dy * k; B.z -= dz * k;
          }
        }
      }
      // las jala suavemente al centro (racimo compacto) y limita la profundidad
      for (let i = 0; i < n; i++) {
        const L = spheres[i].local;
        L.x *= 0.99; L.y *= 0.99; L.z *= 0.99;
        L.z = Math.max(-3.2, Math.min(3.2, L.z));
      }
    }
    // centrar el racimo
    let mx = 0, my = 0, mz = 0;
    spheres.forEach((sp) => { mx += sp.local.x; my += sp.local.y; mz += sp.local.z; });
    mx /= n; my /= n; mz /= n;
    spheres.forEach((sp) => { sp.local.x -= mx; sp.local.y -= my; sp.local.z -= mz; });
  })();
  const meshList = spheres.map((s) => s.mesh);

  // ── Tamaño de pantalla / cámara ──
  // La cámara se aleja lo justo para que 1 unidad 3D = `ppu` píxeles en el plano
  // z=0. Así las bolas miden lo mismo en pantalla que antes, en cualquier ventana.
  function layout() {
    vw = window.innerWidth; vh = window.innerHeight;
    ppu = (vw < 600 ? 30 : 37) * SIZE_BOOST;
    const tan = Math.tan((camera.fov * Math.PI / 180) / 2);
    const d = (vh / 2) / (ppu * tan);
    camera.position.set(0, 0, d);
    camera.aspect = vw / vh;
    camera.far = d + 80;
    camera.updateProjectionMatrix();
    renderer.setSize(vw, vh);
    half.x = vw / (2 * ppu);
    half.y = vh / (2 * ppu);
  }
  window.addEventListener('resize', layout);

  // Centro de la caja del stack (en coordenadas 3D) + cuánto de ella se ve en pantalla
  const origin = new THREE.Vector3();
  function updateOrigin() {
    const r = wrap.getBoundingClientRect();
    origin.set(
      ((r.left + r.width / 2) - vw / 2) / ppu,
      -((r.top + r.height / 2) - vh / 2) / ppu,
      0
    );
    const overlap = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    return r.height > 0 ? overlap / r.height : 0;
  }

  // ── Mouse / dedo: la posición en pantalla se convierte directo a 3D ──
  const mouse = new THREE.Vector3();
  const mouseVel = new THREE.Vector3();   // velocidad del cursor (unidades/seg), para "lanzar" las bolas
  let mouseActive = false;
  let lastMoveT = 0;
  function setMouse(cx, cy) {
    const nx = (cx - vw / 2) / ppu, ny = -(cy - vh / 2) / ppu;
    const now = performance.now();
    const dtm = (now - lastMoveT) / 1000;
    if (mouseActive && dtm > 0.002 && dtm < 0.12) {
      mouseVel.x += ((nx - mouse.x) / dtm - mouseVel.x) * 0.5;
      mouseVel.y += ((ny - mouse.y) / dtm - mouseVel.y) * 0.5;
    }
    lastMoveT = now;
    mouse.set(nx, ny, 0);
    mouseActive = true;
  }
  function releaseMouse() { mouseActive = false; mouseVel.set(0, 0, 0); }
  window.addEventListener('mousemove', (e) => setMouse(e.clientX, e.clientY), { passive: true });
  document.documentElement.addEventListener('mouseleave', releaseMouse);
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) setMouse(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchend', releaseMouse, { passive: true });

  // ── CLIC = SALTO ──
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let active = false;
  function bounceAt(cx, cy) {
    ndc.set((cx / vw) * 2 - 1, -(cy / vh) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(meshList);
    if (hits.length > 0) {
      const sp = spheres.find((x) => x.mesh === hits[0].object);
      if (sp) {
        sp.vel.y += 7 + Math.random() * 2;
        sp.vel.x += (Math.random() - 0.5) * 4;
        sp.vel.z += (Math.random() - 0.5) * 2;
      }
    }
  }
  window.addEventListener('click', (e) => {
    if (!active) return;
    // no interferir con links, botones ni formularios
    if (e.target.closest && e.target.closest('a, button, input, textarea, select, label')) return;
    bounceAt(e.clientX, e.clientY);
  });
  window.addEventListener('touchstart', (e) => {
    if (active && e.touches[0]) bounceAt(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  // ── Simulación ──
  const tmp = new THREE.Vector3();
  const prevOrigin = new THREE.Vector3();
  const touching = [];
  const shift = new THREE.Vector3();
  let simTime = 0;

  // cada bola "respira": de chica a grande y de vuelta, a su propio ritmo
  function applyBreathing() {
    spheres.forEach((s) => {
      const k = 0.5 * (1 - Math.cos(Math.PI * 2 * (simTime / s.period + s.phase)));
      s.scale = s.minScale + (s.maxScale - s.minScale) * k;
      s.radius = RADIUS * s.scale;
      s.mesh.scale.setScalar(s.scale);
    });
  }

  function snapToHome() {
    prevOrigin.copy(origin);
    applyBreathing();
    spheres.forEach((s) => {
      s.home.copy(origin).add(s.local);
      s.mesh.position.copy(s.home);
      s.vel.set(0, 0, 0);
    });
  }

  // Choque entre bolas: no se atraviesan ni se mezclan. Las grandes se mueven menos que las chicas.
  function collide() {
    const n = spheres.length;
    for (let it = 0; it < COLLIDE_ITERS; it++) {
      for (let i = 0; i < n; i++) {
        const a = spheres[i];
        for (let j = i + 1; j < n; j++) {
          const b = spheres[j];
          const pa = a.mesh.position, pb = b.mesh.position;
          let dx = pa.x - pb.x, dy = pa.y - pb.y, dz = pa.z - pb.z;
          const minD = a.radius + b.radius;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= minD * minD) continue;
          let d = Math.sqrt(d2);
          if (d < 1e-4) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dz = Math.random() - 0.5; d = Math.hypot(dx, dy, dz); }
          const nx = dx / d, ny = dy / d, nz = dz / d;
          const wa = 1 / (a.radius * a.radius), wb = 1 / (b.radius * b.radius);
          const wsum = wa + wb;

          // separarlas
          const push = (minD - d) * COLLIDE_SOFT;
          pa.x += nx * push * wa / wsum; pa.y += ny * push * wa / wsum; pa.z += nz * push * wa / wsum;
          pb.x -= nx * push * wb / wsum; pb.y -= ny * push * wb / wsum; pb.z -= nz * push * wb / wsum;

          // y que reboten suave (si se estaban acercando)
          const rel = (a.vel.x - b.vel.x) * nx + (a.vel.y - b.vel.y) * ny + (a.vel.z - b.vel.z) * nz;
          if (rel < 0) {
            const jimp = -(1 + RESTITUTION) * rel / wsum * VEL_SHARE;
            a.vel.x += nx * jimp * wa; a.vel.y += ny * jimp * wa; a.vel.z += nz * jimp * wa;
            b.vel.x -= nx * jimp * wb; b.vel.y -= ny * jimp * wb; b.vel.z -= nz * jimp * wb;
          }
        }
      }
    }
  }

  function integrate(dt) {
    spheres.forEach((s) => {
      const pos = s.mesh.position;
      s.home.copy(origin).add(s.local);

      // resorte: siempre jala la esfera de vuelta a su punto medio
      tmp.copy(s.home).sub(pos);
      s.vel.addScaledVector(tmp, SPRING * dt);

      // El cursor SOLO empuja las bolas que está tocando (las 2-3 del frente), no todas:
      // así el centro nunca se queda vacío.
      if (touching.indexOf(s) !== -1) {
        tmp.set(pos.x - mouse.x, pos.y - mouse.y, 0);
        const dist = tmp.length();
        const reach = s.radius + CURSOR_R;
        const f = 0.1 + 0.9 * Math.max(0, 1 - dist / reach);   // más fuerte si lo tocas por el centro
        if (dist > 0.001) tmp.multiplyScalar(1 / dist); else tmp.set(0, 1, 0);

        // Dirección del disparo: hacia afuera del racimo y hacia la cámara. Así la bola sale
        // por donde NO hay otras bolas (si empujara hacia adentro, chocaría y perdería fuerza).
        const ox = pos.x - origin.x, oy = pos.y - origin.y;
        const od = Math.hypot(ox, oy);
        const buried = Math.max(0, 1 - od / 3.5);                  // 1 = enterrada en el centro del racimo
        let ex = tmp.x * 0.5 + (od > 0.01 ? ox / od : 0) * 0.9;
        let ey = tmp.y * 0.5 + (od > 0.01 ? oy / od : 0) * 0.9;
        let ez = 0.4 + 0.9 * buried;
        const el = Math.hypot(ex, ey, ez) || 1;
        s.vel.x += (ex / el) * PUSH * f * dt;                      // empuje (disparo)
        s.vel.y += (ey / el) * PUSH * f * dt;
        s.vel.z += (ez / el) * PUSH * f * dt;
        s.vel.x += mouseVel.x * KICK * f * dt;                     // y si barres rápido,
        s.vel.y += mouseVel.y * KICK * f * dt;                     // salen disparadas en esa dirección
      }

      s.vel.multiplyScalar(Math.exp(-DAMPING * dt));
      if (s.vel.length() > MAX_SPEED) s.vel.setLength(MAX_SPEED);
      pos.addScaledVector(s.vel, dt);
    });
  }

  function walls() {
    spheres.forEach((s) => {
      const pos = s.mesh.position;
      // paredes = los BORDES DE LA PANTALLA. Rebotan y el resorte las trae de vuelta.
      const r = s.radius;
      const xMax = Math.max(0, half.x - r);
      const yMax = Math.max(0, half.y - r);
      if (pos.x < -xMax) { pos.x = -xMax; s.vel.x =  Math.abs(s.vel.x) * EDGE_BOUNCE; }
      if (pos.x >  xMax) { pos.x =  xMax; s.vel.x = -Math.abs(s.vel.x) * EDGE_BOUNCE; }
      if (pos.y < -yMax) { pos.y = -yMax; s.vel.y =  Math.abs(s.vel.y) * EDGE_BOUNCE; }
      if (pos.y >  yMax) { pos.y =  yMax; s.vel.y = -Math.abs(s.vel.y) * EDGE_BOUNCE; }
      if (pos.z < -Z_LIMIT) { pos.z = -Z_LIMIT; s.vel.z =  Math.abs(s.vel.z) * EDGE_BOUNCE; }
      if (pos.z >  Z_LIMIT) { pos.z =  Z_LIMIT; s.vel.z = -Math.abs(s.vel.z) * EDGE_BOUNCE; }
    });
  }

  function step(dtFull) {
    dtFull = Math.min(dtFull, 1 / 30); // evita saltos grandes si la pestaña estuvo en background

    // tamaños: cada bola crece y se encoge a su ritmo
    simTime += dtFull;
    applyBreathing();

    // Cuando haces scroll, el centro de la sección se mueve: todas las bolas se mueven
    // exactamente igual (como si estuvieran pegadas a la página), así no se quedan atrás.
    shift.copy(origin).sub(prevOrigin);
    prevOrigin.copy(origin);
    spheres.forEach((s) => s.mesh.position.add(shift));

    // ¿Qué bolas toca el cursor? Las que lo tienen bajo su silueta; máximo 3, las más cercanas a la cámara.
    touching.length = 0;
    if (mouseActive) {
      spheres.forEach((sp) => {
        const dx = sp.mesh.position.x - mouse.x, dy = sp.mesh.position.y - mouse.y;
        const reach = sp.radius + CURSOR_R;
        if (dx * dx + dy * dy < reach * reach) touching.push(sp);
      });
      touching.sort((a, b) => b.mesh.position.z - a.mesh.position.z);
      touching.length = Math.min(touching.length, MAX_TOUCHED);
    }
    mouseVel.multiplyScalar(Math.exp(-10 * dtFull));   // si el cursor se detiene, su "velocidad" se apaga

    // la física corre en sub-pasos (más precisa a gran velocidad)
    const dt = dtFull / SUBSTEPS;
    for (let k = 0; k < SUBSTEPS; k++) {
      integrate(dt);
      collide();
      walls();
    }

    // SOLO gira mientras se está moviendo (empujada por el mouse).
    // Quieta y en reposo = sin girar, para que el logo quede siempre de frente.
    spheres.forEach((s) => {
      const speed = s.vel.length();
      if (speed > 0.05) s.mesh.rotateOnAxis(s.spinAxis, speed * dtFull * 0.6);
    });
  }

  const clock = new THREE.Clock();
  let lastOpacity = '';

  function animate() {
    requestAnimationFrame(animate);

    // ¿cuánto de la sección "Mi Stack" se ve ahora? (si nada, no se dibuja nada)
    const frac = updateOrigin();
    const nowActive = frac > 0.02;
    if (nowActive !== active) {
      active = nowActive;
      if (active) snapToHome(); // al volver a la vista, aparecen armadas en su lugar
    }

    const op = active ? Math.min(1, frac * 2).toFixed(2) : '0';
    if (op !== lastOpacity) { canvas.style.opacity = op; lastOpacity = op; }

    if (!active) { clock.getDelta(); return; }
    step(clock.getDelta());
    renderer.render(scene, camera);
  }

  layout();
  updateOrigin();
  animate();
})();
