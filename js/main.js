// Schavel Design · interacciones y animaciones (vanilla, sin dependencias)
(function () {
  var d = document, w = window, root = d.documentElement;
  root.classList.remove('no-js');
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = w.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- Menú móvil ----------
  var btn = d.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', function () {
    var open = d.body.classList.toggle('menu-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });

  // ---------- Cabecera + barra de progreso + línea de pasos ----------
  var header = d.querySelector('.header');
  var bar = d.createElement('div'); bar.className = 'progress'; d.body.appendChild(bar);
  var steps = d.querySelector('.steps');
  var ticking = false;
  function onScroll() {
    var y = w.scrollY, h = root.scrollHeight - w.innerHeight;
    header && header.classList.toggle('scrolled', y > 20);
    bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    if (steps) {
      var r = steps.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (w.innerHeight * 0.85 - r.top) / (r.height + w.innerHeight * 0.3)));
      steps.style.setProperty('--p', p.toFixed(3));
    }
    ticking = false;
  }
  w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- Titular palabra a palabra ----------
  d.querySelectorAll('[data-split]').forEach(function (el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var o = d.createElement('span'); o.className = 'split-word';
            var s = d.createElement('span'); s.textContent = part;
            s.style.transitionDelay = (0.08 + i++ * 0.07) + 's';
            o.appendChild(s); frag.appendChild(o);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains('rotator')) { walk(n); }
      });
    })(el);
  });
  requestAnimationFrame(function () { requestAnimationFrame(function () { d.body.classList.add('ready'); }); });

  // ---------- Palabra rotatoria ----------
  d.querySelectorAll('.rotator').forEach(function (r) {
    (r.getAttribute('data-words') || '').split(',').forEach(function (wd) {
      if (!wd) return; var s = d.createElement('span'); s.textContent = wd; s.setAttribute('aria-hidden', 'true'); r.appendChild(s);
    });
    var items = r.querySelectorAll('span'), k = 0;
    if (items.length < 2) return;
    setInterval(function () {
      var cur = items[k]; k = (k + 1) % items.length;
      cur.classList.remove('on'); cur.classList.add('out');
      items[k].classList.remove('out'); items[k].classList.add('on');
      setTimeout(function () { cur.classList.remove('out'); }, 650);
    }, 2400);
  });

  // ---------- Aparición escalonada ----------
  var groups = new Map();
  d.querySelectorAll('.reveal').forEach(function (el) {
    var p = el.parentElement, n = groups.get(p) || 0;
    el.style.setProperty('--d', (n * 0.09) + 's'); groups.set(p, n + 1);
  });
  // ---------- Contadores ----------
  function count(el) {
    var end = parseFloat(el.getAttribute('data-count')), dur = 1400, t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var targets = d.querySelectorAll('.reveal, [data-count]');
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.hasAttribute('data-count')) count(e.target); else e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else targets.forEach(function (el) { el.classList.add('in'); });

  // ---------- Tarjetas: foco que sigue al ratón + inclinación 3D ----------
  if (fine && !reduce) {
    d.querySelectorAll('.card, .price').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        var rx = ((y / r.height) - .5) * -6, ry = ((x / r.width) - .5) * 6;
        c.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-6px)';
      });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
    // Botones magnéticos
    d.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
    // Maqueta del hero sigue al ratón
    var mock = d.querySelector('.mock'), hero = d.querySelector('.hero');
    if (mock && hero) hero.addEventListener('pointermove', function (e) {
      var x = e.clientX / w.innerWidth - .5, y = e.clientY / w.innerHeight - .5;
      mock.style.transform = 'rotateY(' + (-14 + x * 16) + 'deg) rotateX(' + (8 - y * 12) + 'deg)';
    });
  }

  // ---------- Rejilla de píxeles interactiva (inspirada en el logo) ----------
  var cv = d.getElementById('pixel-canvas');
  if (cv && !reduce) {
    var ctx = cv.getContext('2d'), S = 28, cells = [], cols, rows, mx = -999, my = -999, dpr = Math.min(w.devicePixelRatio || 1, 2), running = true;
    function size() {
      var r = cv.getBoundingClientRect();
      cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(r.width / S); rows = Math.ceil(r.height / S); cells = new Float32Array(cols * rows);
    }
    size(); w.addEventListener('resize', size);
    cv.parentElement.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    });
    cv.parentElement.addEventListener('pointerleave', function () { mx = my = -999; });
    new IntersectionObserver(function (en) { running = en[0].isIntersecting; if (running) requestAnimationFrame(draw); }).observe(cv);
    function draw() {
      if (!running) return;
      var W = cv.width / dpr, H = cv.height / dpr;
      ctx.clearRect(0, 0, W, H);
      // chispas aleatorias
      if (Math.random() < .5) { var ri = (Math.random() * cells.length) | 0; cells[ri] = Math.max(cells[ri], .6); }
      var cx = (mx / S) | 0, cy = (my / S) | 0;
      for (var y = -3; y <= 3; y++) for (var x = -3; x <= 3; x++) {
        var ix = cx + x, iy = cy + y;
        if (ix >= 0 && iy >= 0 && ix < cols && iy < rows) {
          var dist = Math.sqrt(x * x + y * y); if (dist < 3.2) cells[iy * cols + ix] = Math.max(cells[iy * cols + ix], 1 - dist / 3.4);
        }
      }
      for (var i = 0; i < cells.length; i++) {
        var v = cells[i]; if (v < .01) continue;
        var px = (i % cols) * S, py = ((i / cols) | 0) * S, fx = px / W;
        ctx.fillStyle = (fx > .5 && v > .8) ? 'rgba(255,184,28,' + (v * .55) + ')' : 'rgba(47,107,255,' + (v * .55) + ')';
        ctx.fillRect(px + 3, py + 3, S - 6, S - 6);
        cells[i] = v * .955;
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  // ---------- Cookies + Google Analytics (solo con consentimiento) ----------
  var GA = root.getAttribute('data-ga'), ck = d.querySelector('.cookie'), choice = null;
  try { choice = localStorage.getItem('sd-cookies'); } catch (e) {}
  // Si se activa Analytics después, quien solo vio el aviso técnico vuelve a ver el aviso con elección
  if (GA && choice === 'ok') choice = null;
  function loadGA() {
    if (!GA || w.gtag) return;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date());
    var s = d.createElement('script'); s.async = true;
    if (GA.indexOf('GTM-') === 0) {
      // Etiqueta de Google (contenedor) tal como la entrega Analytics
      s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GA;
    } else {
      w.gtag('config', GA, { anonymize_ip: true });
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    }
    d.head.appendChild(s);
  }
  if (choice === 'all') loadGA();
  try { if (ck && !choice) setTimeout(function () { ck.classList.add('show'); }, 1500); } catch (e) {}
  d.querySelectorAll('[data-cookie]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-cookie');
      try { localStorage.setItem('sd-cookies', v); } catch (e) {}
      ck.classList.remove('show');
      if (v === 'all') loadGA();
    });
  });
  // Contactos como conversiones: clics en WhatsApp y teléfono
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !w.gtag) return;
    var h = a.getAttribute('href');
    if (h.indexOf('wa.me') > -1) w.gtag('event', 'contacto_whatsapp', { page_path: location.pathname });
    else if (h.indexOf('tel:') === 0) w.gtag('event', 'contacto_llamada', { page_path: location.pathname });
  });

  // ---------- Formulario de presupuesto → WhatsApp ----------
  var f = d.getElementById('presupuesto');
  if (f) f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
    var msg = 'Hola, quiero pedir presupuesto.\n' +
      '• Nombre: ' + v('nombre') + '\n' +
      '• Empresa: ' + v('empresa') + '\n' +
      '• Servicio: ' + v('servicio') + '\n' +
      '• Presupuesto aprox.: ' + v('rango') + '\n' +
      '• Detalles: ' + v('mensaje');
    w.open('https://wa.me/34611534215?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();
