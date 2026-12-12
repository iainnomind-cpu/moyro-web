# MOYRO web

Sitio informativo de Mangueras y Conexiones MOYRO (Ciudad Guzmán, Jalisco). Es un sitio estático de una sola página, sin dependencias ni paso de compilación.

## Contenido

- `index.html`: el sitio completo, con estilos y scripts incluidos.
- `img/`: fotos del cliente optimizadas en WebP y JPG, sin datos de ubicación (EXIF/GPS).
- `vercel.json`: redirige las rutas viejas `/opcion-a/` y `/opcion-b/` a la portada y fija la caché de las imágenes.

Secciones: inicio, servicios, guía de presiones (corte animado de la manguera), calculadora (presión → manguera, caudal → diámetro y convertidor de unidades), sectores, proceso, nosotros, testimonios y contacto con mapa y formulario a WhatsApp.

## Publicar en Vercel

1. En Vercel, **Add New → Project** e importar este repositorio.
2. Framework Preset: **Other**. Sin comando de build; directorio de salida: la raíz.
3. Cada push a `main` vuelve a publicar.

Para usar el dominio, en Vercel → Settings → Domains agregar `moyro.com.mx` y `www.moyro.com.mx`. En el DNS de Neubox:

- `A` `@` → `76.76.21.21`
- `CNAME` `www` → `cname.vercel-dns.com`

No hay que tocar los registros `MX` del correo.

## Cambiar fotos o textos

- Fotos: reemplazar el archivo en `img/` con el mismo nombre (ancho de 1600 a 2000 px, de preferencia WebP y JPG).
- Textos, teléfonos y dirección: están en `index.html`.
- Valores de la calculadora: el arreglo `HOSES` en el script de `index.html` (bar de trabajo por diámetro).

## Pendiente

- Horario de atención.
- Confirmar el correo que se mostrará (hoy aparece `mangueras.moyro@hotmail.com`, tomado del calendario).
- Confirmar las redes sociales (@ManguerasMoyro en Facebook y X).
- Panel para que el cliente edite textos e imágenes sin tocar código.
