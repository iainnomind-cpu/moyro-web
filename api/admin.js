// Servicio del panel de administración (/api/admin?a=...). Todo, salvo entrar, pide sesión.
import { randomBytes } from 'node:crypto';
import { configurado, credencialesValidas, cookieSesion, cookieSalir, sesionValida, bloqueado, fallo, acierto } from '../lib/admin/acceso.js';
import { almacen, ErrorPanel } from '../lib/admin/almacen.js';
import { validarContenido, validarImagenes, tipoImagen, RUTA_IMG } from '../lib/admin/validar.js';

const MAX_IMG = 4.2 * 1024 * 1024;
const json = (datos, status = 200, extra = {}) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const slug = (s) => String(s || 'foto').replace(/\.[^.]+$/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '') || 'foto';

async function atender(req, metodo) {
  const url = new URL(req.url);
  const accion = `${metodo} ${url.searchParams.get('a')}`;
  if (!configurado()) throw new ErrorPanel(503, 'El panel todavía no está configurado.');

  // Las peticiones que cambian algo solo se aceptan desde el propio sitio
  if (metodo === 'POST') {
    const origen = req.headers.get('origin');
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (!origen || new URL(origen).host !== host) throw new ErrorPanel(403, 'Petición no permitida.');
  }

  if (accion === 'POST entrar') {
    const ip = (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
    const espera = bloqueado(ip);
    if (espera) throw new ErrorPanel(429, `Demasiados intentos. Espere ${espera} min e intente de nuevo.`);
    const { usuario = '', clave = '' } = await req.json().catch(() => ({}));
    if (!credencialesValidas(usuario, clave)) { fallo(ip); throw new ErrorPanel(401, 'El usuario o la contraseña no coinciden.'); }
    acierto(ip);
    return json({ ok: true }, 200, { 'set-cookie': cookieSesion() });
  }
  if (accion === 'POST salir') return json({ ok: true }, 200, { 'set-cookie': cookieSalir() });
  if (!sesionValida(req)) throw new ErrorPanel(401, 'Su sesión terminó. Vuelva a entrar.');

  const db = almacen();
  switch (accion) {
    case 'GET contenido': return json(await db.leer());
    case 'GET versiones': return json(await db.versiones());
    case 'GET version': {
      const id = url.searchParams.get('id') || '';
      if (!/^[0-9a-f]{40}$/.test(id)) throw new ErrorPanel(400, 'Versión no válida.');
      return json({ datos: (await db.version(id)).datos });
    }
    case 'GET imagen': {
      const sha = url.searchParams.get('sha'), ruta = url.searchParams.get('ruta') || '';
      if (sha ? !/^[0-9a-f]{40}$/.test(sha) : !RUTA_IMG.test(ruta)) throw new ErrorPanel(400, 'Imagen no válida.');
      const buf = await db.imagen(sha ? { sha } : { ruta: ruta.slice(1) });
      const tipo = tipoImagen(buf);
      if (!tipo) throw new ErrorPanel(404, 'No se encontró la imagen.');
      return new Response(buf, { headers: { 'content-type': tipo === 'jpg' ? 'image/jpeg' : `image/${tipo}`, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' } });
    }
    case 'POST imagen': {
      const buf = Buffer.from(await req.arrayBuffer());
      if (buf.length > MAX_IMG) throw new ErrorPanel(413, 'La foto pesa demasiado. Pruebe con otra.');
      const tipo = tipoImagen(buf);
      if (!tipo) throw new ErrorPanel(415, 'Ese archivo no es una foto JPG, PNG o WebP.');
      const nombre = `${new Date().toISOString().slice(0, 10)}-${slug(url.searchParams.get('nombre'))}-${randomBytes(3).toString('hex')}.${tipo}`;
      return json({ ruta: `/img/subidas/${nombre}`, sha: await db.subir(buf) });
    }
    case 'POST publicar': {
      const { datos, base, imagenes, resumen } = await req.json().catch(() => ({}));
      const actual = await db.leer();
      if (actual.base !== base) throw new ErrorPanel(409, 'Alguien más publicó cambios mientras usted editaba. Recargue la página para ver la versión más reciente.');
      validarContenido(datos, actual.datos);
      const nota = `Panel: ${String(resumen || 'cambios en el sitio').replace(/\s+/g, ' ').slice(0, 120)}`;
      return json(await db.publicar({ texto: JSON.stringify(datos, null, 2) + '\n', base, imagenes: validarImagenes(imagenes), nota }));
    }
    default: throw new ErrorPanel(404, 'No existe esa acción.');
  }
}

const manejar = (metodo) => async (req) => {
  try { return await atender(req, metodo); } catch (err) {
    if (err instanceof ErrorPanel) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: 'Algo salió mal. Intente de nuevo.' }, 500);
  }
};
export const GET = manejar('GET');
export const POST = manejar('POST');
