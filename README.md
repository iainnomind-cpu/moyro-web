# MOYRO web

Sitio informativo de Mangueras y Conexiones MOYRO (Ciudad Guzmán, Jalisco). Es una página única que se arma a partir de un archivo de contenido, editable desde un panel (Pages CMS).

## Cómo está hecho

| Archivo | Qué es |
|---|---|
| `content/sitio.json` | Todos los textos, datos de contacto y rutas de fotos. Es lo que edita el panel. |
| `img/` | Fotos originales. Las que suba el cliente también llegan aquí. |
| `video/` | Video del taller, vertical 9:16 a 720×1280 y ~12 MB, con el audio 10 dB más bajo que el original. Para cambiarlo: subir el nuevo con otro nombre (el anterior queda en caché 30 días) y ajustar `video` en `content/sitio.json` (archivo, duración, portada y segundos de cada tema). |
| `src/page.mjs` | Plantilla HTML de la página. |
| `src/styles.css`, `src/app.js` | Estilos y animaciones, calculadora y formulario. |
| `src/partials/` | Íconos, guía de presiones y calculadora (contenido técnico fijo). |
| `scripts/build.mjs` | Genera `dist/`: optimiza las fotos (WebP en varios tamaños, sin datos GPS) y escribe `index.html`. |
| `.pages.yml` | Configuración del panel de edición. |
| `vercel.json` | Comando de build, carpeta de salida y redirecciones de las rutas viejas `/opcion-a/` y `/opcion-b/`. |

## Trabajar en local

```
npm install
npm run build
```

El resultado queda en `dist/`.

## Publicación

Vercel toma la configuración de `vercel.json` (build `npm run build`, salida `dist`). Cada push a `main`, incluidos los cambios guardados desde el panel, vuelve a publicar.

Dominio: en Vercel → Settings → Domains agregar `moyro.com.mx` y `www.moyro.com.mx`. En el DNS de Neubox:

- `A` `@` → `76.76.21.21`
- `CNAME` `www` → `cname.vercel-dns.com`

No hay que tocar los registros `MX` del correo.

## Panel de edición

Ver [GUIA-PANEL.md](GUIA-PANEL.md).

## Pendiente

- Horario de atención.
- Confirmar el correo que se mostrará (hoy aparece `mangueras.moyro@hotmail.com`, tomado del calendario).
- Confirmar las redes sociales (@ManguerasMoyro en Facebook y X).
