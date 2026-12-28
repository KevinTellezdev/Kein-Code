/* ============================================
   IDIOMAS  (EN por defecto  |  ES con el botón de arriba)

   El HTML ya viene en INGLÉS (eso es lo que ve Google y lo que se muestra al
   entrar). Aquí solo está el ESPAÑOL, que se usa cuando alguien pulsa "ES".

   Para cambiar un texto en español: busca su clave (la que sale en data-i18n
   dentro del HTML) en el diccionario ES de abajo y edítalo.
   Para cambiar uno en inglés: edítalo directamente en index.html.
   ============================================ */
(function () {
  const ES = {
    // menú
    'nav.home': 'Inicio', 'nav.about': 'Sobre Mí', 'nav.projects': 'Proyectos', 'nav.contact': 'Contacto',

    // portada
    'hero.title': 'Ingeniería<br>&amp;&nbsp;<span class="accent">Desarrollo Web</span>',
    'hero.glitch': 'Ingeniería',
    'hero.kicker': 'Desarrollador Creativo',
    'hero.btn1': 'Ver Proyectos',
    'hero.btn2': 'Contáctame',

    // sobre mí
    'about.tag': 'Sobre mí',
    'about.lead': 'Soy un desarrollador web con una mentalidad creativa y una pasión por la ingeniería. Me inspira explorar nuevas tecnologías, experimentar con ideas y encontrar formas innovadoras de transformar conceptos en soluciones digitales.',
    'seated.alt': 'Avatar trabajando en su laptop',
    'seated.p1': '<span class="hl">Desarrollo</span> páginas y aplicaciones web con HTML, CSS, JavaScript y React, con Node.js, PHP y Laravel por detrás, conectadas a bases de datos como MySQL y MongoDB.',
    'seated.p2': '<span class="hl">Diseño</span> interfaces modernas y claras que se ven bien en computador y en celular, pensadas para que tu negocio se vea profesional y tus clientes encuentren lo que buscan.',

    // lo que ofrezco
    'offer.tag': 'Lo que ofrezco',
    'offer.title': 'Habilidades &amp;<br>Tecnologías',
    'card1.t': 'Desarrollo Rápido',
    'card1.p': 'Entrego páginas web funcionales y optimizadas en tiempo récord sin sacrificar calidad ni diseño.',
    'card2.t': 'Diseño que Convierte',
    'card2.p': 'Cada pixel tiene un propósito. Diseño interfaces que guían al usuario hacia la acción que tu negocio necesita.',
    'card3.t': '100% Responsive',
    'card3.p': 'Tu web se ve perfecta en cualquier dispositivo. Mobile-first es el estándar, no una opción.',
    'stack.title': 'Mi Stack Tecnológico',

    // proyectos
    'proj.tag': 'Portafolio',
    'proj.title': 'Proyectos',
    'proj.all': 'Todos',
    'proj.view': 'Ver proyecto →',
    'proj.dev': 'En desarrollo →',
    'proj.soon': 'Próximamente →',
    'p1.d': 'Web corporativa para empresa de transporte. Responsive y optimizada para SEO.',
    'p2.d': 'Landing para empresa tech en Zipaquirá. Diseño oscuro con integración WhatsApp.',
    'p3.t': 'Empresa de Aseo',
    'p3.d': 'Sitio web para empresa de limpieza. Catálogo de servicios y botón WhatsApp.',
    'p4.t': 'Tienda Online',
    'p4.d': 'E-commerce con carrito, pasarela de pagos y panel de administración.',
    'p5.t': 'Dashboard Admin',
    'p5.d': 'Panel de control con gráficas, gestión de usuarios y reportes en tiempo real.',
    'p6.tag': 'Tu idea',
    'p6.t': 'Tu proyecto aquí',
    'p6.d': '¿Tienes una idea? Construyamos juntos tu presencia digital.',
    'p6.link': 'Contáctame →',

    // contacto
    'ct.tag': 'Contacto',
    'ct.title': 'Trabajemos<br>Juntos',
    'ct.p': '¿Quieres una página web profesional para tu negocio? Cuéntame tu idea y te doy una propuesta sin costo.',
    'ct.name': 'Tu nombre',
    'ct.email': 'Tu correo electrónico',
    'ct.subject': 'Asunto',
    'ct.msg': 'Cuéntame sobre tu proyecto...',
    'ct.send': 'Enviar por WhatsApp 🚀',
    'wa.float': 'https://wa.me/573243965891?text=Hola%20quiero%20una%20p%C3%A1gina%20web',
  };

  // textos que se arman desde JavaScript (no están en el HTML)
  const JS = {
    en: {
      'proj.more': 'See more projects',
      'proj.less': 'Show less',
      'wa.hi': "Hi Kein Code! I'm {name}.",
      'wa.visitor': 'a visitor',
      'wa.email': ' My email is {email}.',
      'wa.subject': ' Subject: {subject}.',
      'wa.default': ' I want a website.',
    },
    es: {
      'proj.more': 'Ver más proyectos',
      'proj.less': 'Ver menos',
      'wa.hi': 'Hola Kein Code! Soy {name}.',
      'wa.visitor': 'un visitante',
      'wa.email': ' Mi correo es {email}.',
      'wa.subject': ' Asunto: {subject}.',
      'wa.default': ' Quiero una página web.',
    },
  };

  // frases que se escriben solas en la portada
  const PHRASES = {
    en: [
      'Where engineering meets creativity.',
      'Ideas turned into digital experiences.',
      'Clean code, bold design, real results.',
      'Websites that turn visitors into clients.',
    ],
    es: [
      'Donde la ingeniería se encuentra con la creatividad.',
      'Ideas convertidas en experiencias digitales.',
      'Código limpio, diseño audaz, resultados reales.',
      'Páginas web que convierten visitas en clientes.',
    ],
  };

  // título y metadatos de la pestaña / buscadores
  const META = {
    en: {
      title: 'Kein Code — Creative Web Development',
      description: 'Kein Code: professional web development. Modern, fast and optimized websites that turn visitors into clients. HTML, CSS, JavaScript, React.',
      ogTitle: 'Kein Code — Professional Web Development',
      ogDesc: 'Modern design, clean code and real results for your business. Websites that convert.',
    },
    es: {
      title: 'Kein Code — Desarrollo Web Creativo',
      description: 'Kein Code: desarrollo web profesional. Páginas web modernas, rápidas y optimizadas que convierten visitas en clientes. HTML, CSS, JavaScript, React.',
      ogTitle: 'Kein Code — Desarrollo Web Profesional',
      ogDesc: 'Diseño moderno, código limpio y resultados reales para tu negocio. Páginas web que convierten.',
    },
  };

  // ───────── motor ─────────
  const store = new WeakMap(); // guarda el texto original en inglés de cada elemento
  let lang = 'en';

  function remember(el) {
    if (store.has(el)) return store.get(el);
    const rec = { text: null, html: null, attrs: {} };
    if (el.hasAttribute('data-i18n')) rec.text = el.textContent;
    if (el.hasAttribute('data-i18n-html')) rec.html = el.innerHTML;
    if (el.hasAttribute('data-i18n-attr')) {
      el.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
        const name = pair.split(':')[0].trim();
        if (name) rec.attrs[name] = el.getAttribute(name);
      });
    }
    store.set(el, rec);
    return rec;
  }

  function setMeta(sel, attr, value) {
    const m = document.querySelector(sel);
    if (m) m.setAttribute(attr, value);
  }

  function apply(l) {
    lang = l;
    const pick = (key, original) => (l === 'es' && ES[key] !== undefined ? ES[key] : original);

    document.querySelectorAll('[data-i18n], [data-i18n-html], [data-i18n-attr]').forEach((el) => {
      const rec = remember(el);
      if (rec.text !== null) el.textContent = pick(el.getAttribute('data-i18n'), rec.text);
      if (rec.html !== null) el.innerHTML = pick(el.getAttribute('data-i18n-html'), rec.html);
      if (el.hasAttribute('data-i18n-attr')) {
        el.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
          const [name, key] = pair.split(':').map((x) => x.trim());
          if (name && key) el.setAttribute(name, pick(key, rec.attrs[name]));
        });
      }
    });

    const m = META[l];
    document.title = m.title;
    setMeta('meta[name="description"]', 'content', m.description);
    setMeta('meta[property="og:title"]', 'content', m.ogTitle);
    setMeta('meta[property="og:description"]', 'content', m.ogDesc);
    setMeta('meta[name="twitter:title"]', 'content', m.title);
    document.documentElement.lang = l;

    document.querySelectorAll('#lang-toggle [data-lang]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lang') === l);
    });
    try { localStorage.setItem('lang', l); } catch (e) { /* sin almacenamiento: no pasa nada */ }
    window.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  }

  window.I18N = {
    get lang() { return lang; },
    set: (l) => apply(l === 'es' ? 'es' : 'en'),
    phrases: () => PHRASES[lang],
    t: (key, vars) => {
      let str = (JS[lang] && JS[lang][key]) || JS.en[key] || key;
      if (vars) Object.keys(vars).forEach((k) => { str = str.replace('{' + k + '}', vars[k]); });
      return str;
    },
  };

  function init() {
    let saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) { /* ignorar */ }
    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      toggle.addEventListener('click', (e) => {
        const target = e.target.closest('[data-lang]');
        // clic en una de las dos opciones = esa; clic en el medio = cambiar al otro
        window.I18N.set(target ? target.getAttribute('data-lang') : (lang === 'en' ? 'es' : 'en'));
      });
    }
    if (saved === 'es') apply('es');
    else {
      // inglés: solo marca el botón (el HTML ya está en inglés)
      document.querySelectorAll('#lang-toggle [data-lang]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-lang') === 'en'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
