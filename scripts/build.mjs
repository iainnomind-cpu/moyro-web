// Arma el sitio en dist/: lee content/sitio.json, optimiza las fotos y genera index.html.
// Uso: npm run build
import { readFile, writeFile, mkdir, rm, access, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { render, renderAviso, SITIO } from '../src/page.mjs';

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

// Video del taller: se copia tal cual (ya viene comprimido para web)
if (data.video?.archivo) {
  const src = data.video.archivo;
  try {
    await cp(path.join(root, src), path.join(out, src));
    console.log(`✓ ${src}`);
  } catch { console.warn(`! No existe el video ${src}; la sección se omite.`); data.video.archivo = ''; }
}

// Logo original: versión normal y versión con letras blancas para fondos oscuros
{
  const src = path.join(root, 'src/assets/logo.png');
  const { data, info } = await sharp(src).resize({ width: 640 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = Buffer.from(data);
  for (let i = 0; i < light.length; i += 4) {
    const [r, g, b] = [light[i], light[i + 1], light[i + 2]];
    if (Math.max(r, g, b) - Math.min(r, g, b) < 24 && r < 140) { light[i] = light[i + 1] = light[i + 2] = 255; }
  }
  const raw = { raw: { width: info.width, height: info.height, channels: 4 } };
  await sharp(data, raw).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(out, 'img/logo.webp'));
  await sharp(data, raw).png({ compressionLevel: 9, palette: true }).toFile(path.join(out, 'img/logo.png'));
  await sharp(light, raw).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(out, 'img/logo-claro.webp'));
  await sharp(src).resize({ width: 1200 }).flatten({ background: '#ffffff' }).extend({ top: 160, bottom: 160, left: 0, right: 0, background: '#ffffff' }).jpeg({ quality: 88 }).toFile(path.join(out, 'img/logo-og.jpg'));
  console.log('✓ logo');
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
const aviso = JSON.parse(await readFile(path.join(root, 'content/aviso.json'), 'utf8'));
await writeFile(path.join(out, 'aviso-de-privacidad.html'), renderAviso(data, aviso, { css: await read('src/styles.css'), partials: { icons: await read('src/partials/icons.html') } }));
console.log('✓ dist/aviso-de-privacidad.html');

// Para buscadores. /admin no se bloquea aquí: lleva «noindex», y Google tiene que poder leerlo
await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nDisallow: /api/\n\nSitemap: ${SITIO}/sitemap.xml\n`);
await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITIO}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
  <url><loc>${SITIO}/aviso-de-privacidad</loc></url>
</urlset>
`);
console.log('✓ dist/robots.txt, dist/sitemap.xml');

// Panel de administración (/admin): usa la misma plantilla para la vista previa
await cp(path.join(root, 'src/admin'), path.join(out, 'admin'), { recursive: true });
await cp(path.join(root, 'src/page.mjs'), path.join(out, 'admin/page.js'));
await writeFile(path.join(out, 'admin/recursos.json'), JSON.stringify({
  css: await read('src/styles.css'),
  js: await read('src/app.js'),
  partials: { icons: await read('src/partials/icons.html'), presiones: await read('src/partials/presiones.html'), calculadora: await read('src/partials/calculadora.html') },
  imagenes: Object.fromEntries([...manifest].map(([k, m]) => [k, { w: m.w, h: m.h, url: m.fallback }]))
}));
await writeFile(path.join(out, 'version.json'), JSON.stringify({ commit: process.env.VERCEL_GIT_COMMIT_SHA || 'local' }));
console.log('✓ dist/admin');
console.log(`✓ dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
