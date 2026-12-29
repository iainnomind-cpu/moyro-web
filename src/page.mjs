// Plantilla de la página. Recibe el contenido de content/sitio.json y devuelve el HTML final.
// Todo el texto que viene del panel pasa por e() para escaparlo.

const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = (a) => (Array.isArray(a) ? a.filter((x) => x != null && x !== '') : []);
const digits = (s) => String(s ?? '').replace(/\D/g, '');
const mx = (s) => { const d = digits(s); return d.length === 10 ? '52' + d : d; };
const fmtTel = (s) => { const d = digits(s).slice(-10); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(s ?? ''); };
const paras = (s, cls = '') => String(s ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p class="${cls}">${e(p)}</p>`).join('\n      ');
const icon = (name, fallback) => `<svg aria-hidden="true"><use href="#i-${e(name || fallback)}"/></svg>`;
const FOCO = { izquierda: '15% 50%', centro: '50% 50%', derecha: '85% 50%' };
const ICON40 = new Set(['industrial', 'construccion', 'automotriz', 'camion', 'agricola']);

// Dirección pública del sitio (también la usa scripts/build.mjs para el sitemap)
export const SITIO = 'https://manguerasmoyro.com';

// Datos del negocio para buscadores (schema.org). Salen de lo mismo que se ve en la sección de contacto.
function datosNegocio(d, { wa, imagen }) {
  const c = d.contacto || {};
  const [localidad, estado] = String(c.ciudad ?? '').split(',').map((x) => x.trim());
  const tels = [...new Set([...list(c.telefonos).map((t) => mx(t.numero)), wa])].filter((t) => /^52\d{10}$/.test(t)).map((t) => `+${t}`);
  const redes = [c.facebook, c.instagram, c.x].filter(Boolean);
  const nombre = 'Mangueras y Conexiones MOYRO';
  const grafo = [
    { '@type': 'WebSite', '@id': `${SITIO}/#sitio`, url: `${SITIO}/`, name: nombre, alternateName: 'MOYRO', inLanguage: 'es-MX', publisher: { '@id': `${SITIO}/#negocio` } },
    {
      '@type': 'LocalBusiness', '@id': `${SITIO}/#negocio`, name: nombre, url: `${SITIO}/`,
      description: d.seo?.descripcion || undefined,
      logo: `${SITIO}/img/logo.png`, image: `${SITIO}${imagen || '/img/logo-og.jpg'}`,
      telephone: tels.length ? tels : undefined, email: c.correo || undefined,
      address: c.direccion ? { '@type': 'PostalAddress', streetAddress: c.direccion, addressLocality: localidad || undefined, addressRegion: estado || undefined, postalCode: /guzm[aá]n/i.test(localidad) ? '49000' : undefined, addressCountry: 'MX' } : undefined,
      sameAs: redes.length ? redes : undefined
    }
  ];
  // «<» se escapa para que ningún texto pueda cerrar la etiqueta script
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c');
}

export function render(d, { pic, partials, css, js }) {
  const c = d.contacto || {};
  const en = d.encabezado || {};
  const pie = d.pie || {};
  const wa = mx(c.whatsapp);
  const waLink = (msg) => `https://wa.me/${wa}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
  const hero = d.inicio || {};
  const sv = d.servicios || {};
  const se = d.sectores || {};
  const pr = d.proceso || {};
  const ab = d.nosotros || {};
  const te = d.testimonios || {};
  const cs = d.contacto_seccion || {};
  const ga = d.galeria || {};
  const fotos = ga.oculto ? [] : list(ga.fotos).filter((f) => f.imagen);
  const vi = d.video?.oculto ? {} : d.video || {};
  const momentos = list(vi.momentos).filter((m) => m.titulo && Number.isFinite(Number(m.segundo)));
  const mmss = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
  const cl = d.clientes || {};
  const clientes = cl.oculto ? [] : list(cl.lista).filter((x) => x.logo);
  const ma = d.marcas || {};
  const marcas = ma.oculto ? [] : list(ma.lista).filter((x) => x.logo);
  const logoTile = (x, hidden) => `<li${hidden ? ' aria-hidden="true"' : ''}>${pic(x.logo, { alt: hidden ? '' : x.nombre, sizes: '170px' }).html}</li>`;
  const pasos = pr.oculto ? [] : list(pr.pasos);
  const sectores = se.oculto ? [] : list(se.lista);
  const quotes = te.oculto ? [] : list(te.lista).filter((q) => q.texto);
  const direccion = [c.direccion, c.ciudad].filter(Boolean).join(', ');
  const mapQ = encodeURIComponent(direccion);
  const socials = [
    c.facebook && `<a href="${e(c.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icon('fb')}</a>`,
    c.instagram && `<a href="${e(c.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon('ig')}</a>`,
    c.x && `<a href="${e(c.x)}" target="_blank" rel="noopener" aria-label="X (Twitter)">${icon('x')}</a>`,
    wa && `<a href="${waLink()}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('wa')}</a>`
  ].filter(Boolean).join('\n          ');
  // el menú solo lleva a secciones que sí están en la página
  const visibles = { servicios: 1, presiones: 1, calculadora: 1, nosotros: 1, contacto: 1, marcas: marcas.length, sectores: sectores.length, proceso: pasos.length, video: vi.archivo, galeria: fotos.length, clientes: clientes.length, testimonios: quotes.length };
  const nav = (en.menu ? list(en.menu) : [['servicios', 'Servicios'], ['presiones', 'Presiones'], ['calculadora', 'Calculadora'], ['nosotros', 'Nosotros'], ['contacto', 'Contacto']].map(([destino, texto]) => ({ destino, texto })))
    .filter((m) => m.texto && visibles[m.destino]);
  const heroImg = pic(hero.imagen, { alt: hero.imagen_alt, sizes: '100vw', eager: true });
  const ogImg = pic.url(hero.imagen, 1200);
  const ticker = list(d.cinta).map((t) => `<span>${e(t)}</span>`).join('');

  return `<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(d.seo?.titulo)}</title>
<meta name="description" content="${e(d.seo?.descripcion)}">
<link rel="canonical" href="${SITIO}/">
<meta name="theme-color" content="#06363B">
<meta property="og:title" content="${e(d.seo?.titulo)}">
<meta property="og:description" content="${e(d.seo?.descripcion)}">
<meta property="og:image" content="${SITIO}${e(ogImg || '/img/logo-og.jpg')}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITIO}/">
<meta property="og:site_name" content="Mangueras y Conexiones MOYRO">
<meta property="og:locale" content="es_MX">
<script type="application/ld+json">${datosNegocio(d, { wa, imagen: ogImg })}</script>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230E747A'/%3E%3Cpath d='M10 10h10l12 20 12-20h10L37 38v18H27V38z' fill='%23fff'/%3E%3Cpath d='M14 10h8l10 17 10-17h8L36 35v21h-8V35z' fill='%23FF6600'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">
${heroImg.preload}
<style>
${css}</style>
<script>document.documentElement.classList.add('js');</script>
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>

${partials.icons}
<header class="hdr" id="hdr">
  <div class="wrap hdr-in">
    <a class="logo" href="#inicio" aria-label="Mangueras y Conexiones MOYRO, inicio"><picture class="lg-n"><source type="image/webp" srcset="/img/logo.webp"><img src="/img/logo.png" alt="" width="640" height="185"></picture><img class="lg-l" src="/img/logo-claro.webp" alt="" width="640" height="185"></a>
    <nav class="nav" id="nav" aria-label="Principal">
      ${nav.map((m) => `<a href="#${e(m.destino)}">${e(m.texto)}</a>`).join('\n      ')}
    </nav>
    <a class="btn btn-primary" href="${waLink(c.mensaje_whatsapp)}" target="_blank" rel="noopener">${icon('wa')}${e(en.boton || 'Cotizar por WhatsApp')}</a>
    <button class="burger" id="burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav"><span></span></button>
  </div>
</header>

<main id="main">
<section class="hero" id="inicio" aria-labelledby="h-hero">
  <div class="hero-media"${FOCO[hero.imagen_foco] ? ` style="--foco:${FOCO[hero.imagen_foco]}"` : ''}>${heroImg.html}</div>
  <div class="wrap">
    <div class="hero-in">
      <div>
        <span class="eyebrow rise" style="--d:.1s">${e(hero.etiqueta)}</span>
        <h1 id="h-hero" class="rise" style="--d:.2s">${e(hero.titulo)}${hero.titulo_resaltado ? ` <em>${e(hero.titulo_resaltado)}</em>` : ''}</h1>
        <p class="hero-lead rise" style="--d:.35s">${e(hero.texto)}</p>
        <div class="hero-cta rise" style="--d:.5s">
          <a class="btn btn-primary" href="${waLink(c.mensaje_whatsapp)}" target="_blank" rel="noopener">${icon('wa')}${e(hero.boton || 'Cotizar ahora')}</a>
          <a class="btn btn-ghost" href="#calculadora">${e(hero.boton2 || 'Calcular mi manguera')}${icon('arrow')}</a>
        </div>
      </div>
      <aside class="hero-card rise" style="--d:.6s" aria-labelledby="h-mini">
        <h2 id="h-mini">Clases de presión <span>PSI de trabajo</span></h2>
        <div class="mini-classes">
          <div class="mc"><b>Baja</b><div class="bar"><i style="--w:.16;background:var(--z-baja)"></i></div><small>hasta 1,000</small></div>
          <div class="mc"><b>Mediana</b><div class="bar"><i style="--w:.47;background:#4FB8C0;transition-delay:.15s"></i></div><small>1,000 – 3,000</small></div>
          <div class="mc"><b>Alta</b><div class="bar"><i style="--w:.78;background:var(--z-alta);transition-delay:.3s"></i></div><small>3,000 – 5,000</small></div>
          <div class="mc"><b>Extrema</b><div class="bar"><i style="--w:1;background:var(--orange);transition-delay:.45s"></i></div><small>5,000 – 6,500</small></div>
        </div>
        <a href="#presiones">Ver cómo está hecha cada una${icon('arrow')}</a>
      </aside>
    </div>
    ${list(hero.cifras).length ? `<div class="hero-stats rise" style="--d:.75s">
      ${list(hero.cifras).map((s) => `<div><strong${/^\d+$/.test(String(s.valor).trim()) ? ` data-count="${e(String(s.valor).trim())}"` : ''}>${e(s.valor)}</strong><span>${e(s.texto)}</span></div>`).join('\n      ')}
    </div>` : ''}
  </div>
  <div class="pulse" aria-hidden="true"></div>
</section>

${ticker ? `<div class="ticker" aria-hidden="true"><div class="ticker-track">${ticker}${ticker}</div></div>` : ''}

<section class="sec services" id="servicios" aria-labelledby="h-serv">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(sv.etiqueta || 'Servicios')}</span><h2 id="h-serv">${e(sv.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(sv.intro)}</p>
    </div>
    <div class="bento">
      ${sv.principal ? `<article class="card c-hose reveal">
        <div class="photo">${pic(sv.principal.imagen, { alt: '', sizes: '(max-width:1000px) 100vw, 66vw' }).html}</div>
        <div class="body">
          <div class="ic">${icon('manguera')}</div>
          <h3>${e(sv.principal.titulo)}</h3>
          <p>${e(sv.principal.texto)}</p>
          ${list(sv.principal.puntos).length ? `<ul>${list(sv.principal.puntos).map((p) => `<li>${e(p)}</li>`).join('')}</ul>` : ''}
          <div class="levels"><span>Baja</span><span>Mediana</span><span>Alta</span><span>Extrema</span></div>
        </div>
      </article>` : ''}
      ${sv.destacado ? `<article class="card c-fit reveal" style="--d:.08s">
        ${sv.destacado.imagen ? `<div class="ph">${pic(sv.destacado.imagen, { alt: sv.destacado.imagen_alt, sizes: '(max-width:1000px) 100vw, 33vw' }).html}<span class="ph-frame" aria-hidden="true"></span>${sv.destacado.etiqueta ? `<span class="ph-tag">${e(sv.destacado.etiqueta)}</span>` : ''}</div>` : ''}
        <div class="ic">${icon('conexion')}</div>
        <h3>${e(sv.destacado.titulo)}</h3>
        <p>${e(sv.destacado.texto)}</p>
        ${list(sv.destacado.puntos).length ? `<ul>${list(sv.destacado.puntos).map((p) => `<li>${e(p)}</li>`).join('')}</ul>` : ''}
      </article>` : ''}
    </div>
    <div class="bento-sm">
      ${list(sv.tarjetas).map((t, i) => `<article class="card${t.resaltar ? ' c-orange' : ''} reveal" style="--d:${(i * 0.08).toFixed(2)}s">
        ${t.imagen ? `<div class="card-ph">${pic(t.imagen, { alt: t.imagen_alt, sizes: '(max-width:640px) 100vw, 300px' }).html}</div>` : `<div class="ic">${icon(t.icono, 'manguera')}</div>`}
        <h3>${e(t.titulo)}</h3>
        <p>${e(t.texto)}</p>
      </article>`).join('\n      ')}
    </div>
  </div>
</section>

${marcas.length ? `<section class="brands" id="marcas" aria-labelledby="h-brands">
  <div class="wrap">
    <div class="brands-head reveal"><h2 id="h-brands">${e(ma.titulo)}</h2>${ma.intro ? `<p>${e(ma.intro)}</p>` : ''}</div>
    <ul class="brand-grid reveal">${marcas.map((x) => logoTile(x)).join('')}</ul>
  </div>
</section>` : ''}

<section class="sec classes on-dark" id="presiones" aria-labelledby="h-cls">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(d.presiones?.etiqueta || 'Guía de presiones')}</span><h2 id="h-cls">${e(d.presiones?.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(d.presiones?.intro)}</p>
    </div>
    ${partials.presiones}
  </div>
</section>

<section class="sec" id="calculadora" aria-labelledby="h-calc">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(d.calculadora?.etiqueta || 'Herramientas')}</span><h2 id="h-calc">${e(d.calculadora?.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(d.calculadora?.intro)}</p>
    </div>
    ${partials.calculadora}
  </div>
</section>

${sectores.length ? `<section class="sec sectors on-dark" id="sectores" aria-labelledby="h-sec">
  ${se.imagen ? `<div class="bg" aria-hidden="true">${pic(se.imagen, { alt: '', sizes: '100vw', id: 'parallax' }).html}</div>` : ''}
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(se.etiqueta || 'Sectores')}</span><h2 id="h-sec">${e(se.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(se.intro)}</p>
    </div>
    <div class="sec-grid">
      ${sectores.map((s, i) => `<article class="sector reveal" style="--d:${(i * 0.08).toFixed(2)}s"><svg viewBox="0 0 ${ICON40.has(s.icono) ? 40 : 24} ${ICON40.has(s.icono) ? 40 : 24}" aria-hidden="true"><use href="#i-${e(s.icono || 'industrial')}"/></svg><h3>${e(s.titulo)}</h3><p>${e(s.texto)}</p></article>`).join('\n      ')}
    </div>
  </div>
</section>` : ''}

${pasos.length ? `<section class="sec" id="proceso" aria-labelledby="h-proc">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(pr.etiqueta || 'Cómo trabajamos')}</span><h2 id="h-proc">${e(pr.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(pr.intro)}</p>
    </div>
    <div class="steps reveal" id="steps" style="--n:${Math.min(pasos.length, 5)}">
      <div class="fill" aria-hidden="true"></div>
      ${pasos.map((p, i) => `<div class="step"><div class="num">${i + 1}</div><h3>${e(p.titulo)}</h3><p>${e(p.texto)}</p></div>`).join('\n      ')}
    </div>
  </div>
</section>` : ''}

<section class="sec" id="nosotros" aria-labelledby="h-about"${pasos.length ? ' style="padding-top:0"' : ''}>
  <div class="wrap about">
    ${ab.imagen ? `<figure class="about-media reveal">
      ${pic(ab.imagen, { alt: ab.imagen_alt, sizes: '(max-width:900px) 100vw, 50vw' }).html}
      ${list(ab.etiquetas).length ? `<figcaption>${list(ab.etiquetas).map((t) => `<span class="tag"><i></i>${e(t)}</span>`).join('')}</figcaption>` : ''}
    </figure>` : ''}
    <div>
      <span class="eyebrow reveal">${e(ab.etiqueta || 'Acerca de nosotros')}</span>
      <h2 id="h-about" class="reveal">${e(ab.titulo)}</h2>
      ${ab.destacado ? `<p class="lede reveal">${e(ab.destacado)}</p>` : ''}
      ${paras(ab.texto, 'reveal')}
      ${list(ab.valores).length ? `<div class="values">
        ${list(ab.valores).map((v, i) => `<div class="val reveal" style="--d:${(i * 0.08).toFixed(2)}s"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${e(v.icono || 'calidad')}"/></svg><h3>${e(v.titulo)}</h3><p>${e(v.texto)}</p></div>`).join('\n        ')}
      </div>` : ''}
    </div>
  </div>
</section>

${vi.archivo ? `<section class="sec reel on-dark" id="video" aria-labelledby="h-reel">
  <div class="wrap reel-in">
    <div class="reel-head reveal">
      <span class="eyebrow">${e(vi.etiqueta || 'En video')}</span>
      <h2 id="h-reel">${e(vi.titulo)}</h2>
      ${vi.intro ? `<p>${e(vi.intro)}</p>` : ''}
    </div>
    <div class="reel-media reveal" style="--d:.1s">
      <div class="reel-frame" id="reel">
        <video id="reel-v" src="${e(vi.archivo)}" width="720" height="1280" preload="none" playsinline loop controls aria-label="${e(vi.descripcion || vi.titulo)}"></video>
        <button class="reel-cover" id="reel-play" type="button" aria-label="Reproducir video${vi.duracion ? `, dura ${e(vi.duracion)}` : ''}">
          ${pic(vi.portada, { alt: '', sizes: '(max-width:900px) 360px, 440px' }).html}
          <span class="reel-bar"><span class="reel-ic">${icon('play')}</span><span>Ver video</span>${vi.duracion ? `<span class="reel-t">${e(vi.duracion)}</span>` : ''}</span>
        </button>
      </div>
      <p class="reel-err" id="reel-err" role="status"></p>
    </div>
    <div class="reel-panel reveal" style="--d:.15s">
      <div class="reel-ctl">
        <button type="button" id="reel-pp">${icon('play')}<span>Reproducir</span></button>
        <button type="button" id="reel-snd">${icon('mudo')}<span>Activar sonido</span></button>
      </div>
      ${momentos.length ? `<ol class="reel-list" aria-label="Partes del video">
      ${momentos.map((m) => `<li><button type="button" data-t="${Number(m.segundo)}">${icon(m.icono, 'manguera')}<span>${e(m.titulo)}</span><time>${mmss(Number(m.segundo))}</time></button></li>`).join('\n      ')}
    </ol>` : ''}
    </div>
  </div>
</section>` : ''}

${fotos.length ? `<section class="sec gallery" id="galeria" aria-labelledby="h-gal">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(ga.etiqueta || 'Nuestro taller')}</span><h2 id="h-gal">${e(ga.titulo)}</h2></div>
      ${ga.intro ? `<p class="reveal" style="--d:.1s">${e(ga.intro)}</p>` : ''}
    </div>
    <div class="gal">
      ${fotos.map((f, i) => `<figure class="reveal" style="--d:${((i % 4) * 0.06).toFixed(2)}s">${pic(f.imagen, { alt: f.alt, sizes: i === 0 ? '(max-width:800px) 100vw, 50vw' : '(max-width:800px) 50vw, 25vw' }).html}${f.alt ? `<figcaption>${e(f.alt)}</figcaption>` : ''}</figure>`).join('\n      ')}
    </div>
  </div>
</section>` : ''}

${clientes.length ? `<section class="clients" id="clientes" aria-labelledby="h-cli">
  <div class="wrap"><h2 id="h-cli" class="reveal">${e(cl.titulo)}</h2></div>
  <div class="marquee reveal">
    <ul class="marquee-track">${clientes.map((x) => logoTile(x)).join('')}${clientes.map((x) => logoTile(x, true)).join('')}</ul>
  </div>
</section>` : ''}

${quotes.length ? `<section class="quotes" id="testimonios" aria-labelledby="h-q">
  <div class="wrap">
    <h2 id="h-q" class="reveal">${e(te.titulo)}</h2>
    <div class="qs">
      ${quotes.map((q, i) => `<blockquote class="reveal" style="--d:${(i * 0.1).toFixed(2)}s">${icon('quote')}<p>${e(q.texto)}</p>${q.autor ? `<footer>— ${e(q.autor)}</footer>` : ''}</blockquote>`).join('\n      ')}
    </div>
  </div>
</section>` : ''}

<section class="sec" id="contacto" aria-labelledby="h-cont">
  <div class="wrap">
    <div class="sec-head">
      <div class="reveal"><span class="eyebrow">${e(cs.etiqueta || 'Contacto')}</span><h2 id="h-cont">${e(cs.titulo)}</h2></div>
      <p class="reveal" style="--d:.1s">${e(cs.intro)}</p>
    </div>
    <div class="contact-grid">
      <div class="reveal">
        <div class="c-list">
          ${wa ? `<a class="c-item wa" href="${waLink()}" target="_blank" rel="noopener"><span class="ic">${icon('wa')}</span><span><strong>${e(fmtTel(c.whatsapp))}</strong><span>WhatsApp</span></span></a>` : ''}
          ${list(c.telefonos).filter((t) => t.numero).map((t) => `<a class="c-item" href="tel:+${mx(t.numero)}"><span class="ic">${icon('phone')}</span><span><strong>${e(fmtTel(t.numero))}</strong><span>${e(t.etiqueta || 'Teléfono')}</span></span></a>`).join('\n          ')}
          ${c.correo ? `<a class="c-item" href="mailto:${e(c.correo)}"><span class="ic">${icon('mail')}</span><span><strong>${e(c.correo)}</strong><span>Correo electrónico</span></span></a>` : ''}
          ${direccion ? `<a class="c-item" href="https://www.google.com/maps/search/?api=1&amp;query=${mapQ}" target="_blank" rel="noopener"><span class="ic">${icon('pin')}</span><span><strong>${e(c.direccion)}</strong><span>${e(c.ciudad)} · Cómo llegar</span></span></a>` : ''}
        </div>
        ${c.horario ? `<div class="horario">${icon('reloj')}<div><strong>Horario de atención</strong><p>${e(c.horario)}</p></div></div>` : ''}
        ${direccion ? `<div class="map"><iframe title="Ubicación en el mapa" src="https://maps.google.com/maps?q=${mapQ}&amp;z=16&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>` : ''}
      </div>
      <form class="form reveal" id="form" style="--d:.1s" data-wa="${wa}" novalidate>
        <h3>${e(cs.formulario_titulo || 'Envíenos un mensaje')}</h3>
        <p>${e(cs.formulario_texto || 'Al enviar se abre WhatsApp con su mensaje listo.')}</p>
        <div class="two">
          <div class="field"><label for="f-name">Nombre</label><input class="inp" id="f-name" name="name" autocomplete="name" required placeholder="Su nombre"></div>
          <div class="field"><label for="f-tel">Teléfono</label><input class="inp" id="f-tel" name="tel" type="tel" autocomplete="tel" inputmode="tel" placeholder="Opcional"></div>
        </div>
        <div class="field"><label for="f-int">Me interesa</label>
          <select class="sel" id="f-int" name="int">
            ${list(cs.opciones_formulario).map((o) => `<option>${e(o)}</option>`).join('\n            ')}
          </select>
        </div>
        <div class="field"><label for="f-msg">Mensaje</label><textarea id="f-msg" name="msg" required placeholder="Ej. Manguera de 1/2&quot; de 2 mallas, 1.20 m, con terminales JIC hembra"></textarea></div>
        <p class="err" id="f-err" role="alert"></p>
        <button class="btn btn-primary" type="submit">${icon('wa')}Enviar por WhatsApp</button>
        <p class="legal">Al enviar acepta nuestro <a href="/aviso-de-privacidad">aviso de privacidad</a>.</p>
      </form>
    </div>
  </div>
</section>
</main>

<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <div>
        <a class="logo on-dark-logo" href="#inicio" aria-label="MOYRO, volver al inicio"><img src="/img/logo-claro.webp" alt="" width="640" height="185"></a>
        ${pie.texto ? `<p class="ftr-txt">${e(pie.texto)}</p>` : ''}
        <div class="social">
          ${socials}
        </div>
      </div>
      <div><h4>${e(pie.titulo_servicios || 'Servicios')}</h4><ul>${[sv.principal?.titulo, sv.destacado?.titulo, ...list(sv.tarjetas).map((t) => t.titulo)].filter(Boolean).slice(0, 6).map((t) => `<li><a href="#servicios">${e(t)}</a></li>`).join('')}</ul></div>
      <div><h4>${e(pie.titulo_herramientas || 'Herramientas')}</h4><ul><li><a href="#presiones">Guía de presiones</a></li><li><a href="#calculadora">Calculadora de presión</a></li><li><a href="#calculadora">Diámetro por caudal</a></li><li><a href="#calculadora">Convertidor psi / bar</a></li></ul></div>
      <div><h4>${e(pie.titulo_visita || 'Visítenos')}</h4><ul>${[c.direccion && `<li>${e(c.direccion)}</li>`, c.ciudad && `<li>${e(c.ciudad)}</li>`, ...list(c.telefonos).slice(0, 1).map((t) => `<li><a href="tel:+${mx(t.numero)}">${e(fmtTel(t.numero))}</a></li>`), wa && `<li><a href="${waLink()}">${e(fmtTel(c.whatsapp))}</a></li>`].filter(Boolean).join('')}</ul></div>
    </div>
    <div class="ftr-bot"><span>© <span id="yr">${new Date().getFullYear()}</span> ${e(pie.derechos || 'Mangueras y Conexiones MOYRO®. Todos los derechos reservados.')}</span><span class="ftr-links"><a href="/aviso-de-privacidad">Aviso de privacidad</a><a href="#inicio">Volver arriba ↑</a></span></div>
  </div>
</footer>

${wa ? `<a class="fab" id="fab" href="${waLink('Hola MOYRO')}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${icon('wa')}</a>` : ''}

<script>
${js}</script>
</body>
</html>
`;
}

// Página del aviso de privacidad (content/aviso.json). El contenido viene del editor de texto del panel.
export function renderAviso(d, a, { css, partials }) {
  const c = d.contacto || {};
  return `<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(a.titulo || 'Aviso de privacidad')} · Mangueras y Conexiones MOYRO</title>
<meta name="description" content="Aviso de privacidad de Mangueras y Conexiones MOYRO, Ciudad Guzmán, Jalisco.">
<link rel="canonical" href="${SITIO}/aviso-de-privacidad">
<meta name="theme-color" content="#06363B">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230E747A'/%3E%3Cpath d='M10 10h10l12 20 12-20h10L37 38v18H27V38z' fill='%23fff'/%3E%3Cpath d='M14 10h8l10 17 10-17h8L36 35v21h-8V35z' fill='%23FF6600'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${css}</style>
</head>
<body class="legal-page">
${partials.icons}
<header class="hdr solid">
  <div class="wrap hdr-in">
    <a class="logo" href="/" aria-label="Mangueras y Conexiones MOYRO, inicio"><picture class="lg-n"><source type="image/webp" srcset="/img/logo.webp"><img src="/img/logo.png" alt="" width="640" height="185"></picture><img class="lg-l" src="/img/logo-claro.webp" alt="" width="640" height="185"></a>
    <a class="btn btn-ghost-dark" href="/"><svg aria-hidden="true" style="transform:rotate(180deg)"><use href="#i-arrow"/></svg>Volver al sitio</a>
  </div>
</header>
<main id="main" class="wrap legal-doc">
  <span class="eyebrow">Mangueras y Conexiones MOYRO</span>
  <h1>${e(a.titulo || 'Aviso de privacidad')}</h1>
  ${a.actualizado ? `<p class="upd">Última actualización: ${e(a.actualizado)}</p>` : ''}
  <div class="legal-body">
${a.contenido || ''}
  </div>
</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr-bot"><span>© ${new Date().getFullYear()} Mangueras y Conexiones MOYRO®. ${e([c.direccion, c.ciudad].filter(Boolean).join(', '))}</span><a href="/">Volver al sitio</a></div>
  </div>
</footer>
</body>
</html>
`;
}
