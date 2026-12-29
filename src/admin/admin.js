// Panel de administración. Los campos salen de secciones.js y la vista previa usa la misma plantilla del sitio (page.js).
import { SECCIONES } from './secciones.js';
import { render } from './page.js';

const $ = (s, r = document) => r.querySelector(s);
const copia = (x) => JSON.parse(JSON.stringify(x));
// vacío, falso y «no está» significan lo mismo para la página
const plano = (x) => JSON.stringify(x, (k, v) => (v === '' || v === false ? undefined : v));
const igual = (a, b) => plano(a) === plano(b);
const leer = (o, ruta) => ruta.split('.').reduce((x, k) => x?.[k], o);
function poner(o, ruta, v) {
  const k = ruta.split('.'), fin = k.pop();
  k.reduce((x, y) => (x[y] ??= {}), o)[fin] = v;
}
// Crea elementos sin innerHTML: el contenido siempre entra como texto
function h(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (k in n && typeof v !== 'string') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.flat().filter((x) => x != null && x !== false));
  return n;
}
function svg(contenido, caja = '0 0 24 24') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', caja); s.setAttribute('aria-hidden', 'true');
  const uso = contenido.startsWith('#');
  const p = document.createElementNS(s.namespaceURI, uso ? 'use' : 'path');
  p.setAttribute(uso ? 'href' : 'd', contenido); s.append(p);
  return s;
}
const TRAZO = { arriba: 'M6 15l6-6 6 6', abajo: 'M6 9l6 6 6-6', quitar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' };

/* ===== servicio ===== */
async function api(accion, { params = {}, cuerpo, crudo } = {}) {
  const q = new URLSearchParams({ a: accion, ...params });
  let r;
  try {
    r = await fetch(`/api/admin?${q}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': crudo ? cuerpo.type : 'application/json' }, body: crudo ? cuerpo : JSON.stringify(cuerpo) });
  } catch { throw new Error('No hay conexión a internet. Sus cambios siguen aquí; intente de nuevo.'); }
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  if (r.status === 401 && accion !== 'entrar') mostrarEntrada(datos ? d.error : '');
  throw Object.assign(new Error(d.error || 'Algo salió mal. Intente de nuevo.'), { status: r.status });
}

/* ===== estado ===== */
let recursos, datos, original, base;
let nuevas = {};            // fotos subidas y aún sin publicar: ruta → sha
let actual = null;          // sección abierta
let pasado = [];            // para deshacer
let ultimo = '';            // contenido en el último punto de deshacer
const abiertos = new Set();
const BORRADOR = 'moyro-panel-borrador';

const clavesDe = (s) => s.claves || [s.id];
const cambio = (s) => clavesDe(s).some((k) => !igual(datos[k], original[k]));
const cambiadas = () => SECCIONES.filter(cambio);

let tGuardar, tPunto;
function alCambiar({ punto = false } = {}) {
  // un punto de deshacer por cada acción, o por cada pausa al escribir
  clearTimeout(tPunto);
  if (punto) marcarPunto(); else tPunto = setTimeout(marcarPunto, 700);
  pintarEstado(); pintarVista();
  clearTimeout(tGuardar); tGuardar = setTimeout(guardarBorrador, 400);
}
function marcarPunto() {
  const t = JSON.stringify(datos);
  if (t === ultimo) return;
  pasado.push(ultimo); if (pasado.length > 60) pasado.shift();
  ultimo = t; $('#deshacer').disabled = false;
}
function guardarBorrador() {
  try {
    if (cambiadas().length) localStorage.setItem(BORRADOR, JSON.stringify({ base, nuevas, secciones: Object.fromEntries(cambiadas().flatMap(clavesDe).map((k) => [k, datos[k]])) }));
    else localStorage.removeItem(BORRADOR);
  } catch { /* sin espacio: solo se pierde el borrador automático */ }
}
function deshacer() {
  clearTimeout(tPunto); marcarPunto();
  if (!pasado.length) return;
  ultimo = pasado.pop(); datos = JSON.parse(ultimo);
  $('#deshacer').disabled = !pasado.length;
  pintarEditor(); pintarEstado(); pintarVista(); guardarBorrador();
}
let publicando = false;
function pintarEstado() {
  const n = cambiadas().length, e = $('#estado');
  $('#publicar').disabled = !n || publicando;
  if (publicando) return;
  e.className = `estado${n ? ' pend' : ''}`;
  e.textContent = n ? `${n === 1 ? 'Cambios sin publicar en 1 sección' : `Cambios sin publicar en ${n} secciones`}` : 'Todo está publicado';
}

/* ===== fotos ===== */
const locales = {};  // vista inmediata de lo recién subido
function urlFoto(ruta) {
  if (!ruta) return '';
  return locales[ruta] || recursos.imagenes[ruta]?.url || `/api/admin?${new URLSearchParams(nuevas[ruta] ? { a: 'imagen', sha: nuevas[ruta] } : { a: 'imagen', ruta })}`;
}
async function reducir(file, max) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('No se pudo abrir esa foto. Use una foto JPG, PNG o WebP.'); }
  const hacer = (lado, tipo, q) => new Promise((ok) => {
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = h('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(ok, tipo, q);
  });
  const limite = 3.8 * 1024 * 1024;
  // PNG y WebP pueden tener fondo transparente: se conservan
  if (file.type !== 'image/jpeg') {
    const b = await hacer(max, 'image/png');
    if (b && b.size < limite) return b;
    const w = await hacer(max, 'image/webp', 0.9);
    if (w && w.type === 'image/webp' && w.size < limite) return w;
  }
  for (const [l, q] of [[max, 0.88], [2000, 0.8], [1600, 0.75]]) { const b = await hacer(Math.min(l, max), 'image/jpeg', q); if (b && b.size < limite) return b; }
  throw new Error('La foto pesa demasiado. Pruebe con otra.');
}

/* ===== campos ===== */
let serie = 0;
const ayudaDe = (f) => f.ayuda && h('p', { class: 'ayuda' }, f.ayuda);
const TIPOS = {
  texto(f, ruta) { return entrada(f, ruta, h('input', { type: f.formato || 'text', inputmode: f.formato, autocomplete: 'off' })); },
  parrafo(f, ruta) { return entrada(f, ruta, h('textarea', { rows: String(f.alto || 4) })); },
  numero(f, ruta) {
    const id = `c${++serie}`;
    return h('div', { class: 'campo', 'data-ruta': ruta }, h('label', { for: id }, f.label), h('input', { id, type: 'number', min: '0', step: '0.1', value: String(leer(datos, ruta) ?? 0), oninput: (e) => { poner(datos, ruta, Math.max(0, Number(e.target.value) || 0)); alCambiar(); } }), ayudaDe(f));
  },
  opcion(f, ruta) {
    const id = `c${++serie}`, v = leer(datos, ruta) ?? '';
    return h('div', { class: 'campo', 'data-ruta': ruta }, h('label', { for: id }, f.label),
      h('select', { id, onchange: (e) => { poner(datos, ruta, e.target.value); alCambiar({ punto: true }); } }, f.opciones.map(([k, t]) => h('option', { value: k, selected: k === v }, t))), ayudaDe(f));
  },
  si(f, ruta) { return interruptor(f.label, !!leer(datos, ruta), (v) => poner(datos, ruta, v), ruta); },
  visible(f, ruta) { return interruptor('Mostrar esta sección en la página', !leer(datos, ruta), (v) => poner(datos, ruta, !v), ruta); },
  icono(f, ruta) {
    const cont = h('div', { class: 'dibujos', role: 'group', 'aria-label': f.label });
    const pintar = () => cont.replaceChildren(...f.opciones.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(leer(datos, ruta) === k), onclick: () => { poner(datos, ruta, k); alCambiar({ punto: true }); pintar(); cont.querySelector('[aria-pressed=true]').focus(); } }, svg(`#i-${k}`, $(`#i-${k}`)?.getAttribute('viewBox') || undefined), t)));
    pintar();
    return h('div', { class: 'campo', 'data-ruta': ruta }, h('div', { class: 'lab' }, f.label), cont);
  },
  grupo(f, prefijo) { return h('div', { class: 'grupo' }, h('h2', {}, f.label), f.campos.map((c) => campo(c, prefijo))); },
  google() {
    const c = h('div', { class: 'google', id: 'google' });
    pintarGoogle(c);
    return c;
  },
  foto: campoFoto,
  frases: campoFrases,
  lista: campoLista
};
const campo = (f, prefijo = '') => TIPOS[f.tipo](f, f.ruta === undefined ? prefijo : prefijo ? `${prefijo}.${f.ruta}` : f.ruta);
function pintarGoogle(c = $('#google')) {
  c?.replaceChildren(h('small', {}, 'manguerasmoyro.com'), h('b', {}, datos.seo.titulo || ''), h('p', {}, datos.seo.descripcion || ''));
}

function revisar(f, v) {
  v = v.trim();
  if (f.obligatorio && !v) return 'Este dato no puede quedar vacío.';
  if (!v) return '';
  if (f.formato === 'tel' && v.replace(/\D/g, '').length !== 10) return 'Deben ser 10 dígitos.';
  if (f.formato === 'url' && !/^https:\/\/[^\s"'<>]+$/.test(v)) return 'Copie la dirección completa, empezando con https://';
  if (f.formato === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'Revise el correo: falta algo.';
  return '';
}
function entrada(f, ruta, el) {
  const id = `c${++serie}`, cuenta = f.max && h('span', { class: 'cuenta' }), error = h('p', { class: 'error', id: `${id}e` });
  el.id = id; el.value = leer(datos, ruta) ?? ''; el.setAttribute('aria-describedby', `${id}e`);
  if (f.ejemplo) el.placeholder = f.ejemplo;
  const pintar = (mostrarError) => {
    if (cuenta) { const de = f.max - el.value.length; cuenta.textContent = de >= 0 ? (de <= f.max * 0.25 ? `Quedan ${de}` : '') : `${-de} letras de más`; cuenta.classList.toggle('mucho', de < 0); }
    const m = revisar(f, el.value);
    if (mostrarError || !m) error.textContent = m;
    el.setAttribute('aria-invalid', String(Boolean(m)));
  };
  el.addEventListener('input', () => { poner(datos, ruta, el.value); pintar(false); alCambiar(); pintarGoogle(); titulosDeLista(el); });
  el.addEventListener('blur', () => pintar(true));
  pintar(true);
  return h('div', { class: 'campo', 'data-ruta': ruta }, h('label', { for: id }, f.label, cuenta), el, ayudaDe(f), error);
}
function interruptor(label, valor, guardar, ruta) {
  return h('label', { class: 'int campo', 'data-ruta': ruta }, h('input', { type: 'checkbox', role: 'switch', checked: valor, onchange: (e) => { guardar(e.target.checked); alCambiar({ punto: true }); } }), h('i'), label);
}

function campoFoto(f, ruta) {
  const forma = f.forma || '';
  const rutaAlt = f.alt && (ruta.endsWith(f.ruta) ? ruta.slice(0, -f.ruta.length) : '') + f.alt;
  const id = `c${++serie}`, error = h('p', { class: 'error', role: 'alert' }), mini = h('div'), boton = h('label', { class: 'b', for: id });
  const pintar = () => {
    const v = leer(datos, ruta);
    mini.replaceChildren(v ? h('img', { class: 'mini', src: urlFoto(v), alt: 'Foto actual' }) : h('div', { class: 'mini' }, 'Sin foto'));
    boton.textContent = v ? 'Cambiar foto' : 'Elegir foto';
  };
  const recibir = async (file) => {
    if (!file) return;
    error.textContent = ''; boton.textContent = 'Subiendo…'; caja.setAttribute('aria-busy', 'true');
    try {
      const b = await reducir(file, forma === 'logo' ? 900 : 2400);
      const r = await api('imagen', { params: { nombre: file.name }, cuerpo: b, crudo: true });
      nuevas[r.ruta] = r.sha; locales[r.ruta] = URL.createObjectURL(b);
      poner(datos, ruta, r.ruta); alCambiar({ punto: true });
      if (caja.isConnected) { const it = caja.closest('.item'); const im = it && $('.abrir img', it); if (im) im.src = urlFoto(r.ruta); }
    } catch (e) { error.textContent = e.message; }
    caja.removeAttribute('aria-busy'); pintar();
  };
  const caja = h('div', {
    class: `foto ${forma}`,
    ondragover: (e) => { e.preventDefault(); caja.classList.add('encima'); }, ondragleave: () => caja.classList.remove('encima'),
    ondrop: (e) => { e.preventDefault(); caja.classList.remove('encima'); recibir(e.dataTransfer.files[0]); }
  }, mini, h('div', {}, h('input', { id, type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: (e) => { recibir(e.target.files[0]); e.target.value = ''; } }), boton, h('p', {}, f.ayuda || (forma === 'logo' ? 'De preferencia con fondo blanco o transparente.' : 'Puede subirla tal como sale del celular.'))));
  pintar();
  return h('div', {}, h('div', { class: 'campo', 'data-ruta': ruta }, h('div', { class: 'lab' }, f.label), caja, error),
    rutaAlt && TIPOS.texto({ label: 'Qué se ve en la foto', max: 120, ayuda: 'Una frase corta. La usan Google y las personas que no pueden ver.' }, rutaAlt));
}

const boton = (tipo, label, fn, desactivado) => h('button', { type: 'button', class: `ico ${tipo}`, 'aria-label': label, title: label, disabled: desactivado, onclick: fn }, svg(TRAZO[tipo]));
function mover(ruta, i, j) { const l = leer(datos, ruta); [l[i], l[j]] = [l[j], l[i]]; }
function quitar(ruta, i, uno) {
  leer(datos, ruta).splice(i, 1); alCambiar({ punto: true });
  aviso(`Se quitó: ${uno}`, 'Deshacer', deshacer);
}

function campoFrases(f, ruta) {
  const cont = h('div', { class: 'items' });
  const pintar = (foco) => {
    const l = leer(datos, ruta) || [];
    cont.replaceChildren(...l.map((v, i) => h('div', { class: 'frase', 'data-ruta': `${ruta}.${i}` },
      h('input', { value: v, 'aria-label': `${f.label}, ${i + 1}`, oninput: (e) => { poner(datos, `${ruta}.${i}`, e.target.value); alCambiar(); } }),
      boton('arriba', 'Subir', () => { mover(ruta, i, i - 1); alCambiar({ punto: true }); pintar(i - 1); }, i === 0),
      boton('abajo', 'Bajar', () => { mover(ruta, i, i + 1); alCambiar({ punto: true }); pintar(i + 1); }, i === l.length - 1),
      boton('quitar', `Quitar ${f.uno}`, () => { quitar(ruta, i, v || f.uno); pintar(); }))));
    agregar.disabled = l.length >= (f.max || 30);
    if (foco != null) $('input', cont.children[foco]).focus();
  };
  const agregar = h('button', { type: 'button', class: 'b agregar', onclick: () => { if (!leer(datos, ruta)) poner(datos, ruta, []); const l = leer(datos, ruta); l.push(''); alCambiar({ punto: true }); pintar(l.length - 1); } }, `Agregar ${f.uno}`);
  pintar();
  return h('div', { class: 'campo', 'data-ruta': ruta }, h('div', { class: 'lab' }, f.label), ayudaDe(f), cont, agregar);
}

function campoLista(f, ruta) {
  const cont = h('ul', { class: 'items' });
  const pintar = (foco) => {
    const l = leer(datos, ruta) || [];
    cont.replaceChildren(...l.map((x, i) => {
      const r = `${ruta}.${i}`, ab = abiertos.has(r);
      const li = h('li', { class: `item${ab ? ' abierto' : ''}`, 'data-item': r },
        h('div', { class: 'cab' },
          h('button', { type: 'button', class: 'abrir', 'aria-expanded': String(ab), onclick: () => { if (ab) abiertos.delete(r); else abiertos.add(r); pintar(i); } },
            f.miniatura && h('img', { src: urlFoto(x[f.miniatura]) || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '', loading: 'lazy' }), h('span', {}, f.resumen(x) || `(${f.uno} sin texto)`)),
          boton('arriba', 'Subir', () => { mover(ruta, i, i - 1); cerrar(ruta); alCambiar({ punto: true }); pintar(i - 1); }, i === 0),
          boton('abajo', 'Bajar', () => { mover(ruta, i, i + 1); cerrar(ruta); alCambiar({ punto: true }); pintar(i + 1); }, i === l.length - 1),
          boton('quitar', `Quitar ${f.uno}`, () => { cerrar(ruta); quitar(ruta, i, f.resumen(x) || f.uno); pintar(); })),
        ab && h('div', { class: 'dentro' }, f.campos.map((c) => campo(c, r))));
      li.resumir = () => { $('.abrir span', li).textContent = f.resumen(leer(datos, r)) || `(${f.uno} sin texto)`; };
      return li;
    }));
    agregar.disabled = l.length >= (f.max || 60);
    if (foco != null) $('.abrir', cont.children[foco])?.focus({ preventScroll: true });
  };
  const agregar = h('button', { type: 'button', class: 'b agregar', onclick: () => {
    if (!leer(datos, ruta)) poner(datos, ruta, []);
    const l = leer(datos, ruta); l.push(copia(f.nuevo)); cerrar(ruta); abiertos.add(`${ruta}.${l.length - 1}`);
    alCambiar({ punto: true }); pintar(l.length - 1); cont.lastElementChild.scrollIntoView({ block: 'center' });
  } }, `Agregar ${f.uno}`);
  pintar();
  return h('div', { class: 'campo grupo', 'data-ruta': ruta }, h('h2', { class: 'lista-t' }, f.label), ayudaDe(f), cont, agregar);
}
const cerrar = (ruta) => abiertos.forEach((a) => { if (a.startsWith(`${ruta}.`)) abiertos.delete(a); });
const titulosDeLista = (el) => el.closest('.item')?.resumir();

/* ===== editor ===== */
function pintarEditor() {
  const ed = $('#editor');
  if (!actual) {
    const grupos = Object.groupBy ? Object.groupBy(SECCIONES, (s) => s.grupo) : SECCIONES.reduce((g, s) => ((g[s.grupo] ??= []).push(s), g), {});
    ed.replaceChildren(h('h1', {}, '¿Qué quiere cambiar?'), h('p', { class: 'guia' }, 'Elija una parte de la página. Nada se ve en el sitio hasta que presione «Publicar».'),
      ...Object.entries(grupos).flatMap(([g, l]) => [h('h2', { class: 'gr' }, g), h('ul', { class: 'secs' }, l.map((s) => h('li', {}, h('button', { type: 'button', onclick: () => abrir(s.id) }, s.nombre, cambio(s) ? h('small', {}, 'Con cambios') : datos[s.id]?.oculto && h('small', { class: 'oc' }, 'Oculta')))))]));
    return;
  }
  const s = SECCIONES.find((x) => x.id === actual);
  ed.replaceChildren(h('button', { type: 'button', class: 'volver', onclick: () => { const id = actual; actual = null; pintarEditor(); ed.scrollTop = 0; [...ed.querySelectorAll('.secs button')][SECCIONES.findIndex((x) => x.id === id)]?.focus(); } }, '← Todas las secciones'),
    h('h1', { tabindex: '-1' }, s.nombre), s.ayuda && h('p', { class: 'guia' }, s.ayuda), ...s.campos.map((c) => campo(c)));
}
function abrir(id, { mover: m = true } = {}) {
  if (actual !== id) { actual = id; abiertos.clear(); pintarEditor(); $('#editor').scrollTop = 0; $('#editor h1').focus({ preventScroll: true }); }
  document.body.classList.remove('con-vista'); $('#cambiar').textContent = 'Ver cómo queda';
  if (m) irA(id);
}
// Desde la vista previa: busca el campo que tiene ese mismo texto o esa foto y lo abre
function enfocar(id, textos, src) {
  abrir(id, { mover: false });
  const s = SECCIONES.find((x) => x.id === id);
  let ruta = null;
  (function buscar(v, r) {
    if (ruta) return;
    if (typeof v === 'string') { if (v && (textos.includes(v.trim()) || (/^[\d\s()+-]{10,}$/.test(v) && textos.some((x) => x.replace(/\D/g, '').slice(-10) === v.replace(/\D/g, '').slice(-10))) || (src && /^\/img\//.test(v) && urlFoto(v) === src))) ruta = r; }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) buscar(x, r ? `${r}.${k}` : k);
  })(Object.fromEntries(clavesDe(s).map((k) => [k, datos[k]])), '');
  if (!ruta) return;
  const it = ruta.match(/^(.*?\.\d+)\.[a-z_0-9]+$/)?.[1];
  if (it && !abiertos.has(it)) { abiertos.add(it); pintarEditor(); }
  const c = $(`[data-ruta="${ruta}"]`);
  if (!c) return;
  c.scrollIntoView({ block: 'center' }); c.classList.add('llamar'); setTimeout(() => c.classList.remove('llamar'), 1600);
  c.querySelector('input,textarea')?.focus({ preventScroll: true });
}

/* ===== vista previa ===== */
const marco = $('#marco');
let ancho = 1280, previo = null, tVista, lista = false;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function pic(src, { alt = '', id } = {}) {
  if (!src) return { html: '', preload: '' };
  const m = recursos.imagenes[src];
  return { preload: '', html: `<picture><img${id ? ` id="${id}"` : ''} src="${esc(urlFoto(src))}" alt="${esc(alt)}"${m ? ` width="${m.w}" height="${m.h}"` : ''}></picture>` };
}
pic.url = (src) => urlFoto(src);
const ESTILO = `<style>html{scroll-behavior:auto!important}.js .reveal,.js .rise{opacity:1!important;transform:none!important;transition:none!important}.hero-media img{animation:none!important;transform:none!important}.fab{transition:none!important}
[data-ed]{cursor:pointer}[data-ed].sobre{outline:4px solid #FF6600!important;outline-offset:-4px}a,button,input,select,textarea{cursor:pointer!important}
#ed-t{position:fixed;z-index:99;left:16px;padding:8px 14px;border-radius:8px;background:#FF6600;color:#04252A;font:700 18px/1.2 Barlow,sans-serif;pointer-events:none;display:none}</style>
<script>HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('','AbortError'))};window.open=function(){}</script>`;
const armar = () => render(datos, { pic, css: recursos.css, js: recursos.js, partials: recursos.partials });
const bloques = (doc) => SECCIONES.filter((s) => s.bloque).map((s) => [s, $(s.bloque, doc)]).filter(([, n]) => n);

function cargarVista() {
  const y = marco.contentWindow?.scrollY || 0;
  const html = armar();
  previo = new DOMParser().parseFromString(html, 'text/html');
  lista = false;
  marco.onload = () => { lista = true; prepararVista(); marco.contentWindow.scrollTo(0, y); medir(); };
  marco.srcdoc = html.replace('</head>', () => `${ESTILO}</head>`);
}
function prepararVista() {
  const doc = marco.contentDocument;
  bloques(doc).forEach(([s, n]) => { n.dataset.ed = s.id; });
  const et = doc.createElement('div'); et.id = 'ed-t'; doc.body.append(et);
  const cual = (t) => t.closest?.('[data-ed]') || (t.closest?.('#fab') && $('#contacto', doc));
  doc.addEventListener('mouseover', (e) => {
    const n = cual(e.target);
    doc.querySelectorAll('.sobre').forEach((x) => x !== n && x.classList.remove('sobre'));
    et.style.display = n ? 'block' : 'none';
    if (!n) return;
    n.classList.add('sobre'); et.textContent = `Editar: ${SECCIONES.find((s) => s.id === n.dataset.ed).nombre}`;
    et.style.top = `${Math.max(n.id === 'hdr' ? 90 : 96, n.getBoundingClientRect().top + 14)}px`;
  });
  doc.addEventListener('mouseleave', () => { et.style.display = 'none'; doc.querySelectorAll('.sobre').forEach((x) => x.classList.remove('sobre')); });
  // en la vista previa un clic edita; no navega ni envía nada
  doc.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
  doc.addEventListener('click', (e) => {
    if (e.target.closest('.tab,.ctab,.pill,.burger')) return;
    e.preventDefault(); e.stopPropagation();
    const n = cual(e.target);
    if (!n) return;
    const enTexto = e.target.closest('h1,h2,h3,h4,p,a,li,span,strong,button,blockquote');
    const img = e.target.closest('img') || (enTexto ? null : e.target.closest('figure,.card-ph,.ph,.photo,.hero-media')?.querySelector('img'));
    const textos = [e.target.textContent, ...[...e.target.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent)].map((x) => x.trim().replace(/^— /, '')).filter(Boolean);
    enfocar(n.dataset.ed, img ? [] : textos, img?.getAttribute('src'));
  }, true);
}
function pintarVista() {
  clearTimeout(tVista);
  tVista = setTimeout(() => {
    if (!lista) return cargarVista();
    const doc = marco.contentDocument, sig = new DOMParser().parseFromString(armar(), 'text/html');
    const a = bloques(previo), b = bloques(sig);
    // si apareció o desapareció una sección se vuelve a armar todo; si no, solo se cambia lo que es distinto
    if (a.map(([s]) => s.id).join() !== b.map(([s]) => s.id).join()) return cargarVista();
    b.forEach(([s, n], i) => {
      if (n.outerHTML === a[i][1].outerHTML) return;
      const vivo = $(s.bloque, doc);
      if (s.id === 'presiones' || s.id === 'calculadora') $('.sec-head', vivo).innerHTML = $('.sec-head', n).innerHTML;
      else if (s.id === 'encabezado') vivo.innerHTML = n.innerHTML;
      else { const nuevo = doc.importNode(n, true); nuevo.dataset.ed = s.id; vivo.replaceWith(nuevo); if (s.id === 'proceso') $('#steps', nuevo)?.classList.add('in'); }
    });
    previo = sig;
  }, 180);
}
function irA(id) {
  const s = SECCIONES.find((x) => x.id === id), n = lista && s.bloque && $(s.bloque, marco.contentDocument);
  if (!n) return;
  const w = marco.contentWindow;
  w.scrollTo({ top: ['encabezado', 'inicio'].includes(id) ? 0 : n.getBoundingClientRect().top + w.scrollY - 78, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function medir() {
  const c = $('#lienzo'), k = Math.min(1, c.clientWidth / ancho);
  if (!c.clientWidth) return;
  Object.assign(marco.style, { width: `${ancho}px`, height: `${c.clientHeight / k}px`, transform: `scale(${k})`, marginLeft: `${-ancho * k / 2}px` });
}
new ResizeObserver(medir).observe($('#lienzo'));

/* ===== avisos y ventanas ===== */
let tAviso;
function aviso(texto, accion, fn) {
  const t = $('#toast'); clearTimeout(tAviso);
  t.replaceChildren(texto, ...(accion ? [h('button', { type: 'button', onclick: () => { t.classList.remove('ver'); fn(); } }, accion)] : []));
  t.classList.add('ver'); tAviso = setTimeout(() => t.classList.remove('ver'), accion ? 7000 : 4500);
}
let responder = () => {};
function ventana(titulo, cuerpo, botones) {
  const d = $('#dialogo');
  return new Promise((ok) => {
    responder = (v) => { d.close(); ok(v); };
    d.replaceChildren(h('h2', { id: 'd-titulo' }, titulo), ...[cuerpo].flat(), h('div', { class: 'acc' }, botones.map(([t, v, principal]) => h('button', { type: 'button', class: `b${principal ? ' b-p' : ''}`, onclick: () => responder(v) }, t))));
    d.oncancel = () => ok('');
    d.showModal();
  });
}

/* ===== publicar ===== */
function pendientesDeCorregir() {
  const malos = [];
  const ver = (f, ruta, s) => {
    if (f.tipo === 'grupo') return f.campos.forEach((c) => ver(c, c.ruta ?? '', s));
    if (f.tipo === 'lista') return (leer(datos, ruta) || []).forEach((_, i) => f.campos.forEach((c) => ver(c, `${ruta}.${i}.${c.ruta}`, s)));
    if (f.tipo === 'texto') { const m = revisar(f, String(leer(datos, ruta) ?? '')); if (m) malos.push([s, ruta, `${s.nombre}, ${f.label}: ${m}`]); }
  };
  SECCIONES.forEach((s) => s.campos.forEach((f) => ver(f, f.ruta ?? '', s)));
  return malos;
}
async function publicar() {
  clearTimeout(tPunto); marcarPunto();
  const malos = pendientesDeCorregir();
  if (malos.length) {
    if (await ventana('Falta corregir algo', h('ul', {}, malos.map(([, , m]) => h('li', {}, m))), [['Corregir', 'si', true]]) === 'si') {
      const [s, ruta] = malos[0]; abrir(s.id);
      const it = ruta.match(/^(.*?\.\d+)\./)?.[1]; if (it) { abiertos.add(it); pintarEditor(); }
      $(`[data-ruta="${ruta}"] input`)?.focus();
    }
    return;
  }
  const secs = cambiadas().map((s) => s.nombre);
  if (await ventana('¿Publicar estos cambios?', [h('p', {}, 'Sus clientes los verán en 1 o 2 minutos. Cambió:'), h('ul', {}, secs.map((s) => h('li', {}, s)))], [['Seguir editando', ''], ['Publicar', 'si', true]]) !== 'si') return;

  publicando = true; $('#publicar').disabled = true;
  const e = $('#estado'); e.className = 'estado pend'; e.textContent = 'Guardando…';
  const enviado = copia(datos);
  try {
    // solo se guardan las fotos que se quedaron en la página
    const usadas = JSON.stringify(enviado);
    const imagenes = Object.fromEntries(Object.entries(nuevas).filter(([r]) => usadas.includes(JSON.stringify(r))).map(([r, sha]) => [r.slice(1), sha]));
    const r = await api('publicar', { cuerpo: { datos: enviado, base, imagenes, resumen: secs.join(', ') } });
    base = r.base; original = enviado; guardarBorrador();
    if (!actual) pintarEditor();
    e.textContent = 'Guardado. El sitio se está actualizando…';
    const listo = r.commit === 'local' || await esperar(r.commit);
    publicando = false; pintarEstado();
    if (listo) { if (!cambiadas().length) { e.className = 'estado bien'; e.textContent = 'Sus cambios ya están en el sitio'; } aviso('Sus cambios ya están en el sitio', 'Ver el sitio', () => window.open('/', '_blank', 'noopener')); }
    else await ventana('Está tardando más de lo normal', h('p', {}, 'Sus cambios quedaron guardados, pero el sitio todavía no se actualiza. Revíselo en unos minutos; si sigue igual, avise a soporte.'), [['Entendido', 'si', true]]);
  } catch (err) {
    publicando = false; pintarEstado();
    if (err.status === 409) {
      guardarBorrador();
      if (await ventana('Alguien más publicó cambios', h('p', {}, 'Mientras usted editaba, se publicó otra versión. Podemos cargarla y poner sus cambios encima para que los revise antes de publicar.'), [['Ahora no', ''], ['Cargar y conservar mis cambios', 'si', true]]) === 'si') { datos = null; actual = null; await arrancar(); }
    } else if (err.status !== 401) await ventana('No se pudo publicar', [h('p', {}, err.message), h('p', { class: 'ayuda' }, 'Sus cambios siguen aquí.')], [['Entendido', 'si', true]]);
  }
}
async function esperar(commit) {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    try { if ((await (await fetch('/version.json', { cache: 'no-store' })).json()).commit === commit) return true; } catch { /* se vuelve a intentar */ }
  }
  return false;
}
async function verVersiones() {
  let l;
  try { l = await api('versiones'); } catch (e) { return aviso(e.message); }
  const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });
  const v = await ventana('Versiones anteriores', l.length > 1
    ? [h('p', {}, 'Elija una para verla aquí. No cambia el sitio hasta que la publique.'), h('ol', {}, l.map((x, i) => h('li', {}, h('div', {}, fecha.format(new Date(x.fecha)), h('small', {}, x.nota.replace(/^Panel: /, 'Cambió: '))), i === 0 ? 'Es la actual' : h('button', { type: 'button', class: 'b', onclick: () => responder(x.id) }, 'Ver esta'))))]
    : h('p', {}, 'Todavía no hay versiones anteriores.'), [['Cerrar', '']]);
  if (!v) return;
  try {
    const d = (await api('version', { params: { id: v } })).datos;
    clearTimeout(tPunto); marcarPunto();
    // las versiones viejas pueden no tener secciones nuevas; el video se queda con el archivo actual
    datos = { ...copia(original), ...d };
    if (datos.video) datos.video.archivo = original.video?.archivo;
    actual = null; pintarEditor(); alCambiar({ punto: true });
    aviso('Así se veía esa versión. Para usarla, presione «Publicar».', 'Deshacer', deshacer);
  } catch (e) { aviso(e.message); }
}

/* ===== entrar y arrancar ===== */
function mostrarEntrada(mensaje = '') {
  $('#panel').hidden = true; $('#entrada').hidden = false; $('#e-entrar').textContent = mensaje; responder('');
  ($('#usuario').value ? $('#clave') : $('#usuario')).focus();
}
async function arrancar() {
  let r;
  try { r = await api('contenido'); } catch (e) { if (e.status !== 401) mostrarEntrada(e.message); return; }
  if (!recursos) { recursos = await (await fetch('/admin/recursos.json')).json(); $('#iconos').innerHTML = recursos.partials.icons; }
  // al volver a entrar en la misma visita se conserva lo que se estaba editando
  const enCurso = datos && base === r.base;
  original = r.datos; base = r.base;
  if (!enCurso) {
    datos = copia(original); nuevas = {}; pasado = [];
    let b = null; try { b = JSON.parse(localStorage.getItem(BORRADOR)); } catch { /* borrador dañado */ }
    if (b?.secciones) {
      // el borrador se pone encima de lo publicado, aunque alguien más haya publicado mientras tanto
      Object.assign(datos, b.secciones); nuevas = b.nuevas || {};
      if (cambiadas().length) aviso(b.base === base ? 'Recuperamos los cambios que no había publicado' : 'Se cargó la versión más reciente y sus cambios se conservaron');
    }
    ultimo = JSON.stringify(datos);
  }
  $('#entrada').hidden = true; $('#panel').hidden = false;
  $('#deshacer').disabled = !pasado.length;
  pintarEditor(); pintarEstado(); cargarVista(); medir();
}
$('#f-entrar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const b = $('button[type=submit]', e.target), err = $('#e-entrar');
  err.textContent = '';
  if (!$('#usuario').value || !$('#clave').value) { err.textContent = 'Escriba su usuario y su contraseña.'; return; }
  b.disabled = true; b.textContent = 'Entrando…';
  try { await api('entrar', { cuerpo: { usuario: $('#usuario').value, clave: $('#clave').value } }); $('#clave').value = ''; await arrancar(); } catch (x) { err.textContent = x.message; }
  b.disabled = false; b.textContent = 'Entrar';
});
$('#ver-clave').addEventListener('click', (e) => { const i = $('#clave'), ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; e.target.textContent = ver ? 'Ocultar' : 'Ver'; e.target.setAttribute('aria-pressed', String(ver)); });
$('#deshacer').addEventListener('click', deshacer);
$('#publicar').addEventListener('click', publicar);
$('#mas').addEventListener('click', (e) => { if (e.target.closest('div>button,div>a')) $('#mas').open = false; });
document.addEventListener('click', (e) => { if (!e.target.closest('#mas')) $('#mas').open = false; });
$('#versiones').addEventListener('click', verVersiones);
$('#descartar').addEventListener('click', async () => {
  if (!cambiadas().length) return aviso('No hay cambios sin publicar');
  if (await ventana('¿Descartar los cambios?', h('p', {}, 'La página volverá a quedar como está publicada.'), [['Seguir editando', ''], ['Descartar', 'si', true]]) !== 'si') return;
  clearTimeout(tPunto); marcarPunto(); datos = copia(original); actual = null; pintarEditor(); alCambiar({ punto: true }); aviso('Se descartaron los cambios', 'Deshacer', deshacer);
});
$('#salir').addEventListener('click', async () => {
  if (cambiadas().length && await ventana('Tiene cambios sin publicar', h('p', {}, 'Se quedan guardados en este equipo para cuando vuelva a entrar.'), [['Seguir editando', ''], ['Cerrar sesión', 'si', true]]) !== 'si') return;
  guardarBorrador(); try { await api('salir', { cuerpo: {} }); } catch { /* se cierra de todos modos */ }
  location.reload();
});
$('.tam').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; ancho = +b.dataset.ancho; document.querySelectorAll('.tam button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); medir(); });
$('#cambiar').addEventListener('click', (e) => { const v = document.body.classList.toggle('con-vista'); e.target.textContent = v ? 'Volver a editar' : 'Ver cómo queda'; medir(); if (v && actual) irA(actual); });
addEventListener('beforeunload', guardarBorrador);
if (matchMedia('(max-width:900px)').matches) $('.tam [data-ancho="390"]').click();
arrancar();
