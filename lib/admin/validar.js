// Revisa lo que manda el panel antes de guardarlo, para que un error no rompa el sitio.
import { ErrorPanel } from './almacen.js';

const SECCIONES = new Set(['seo', 'contacto', 'encabezado', 'inicio', 'cinta', 'servicios', 'presiones', 'calculadora', 'sectores', 'proceso', 'nosotros', 'video', 'galeria', 'testimonios', 'clientes', 'marcas', 'pie', 'contacto_seccion']);
export const RUTA_IMG = /^\/img\/(?!.*\.\.)[\p{L}\p{N} _\-./()%]+\.(jpe?g|png|webp|avif|gif)$/iu;
const RUTA_NUEVA = /^img\/subidas\/[a-z0-9-]{1,80}\.(jpg|png|webp)$/;
const mal = (m) => { throw new ErrorPanel(400, m); };

function recorrer(v, donde, nivel = 0) {
  if (nivel > 7) mal('El contenido tiene un formato inesperado.');
  if (v === null || typeof v === 'boolean') return;
  if (typeof v === 'number') return Number.isFinite(v) ? undefined : mal(`Hay un número no válido en ${donde}.`);
  if (typeof v === 'string') {
    if (v.length > 6000) mal(`Hay un texto demasiado largo en ${donde}.`);
    if (/^\/?img\//.test(v) && !RUTA_IMG.test(v)) mal(`Hay una foto con un nombre no válido en ${donde}.`);
    return;
  }
  if (Array.isArray(v)) { if (v.length > 80) mal(`Hay demasiados elementos en ${donde}.`); v.forEach((x) => recorrer(x, donde, nivel + 1)); return; }
  if (typeof v !== 'object') mal('El contenido tiene un formato inesperado.');
  for (const [k, x] of Object.entries(v)) { if (!/^[a-z0-9_]{1,40}$/.test(k)) mal('El contenido tiene un formato inesperado.'); recorrer(x, donde, nivel + 1); }
}

export function validarContenido(datos, actual) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) mal('El contenido llegó vacío.');
  for (const [k, v] of Object.entries(datos)) { if (!SECCIONES.has(k)) mal('El contenido tiene una sección desconocida.'); recorrer(v, k); }
  for (const k of Object.keys(actual)) if (!(k in datos)) mal('Falta una sección del contenido. Recargue la página e intente de nuevo.');
  if (!String(datos.inicio?.titulo || '').trim()) mal('El título de la portada no puede quedar vacío.');
  if (String(datos.contacto?.whatsapp || '').replace(/\D/g, '').length !== 10) mal('El WhatsApp debe tener 10 dígitos.');
  for (const red of ['facebook', 'instagram', 'x']) {
    const url = datos.contacto?.[red];
    if (url && !/^https:\/\/[^\s"'<>]+$/.test(url)) mal(`La liga de ${red} debe empezar con https://`);
  }
  // el archivo del video no se cambia desde el panel
  if ((datos.video?.archivo || '') !== (actual.video?.archivo || '')) mal('El archivo del video no se puede cambiar desde el panel.');
}

export function validarImagenes(imagenes) {
  const pares = Object.entries(imagenes || {});
  if (pares.length > 60) mal('Son demasiadas fotos nuevas en una sola publicación.');
  for (const [ruta, sha] of pares) if (!RUTA_NUEVA.test(ruta) || !/^[0-9a-f]{40}$/.test(sha)) mal('Una de las fotos nuevas no es válida.');
  return Object.fromEntries(pares);
}

// Reconoce el tipo por el contenido del archivo, no por su nombre
export function tipoImagen(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
