# MOYRO web

Sitio informativo de Mangueras y Conexiones MOYRO (Ciudad Guzmán, Jalisco). Es una página única que se arma a partir de un archivo de contenido, editable desde un panel propio en `/admin`.

## Cómo está hecho

| Archivo | Qué es |
|---|---|
| `content/sitio.json` | Todos los textos, datos de contacto y rutas de fotos. Es lo que edita el panel. |
| `img/` | Fotos originales. Las que suba el cliente también llegan aquí. |
| `video/` | Video del taller, vertical 9:16 a 720×1280 y ~12 MB, con el audio 10 dB más bajo que el original. Para cambiarlo: subir el nuevo con otro nombre (el anterior queda en caché 30 días) y ajustar `video` en `content/sitio.json` (archivo, duración, portada y segundos de cada tema). |
| `src/page.mjs` | Plantilla HTML de la página. |
| `src/styles.css`, `src/app.js` | Estilos y animaciones, calculadora y formulario. |
| `src/partials/` | Íconos, guía de presiones y calculadora (contenido técnico fijo). |
| `scripts/build.mjs` | Genera `dist/`, `robots.txt` y `sitemap.xml`: optimiza las fotos (WebP en varios tamaños, sin datos GPS) y escribe `index.html`. |
| `src/admin/` | Panel de edición. `secciones.js` define qué se puede editar; la vista previa usa la misma plantilla `src/page.mjs`. |
| `api/admin.js`, `lib/admin/` | Servicio del panel (función de Vercel): acceso, validación y guardado en GitHub. |
| `scripts/clave.mjs`, `scripts/dev.mjs` | `npm run clave` prepara la contraseña del panel; `npm run dev` sirve el sitio y el panel en local. |
| `.pages.yml` | Panel anterior (Pages CMS). Queda solo como respaldo. |
| `vercel.json` | Comando de build, carpeta de salida y redirecciones de las rutas viejas `/opcion-a/` y `/opcion-b/`. |

## Trabajar en local

```
npm install
npm run build
```

El resultado queda en `dist/`.

## Publicación

Vercel toma la configuración de `vercel.json` (build `npm run build`, salida `dist`). Cada push a `main`, incluidos los cambios guardados desde el panel, vuelve a publicar.

Dominio: en Vercel → Settings → Domains agregar `manguerasmoyro.com` y `www.manguerasmoyro.com`. En el DNS de Neubox:

- `A` `@` → `216.198.79.1`
- `CNAME` `www` → `a3249792484100e1.vercel-dns-017.com`

Si Vercel muestra otros valores para el proyecto, usar los de Vercel. `moyro.com.mx` (Telmex/Triara) ya no se usa para este sitio.

## Panel de edición

Ver [GUIA-PANEL.md](GUIA-PANEL.md).

## Pendiente

- Horario de atención.
- Confirmar el correo que se mostrará (hoy aparece `mangueras.moyro@hotmail.com`, tomado del calendario).
- Confirmar las redes sociales (@ManguerasMoyro en Facebook y X).
