# Guía del panel · MOYRO

El sitio se administra en **`/admin`** (también funciona `/administrador`). Ejemplo: https://moyro-web.vercel.app/admin

## Para quien administra el contenido

1. Entre a `/admin` y escriba su usuario y contraseña.
2. **Haga clic en la página, sobre lo que quiera cambiar.** A la izquierda se abre el campo correspondiente. También puede elegir la sección en la lista.
3. Escriba el cambio. La página de la derecha se actualiza al momento, pero **sus clientes todavía no lo ven**.
4. Presione **Publicar**. En 1 o 2 minutos el cambio está en el sitio y el panel se lo avisa.

Desde el celular es igual: primero aparece la lista, y el botón **Ver cómo queda** muestra la página.

### Qué se puede cambiar

- Menú y botón de arriba, portada, cinta naranja y pie de página.
- Todas las fotos: portada, servicios, sectores, nosotros, galería, y logos de marcas y clientes.
- Servicios, sectores, pasos, valores, cifras y testimonios: agregar, quitar y cambiar el orden con las flechas.
- WhatsApp, teléfonos, correo, horario, dirección (también mueve el mapa) y redes sociales.
- Ocultar una sección completa sin borrarla: marcas, sectores, cómo trabajamos, video, galería, clientes y testimonios.
- El título y la descripción que aparecen en Google.

### Fotos

- Súbalas tal como salen del celular. El panel las reduce y les quita la ubicación.
- Para la portada use una foto **horizontal**, con lo importante hacia la derecha: el texto va del lado izquierdo.
- Una marca, un cliente o una foto de galería **sin imagen no aparece** en la página.

### Si se equivoca

- **Deshacer** regresa el último cambio, y puede presionarlo varias veces.
- **Más → Descartar cambios sin publicar** deja todo como está en el sitio.
- **Más → Versiones anteriores** muestra lo que ya se había publicado. Elija una, revísela y presione Publicar para regresar a ella.
- Si cierra la ventana sin publicar, los cambios lo esperan en ese mismo equipo.

### Cuándo pedir ayuda

Para cambiar el logo o el archivo del video, la parte técnica de la guía de presiones y la calculadora, el aviso de privacidad, los colores, o para agregar secciones o funciones nuevas.

---

## Para soporte: activar el panel (una sola vez)

El panel guarda los cambios en este repositorio. Necesita tres variables en Vercel.

**1. Permiso de GitHub.** Con la cuenta dueña del repositorio, en https://github.com/settings/personal-access-tokens/new

- *Repository access*: **Only select repositories** → `moyro-web`
- *Permissions → Repository permissions → Contents*: **Read and write**
- Anote la fecha de vencimiento: ese día el panel deja de guardar hasta que se ponga un permiso nuevo.

**2. Contraseña.** En la carpeta del proyecto, ejecute `npm run clave`, escriba la contraseña y copie el texto que aparece. La contraseña no se guarda en ningún archivo.

**3. Variables.** En Vercel → proyecto → Settings → Environment Variables, para *Production*:

| Nombre | Valor |
|---|---|
| `ADMIN_USUARIO` | El usuario para entrar, por ejemplo `miriam` |
| `ADMIN_CLAVE_HASH` | El texto que dio `npm run clave` |
| `GITHUB_TOKEN` | El permiso del paso 1 (márquelo como *Sensitive*) |

**4.** Vuelva a publicar (Deployments → ⋯ → Redeploy), entre a `/admin` y haga un cambio pequeño de prueba.

### Mantenimiento

- **Cambiar la contraseña:** repita el paso 2, reemplace `ADMIN_CLAVE_HASH` y vuelva a publicar. Se cierran todas las sesiones abiertas.
- **«El permiso para guardar en GitHub venció»:** repita el paso 1, reemplace `GITHUB_TOKEN` y vuelva a publicar.
- **El sitio no se actualiza:** revise en Vercel → Deployments si la última publicación marcó error.
- **No use Pages CMS y este panel a la vez.** `.pages.yml` queda solo como respaldo y no conoce los campos nuevos de encabezado y pie.
- **Agregar un campo editable:** `src/admin/secciones.js` y su uso en `src/page.mjs`.

### Probar en la computadora

Cree `.env.local` con `ADMIN_USUARIO`, `ADMIN_CLAVE_HASH` y `ADMIN_CARPETA` (una **copia** de la carpeta del proyecto con `content/` e `img/`). Después `npm run build` y `npm run dev`. Así los cambios se guardan en esa copia y no en GitHub.
