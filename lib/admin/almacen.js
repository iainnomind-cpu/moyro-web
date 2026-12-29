// Dónde se guarda el contenido: en el repositorio de GitHub (producción) o en una carpeta (pruebas en local).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ARCHIVO = 'content/sitio.json';

// El mismo identificador que git le da a un archivo; así no hay que volver a consultarlo después de guardar
const shaGit = (texto) => { const b = Buffer.from(texto); return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'); };

export class ErrorPanel extends Error {
  constructor(status, mensaje) { super(mensaje); this.status = status; }
}
const conflicto = () => new ErrorPanel(409, 'Alguien más publicó cambios mientras usted editaba. Recargue la página para ver la versión más reciente.');

function github() {
  const { GITHUB_TOKEN: token, VERCEL_GIT_REPO_OWNER: dueno, VERCEL_GIT_REPO_SLUG: repo } = process.env;
  const nombre = process.env.GITHUB_REPO || (dueno && repo ? `${dueno}/${repo}` : 'iainnomind-cpu/moyro-web');
  const rama = process.env.GITHUB_RAMA || 'main';
  const base = `${process.env.GITHUB_API || 'https://api.github.com'}/repos/${nombre}`;

  async function gh(ruta, { method = 'GET', body, crudo } = {}) {
    const r = await fetch(base + ruta, {
      method,
      headers: {
        authorization: `Bearer ${token}`, 'user-agent': 'panel-web', 'x-github-api-version': '2022-11-28',
        accept: crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        ...(body ? { 'content-type': 'application/json' } : {})
      },
      body: body && JSON.stringify(body)
    });
    if (r.ok) return crudo ? Buffer.from(await r.arrayBuffer()) : r.json();
    console.error('GitHub', method, ruta.split('?')[0], r.status, (await r.text()).slice(0, 300));
    if (r.status === 401 || r.status === 403) throw new ErrorPanel(502, 'El permiso para guardar en GitHub venció o no es válido. Avise a soporte.');
    if (r.status === 404) throw new ErrorPanel(404, 'No se encontró lo que se pidió.');
    if (r.status === 409 || (r.status === 422 && method === 'PATCH')) throw conflicto();
    throw new ErrorPanel(502, 'No se pudo guardar en este momento. Intente de nuevo en unos minutos.');
  }
  const leer = async (ref) => {
    const f = await gh(`/contents/${ARCHIVO}?ref=${ref}`);
    return { datos: JSON.parse(Buffer.from(f.content, 'base64').toString('utf8')), base: f.sha };
  };
  const punta = async () => (await gh(`/git/ref/heads/${rama}`)).object.sha;

  return {
    leer: async () => leer(await punta()),
    version: leer,
    versiones: async () => (await gh(`/commits?sha=${rama}&path=${ARCHIVO}&per_page=20`)).map((c) => ({ id: c.sha, fecha: c.commit.author.date, nota: c.commit.message.split('\n')[0] })),
    subir: async (buf) => (await gh('/git/blobs', { method: 'POST', body: { content: buf.toString('base64'), encoding: 'base64' } })).sha,
    imagen: ({ sha, ruta }) => (sha ? gh(`/git/blobs/${sha}`, { crudo: true }) : gh(`/contents/${ruta.split('/').map(encodeURIComponent).join('/')}?ref=${rama}`, { crudo: true })),
    async publicar({ texto, base: esperado, imagenes, nota }) {
      const padre = await punta();
      if ((await leer(padre)).base !== esperado) throw conflicto();
      const commit = await gh(`/git/commits/${padre}`);
      const tree = [
        { path: ARCHIVO, mode: '100644', type: 'blob', content: texto },
        ...Object.entries(imagenes).map(([p, sha]) => ({ path: p, mode: '100644', type: 'blob', sha }))
      ];
      const arbol = await gh('/git/trees', { method: 'POST', body: { base_tree: commit.tree.sha, tree } });
      const nuevo = await gh('/git/commits', { method: 'POST', body: { message: nota, tree: arbol.sha, parents: [padre] } });
      await gh(`/git/refs/heads/${rama}`, { method: 'PATCH', body: { sha: nuevo.sha, force: false } });
      return { commit: nuevo.sha, base: shaGit(texto) };
    }
  };
}

// Solo para probar en la computadora: lee y escribe en la carpeta indicada, sin GitHub.
const blobs = new Map();
function carpeta(dir) {
  const hash = (b) => createHash('sha1').update(b).digest('hex');
  const leer = async () => { const t = await readFile(path.join(dir, ARCHIVO), 'utf8'); return { datos: JSON.parse(t), base: hash(t) }; };
  return {
    leer, version: leer,
    versiones: async () => [],
    subir: async (buf) => { const s = hash(buf); blobs.set(s, buf); return s; },
    imagen: async ({ sha, ruta }) => { try { return sha ? blobs.get(sha) || await Promise.reject() : await readFile(path.join(dir, ruta)); } catch { throw new ErrorPanel(404, 'No se encontró la imagen.'); } },
    async publicar({ texto, base, imagenes }) {
      if ((await leer()).base !== base) throw conflicto();
      for (const [p, sha] of Object.entries(imagenes)) { await mkdir(path.dirname(path.join(dir, p)), { recursive: true }); await writeFile(path.join(dir, p), blobs.get(sha)); }
      await writeFile(path.join(dir, ARCHIVO), texto);
      return { commit: 'local', base: hash(texto) };
    }
  };
}

export function almacen() {
  if (process.env.ADMIN_CARPETA && !process.env.VERCEL) return carpeta(process.env.ADMIN_CARPETA);
  if (!process.env.GITHUB_TOKEN) throw new ErrorPanel(503, 'Falta configurar el permiso para guardar los cambios (GITHUB_TOKEN).');
  return github();
}
