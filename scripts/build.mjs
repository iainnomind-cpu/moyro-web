// Arma el sitio en dist/: lee content/sitio.json, optimiza las fotos y genera index.html.
// Uso: npm run build
import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { render } from '../src/page.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const WIDTHS = [640, 1024, 1600, 2000];
const FALLBACK_MAX = 1600;

const data = JSON.parse(await readFile(path.join(root, 'content/sitio.json'), 'utf8'));

// Busca en el contenido todas las rutas de imagen (/img/...)
const srcs = new Set();
(function walk(v) {
  if (typeof v === 'string') { if (/^\/img\/.+\.(jpe?g|png|webp|avif|gif)$/i.test(v)) srcs.add(v); }
  else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') Object.values(v).forEach(walk);
})(data);

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'img/o'), { recursive: true });

const manifest = new Map();
const slug = (s) => s.replace(/^\/img\//, '').replace(/\.[^.]+$/, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

for (const src of srcs) {
  const file = path.join(root, decodeURIComponent(src).replace(/^\//, ''));
  try { await access(file); } catch { console.warn(`! No existe la imagen ${src}; se omite.`); continue; }
  const base = sharp(file, { failOn: 'none' }).rotate();
  const meta = await base.metadata();
  const ow = (meta.orientation >= 5 ? meta.height : meta.width) || 2000;
  const oh = (meta.orientation >= 5 ? meta.width : meta.height) || 1500;
  const widths = [...new Set(WIDTHS.filter((w) => w < ow).concat(Math.min(ow, WIDTHS.at(-1))))].sort((a, b) => a - b);
  const name = slug(src);
  const variants = [];
  for (const w of widths) {
    const f = `/img/o/${name}-${w}.webp`;
    await sharp(file, { failOn: 'none' }).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(path.join(out, f));
    variants.push({ w, f });
  }
  const fw = Math.min(ow, FALLBACK_MAX);
  const fallback = `/img/o/${name}-${fw}.jpg`;
  await sharp(file, { failOn: 'none' }).rotate().resize({ width: fw, withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 80, progressive: true, mozjpeg: true }).toFile(path.join(out, fallback));
  manifest.set(src, { w: ow, h: oh, variants, fallback });
  console.log(`✓ ${src} → ${variants.length} tamaños`);
}

// Genera <picture> con WebP en varios tamaños y JPG de respaldo
function pic(src, { alt = '', sizes = '100vw', eager = false, id } = {}) {
  const m = manifest.get(src);
  if (!m) return { html: '', preload: '' };
  const srcset = m.variants.map((v) => `${v.f} ${v.w}w`).join(', ');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<picture><source type="image/webp" srcset="${srcset}" sizes="${sizes}"><img${id ? ` id="${id}"` : ''} src="${m.fallback}" alt="${esc(alt)}" width="${m.w}" height="${m.h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;
  const preload = eager ? `<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset}" imagesizes="${sizes}">` : '';
  return { html, preload };
}
pic.url = (src) => manifest.get(src)?.fallback || '';

const read = (p) => readFile(path.join(root, p), 'utf8');
const html = render(data, {
  pic,
  css: await read('src/styles.css'),
  js: await read('src/app.js'),
  partials: {
    icons: await read('src/partials/icons.html'),
    presiones: await read('src/partials/presiones.html'),
    calculadora: await read('src/partials/calculadora.html')
  }
});
await writeFile(path.join(out, 'index.html'), html);
console.log(`✓ dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
