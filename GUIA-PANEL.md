# Guía del panel de edición · MOYRO

El sitio se edita desde **Pages CMS** (https://app.pagescms.org): un panel con formularios, sin tocar código. Cada vez que se guarda un cambio, Vercel vuelve a publicar el sitio en 1 o 2 minutos.

## Para el administrador (una sola vez)

1. Entrar a https://app.pagescms.org y elegir **Sign in with GitHub** con la cuenta dueña del repositorio `moyro-web`.
2. Cuando lo pida, **instalar la GitHub App de Pages CMS** y darle acceso solo al repositorio `moyro-web`.
3. Buscar `moyro-web` y abrirlo (rama `main`). Debe aparecer **Contenido del sitio** en el menú.
4. Ir a **Collaborators → Invite collaborator** y escribir el correo del cliente. El cliente **no necesita cuenta de GitHub**.

## Para el cliente

1. Abrir el correo de invitación de Pages CMS y entrar con **ese mismo correo**.
2. En el menú, abrir **Contenido del sitio**. Ahí están todas las secciones: Portada, Servicios, Sectores, Cómo trabajamos, Acerca de nosotros, Video del taller, Galería del taller, Clientes, Marcas, Testimonios, Datos de contacto y Google (SEO).
3. Cambiar lo que se necesite y presionar **Save** (Guardar).
4. Esperar 1 o 2 minutos y recargar el sitio.

### Fotos

- En cualquier campo de foto, presionar el recuadro de la imagen para **subir una nueva** o elegir una ya subida.
- Se puede subir la foto tal como sale del celular: el sitio la recorta de tamaño, la convierte a un formato ligero y le quita la ubicación GPS de forma automática.
- Para la portada conviene una foto **horizontal**, con el motivo principal hacia la derecha, porque el texto va del lado izquierdo.
- Escribir siempre una **descripción de la foto** (ayuda a Google y a personas con lectores de pantalla).

### Detalles útiles

- **Teléfonos y WhatsApp:** escribir los 10 dígitos; el sitio les da formato solo.
- **Horario:** si se deja vacío, no aparece en la página.
- **Testimonios, galería, clientes y marcas:** si se borran todos los elementos, la sección desaparece.
- **Logos de clientes y marcas:** de preferencia con fondo blanco o transparente.
- **Tarjetas de servicios y sectores:** se pueden agregar, quitar y reordenar arrastrando; cada una tiene un ícono a elegir.
- **Párrafos:** en "Acerca de nosotros", una línea en blanco separa párrafos.
- La **guía de presiones** y la **calculadora** son técnicas y no se editan desde el panel (sus títulos sí).

### Si algo sale mal

Cada cambio queda guardado en el historial de GitHub, así que cualquier versión anterior se puede recuperar. Si el sitio no se actualiza después de unos minutos, revisar en Vercel → Deployments si la última publicación marcó error.
