// Acceso al panel: contraseña con scrypt y sesión en una cookie firmada.
import { scryptSync, timingSafeEqual, createHmac, createHash, randomBytes } from 'node:crypto';

const COOKIE = 'moyro_panel';
const DIAS = 7;

export const configurado = () => Boolean(process.env.ADMIN_USUARIO && /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(process.env.ADMIN_CLAVE_HASH || ''));

export function crearHash(clave) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(clave.normalize('NFKC'), sal, 64).toString('hex')}`;
}

const igual = (a, b) => {
  const [x, y] = [a, b].map((s) => createHash('sha256').update(s).digest());
  return timingSafeEqual(x, y);
};

export function credencialesValidas(usuario, clave) {
  const [sal, hash] = process.env.ADMIN_CLAVE_HASH.split(':').map((h) => Buffer.from(h, 'hex'));
  const claveOk = timingSafeEqual(scryptSync(String(clave).slice(0, 200).normalize('NFKC'), sal, 64), hash);
  const usuarioOk = igual(String(usuario).trim().toLowerCase(), process.env.ADMIN_USUARIO.trim().toLowerCase());
  return claveOk && usuarioOk;
}

// La llave sale del hash de la contraseña y del token: al cambiar cualquiera de los dos se cierran todas las sesiones.
const firma = (texto) => createHmac('sha256', createHash('sha256').update(`${process.env.ADMIN_CLAVE_HASH}|${process.env.GITHUB_TOKEN || ''}`).digest()).update(texto).digest('base64url');

export function cookieSesion() {
  const cuerpo = Buffer.from(JSON.stringify({ exp: Date.now() + DIAS * 864e5 })).toString('base64url');
  return `${COOKIE}=${cuerpo}.${firma(cuerpo)}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
}
export const cookieSalir = () => `${COOKIE}=; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function sesionValida(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)\\.([\\w-]+)`));
  if (!m || !igual(firma(m[1]), m[2])) return false;
  try { return JSON.parse(Buffer.from(m[1], 'base64url')).exp > Date.now(); } catch { return false; }
}

// Freno a intentos repetidos. Vive en la memoria de cada instancia: es una barrera extra, la principal es una contraseña larga.
const intentos = new Map();
export function bloqueado(ip) {
  const i = intentos.get(ip);
  return i && i.n >= 5 && i.hasta > Date.now() ? Math.ceil((i.hasta - Date.now()) / 60000) : 0;
}
export function fallo(ip) {
  const i = intentos.get(ip);
  intentos.set(ip, { n: (i && i.hasta > Date.now() ? i.n : 0) + 1, hasta: Date.now() + 10 * 60000 });
  if (intentos.size > 5000) intentos.clear();
}
export const acierto = (ip) => intentos.delete(ip);
