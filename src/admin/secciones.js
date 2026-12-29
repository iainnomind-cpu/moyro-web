// Qué se puede editar en el panel y con qué campos. Para agregar un campo basta con añadirlo aquí
// (y usarlo en src/page.mjs). Las rutas son las de content/sitio.json.

const texto = (ruta, label, o = {}) => ({ tipo: 'texto', ruta, label, ...o });
const parrafo = (ruta, label, o = {}) => ({ tipo: 'parrafo', ruta, label, ...o });
const foto = (ruta, label, o = {}) => ({ tipo: 'foto', ruta, label, ...o });
const opcion = (ruta, label, opciones, o = {}) => ({ tipo: 'opcion', ruta, label, opciones, ...o });
const icono = (opciones) => ({ tipo: 'icono', ruta: 'icono', label: 'Dibujo', opciones });
const frases = (ruta, label, uno, o = {}) => ({ tipo: 'frases', ruta, label, uno, ...o });
const lista = (ruta, label, uno, campos, resumen, nuevo, o = {}) => ({ tipo: 'lista', ruta, label, uno, campos, resumen, nuevo, ...o });
const grupo = (label, campos) => ({ tipo: 'grupo', label, campos });
const visible = (ruta) => ({ tipo: 'visible', ruta: `${ruta}.oculto` });

const etiqueta = (s, porDefecto) => texto(`${s}.etiqueta`, 'Texto pequeño de arriba', { max: 30, ejemplo: porDefecto });
const titulo = (s, o = {}) => texto(`${s}.titulo`, 'Título', { max: 60, ...o });
const intro = (s) => parrafo(`${s}.intro`, 'Texto de introducción', { max: 260 });

const SERVICIO = [['manguera', 'Manguera'], ['conexion', 'Conexión'], ['gato', 'Gato hidráulico'], ['soldadura', 'Soldadura'], ['sello', 'Sello o liga'], ['aceite', 'Aceite'], ['hidrolavadora', 'Hidrolavadora'], ['neumatica', 'Compresor'], ['aire', 'Aire acondicionado'], ['manometro', 'Manómetro'], ['herramienta', 'Herramienta'], ['calidad', 'Calidad'], ['servicio', 'Personas'], ['reloj', 'Reloj']];
const SECTOR = [['industrial', 'Fábrica'], ['construccion', 'Construcción'], ['automotriz', 'Auto'], ['camion', 'Camión'], ['agricola', 'Tractor']];
const DESTINOS = [['servicios', 'Servicios'], ['marcas', 'Marcas'], ['presiones', 'Guía de presiones'], ['calculadora', 'Calculadora'], ['sectores', 'Sectores'], ['proceso', 'Cómo trabajamos'], ['nosotros', 'Nosotros'], ['video', 'Video'], ['galeria', 'Galería'], ['clientes', 'Clientes'], ['testimonios', 'Testimonios'], ['contacto', 'Contacto']];

// `bloque` es el elemento de la página que corresponde a cada sección (para la vista previa)
export const SECCIONES = [
  { id: 'encabezado', nombre: 'Encabezado y menú', bloque: '#hdr', grupo: 'Inicio de la página', ayuda: 'La barra de arriba, con el menú y el botón de cotizar.', campos: [
    texto('encabezado.boton', 'Botón naranja', { max: 26, ejemplo: 'Cotizar por WhatsApp' }),
    lista('encabezado.menu', 'Opciones del menú', 'opción', [texto('texto', 'Nombre en el menú', { max: 16 }), opcion('destino', 'Lleva a', DESTINOS)], (x) => x.texto, { texto: 'Nueva opción', destino: 'galeria' }, { max: 7, ayuda: 'Con 5 o 6 opciones se lee mejor.' })
  ] },
  { id: 'inicio', nombre: 'Portada', bloque: '#inicio', grupo: 'Inicio de la página', ayuda: 'Lo primero que ven sus clientes.', campos: [
    foto('inicio.imagen', 'Foto de fondo', { forma: 'ancha', ayuda: 'Use una foto horizontal y grande. El texto va encima, del lado izquierdo.', alt: 'inicio.imagen_alt' }),
    opcion('inicio.imagen_foco', 'Parte de la foto que debe verse', [['', 'Automático'], ['izquierda', 'Izquierda'], ['centro', 'Centro'], ['derecha', 'Derecha']], { ayuda: 'En celulares la foto se recorta a los lados. Aquí elige qué parte se conserva.' }),
    texto('inicio.etiqueta', 'Texto pequeño de arriba', { max: 40 }),
    texto('inicio.titulo', 'Título', { max: 50, obligatorio: true }),
    texto('inicio.titulo_resaltado', 'Final del título, en naranja', { max: 30 }),
    parrafo('inicio.texto', 'Texto de presentación', { max: 260 }),
    texto('inicio.boton', 'Botón principal', { max: 24 }),
    texto('inicio.boton2', 'Segundo botón', { max: 28, ejemplo: 'Calcular mi manguera' }),
    lista('inicio.cifras', 'Cifras', 'cifra', [texto('valor', 'Cifra', { max: 10 }), texto('texto', 'Qué significa', { max: 45 })], (x) => `${x.valor} · ${x.texto}`, { valor: '100', texto: '' }, { max: 4 })
  ] },
  { id: 'cinta', nombre: 'Cinta naranja', bloque: '.ticker', grupo: 'Inicio de la página', ayuda: 'Las palabras que pasan debajo de la portada.', campos: [frases('cinta', 'Frases', 'frase')] },

  { id: 'servicios', nombre: 'Servicios', bloque: '#servicios', grupo: 'Lo que ofrecen', campos: [
    etiqueta('servicios', 'Servicios'), titulo('servicios'), intro('servicios'),
    grupo('Tarjeta grande', [foto('servicios.principal.imagen', 'Foto de fondo', { forma: 'ancha' }), texto('servicios.principal.titulo', 'Título', { max: 45 }), parrafo('servicios.principal.texto', 'Texto', { max: 260 }), frases('servicios.principal.puntos', 'Puntos', 'punto')]),
    grupo('Tarjeta con foto', [foto('servicios.destacado.imagen', 'Foto', { ayuda: 'Se ve mejor con fondo blanco.', alt: 'servicios.destacado.imagen_alt' }), texto('servicios.destacado.etiqueta', 'Etiqueta sobre la foto', { max: 20 }), texto('servicios.destacado.titulo', 'Título', { max: 40 }), parrafo('servicios.destacado.texto', 'Texto', { max: 200 }), frases('servicios.destacado.puntos', 'Puntos', 'punto')]),
    lista('servicios.tarjetas', 'Tarjetas de servicios', 'servicio', [texto('titulo', 'Nombre del servicio', { max: 50 }), parrafo('texto', 'Descripción', { max: 220 }), icono(SERVICIO), { tipo: 'si', ruta: 'resaltar', label: 'Resaltar en naranja' }], (x) => x.titulo, { titulo: 'Nuevo servicio', texto: '', icono: 'manguera', resaltar: false }, { max: 16 })
  ] },
  { id: 'marcas', nombre: 'Marcas', bloque: '#marcas', grupo: 'Lo que ofrecen', campos: [
    visible('marcas'), titulo('marcas'), intro('marcas'),
    lista('marcas.lista', 'Marcas', 'marca', [foto('logo', 'Logo', { forma: 'logo' }), texto('nombre', 'Nombre', { max: 40 })], (x) => x.nombre, { nombre: 'Nueva marca', logo: '' }, { miniatura: 'logo', max: 40, ayuda: 'Una marca sin logo no aparece en la página.' })
  ] },
  { id: 'presiones', nombre: 'Guía de presiones', bloque: '#presiones', grupo: 'Lo que ofrecen', ayuda: 'La guía es contenido técnico fijo. Aquí se cambian solo sus textos de arriba.', campos: [etiqueta('presiones', 'Guía de presiones'), titulo('presiones'), intro('presiones')] },
  { id: 'calculadora', nombre: 'Calculadora', bloque: '#calculadora', grupo: 'Lo que ofrecen', ayuda: 'La calculadora es contenido técnico fijo. Aquí se cambian solo sus textos de arriba.', campos: [etiqueta('calculadora', 'Herramientas'), titulo('calculadora'), intro('calculadora')] },
  { id: 'sectores', nombre: 'Sectores', bloque: '#sectores', grupo: 'Lo que ofrecen', campos: [
    visible('sectores'), foto('sectores.imagen', 'Foto de fondo', { forma: 'ancha' }), etiqueta('sectores', 'Sectores'), titulo('sectores'), intro('sectores'),
    lista('sectores.lista', 'Sectores', 'sector', [texto('titulo', 'Nombre', { max: 24 }), parrafo('texto', 'Descripción', { max: 160 }), icono(SECTOR)], (x) => x.titulo, { titulo: 'Nuevo sector', texto: '', icono: 'industrial' }, { max: 8 })
  ] },

  { id: 'proceso', nombre: 'Cómo trabajamos', bloque: '#proceso', grupo: 'Quiénes son', campos: [
    visible('proceso'), etiqueta('proceso', 'Cómo trabajamos'), titulo('proceso'), intro('proceso'),
    lista('proceso.pasos', 'Pasos', 'paso', [texto('titulo', 'Título', { max: 24 }), parrafo('texto', 'Descripción', { max: 180 })], (x) => x.titulo, { titulo: 'Nuevo paso', texto: '' }, { max: 5 })
  ] },
  { id: 'nosotros', nombre: 'Nosotros', bloque: '#nosotros', grupo: 'Quiénes son', campos: [
    foto('nosotros.imagen', 'Foto', { alt: 'nosotros.imagen_alt' }), frases('nosotros.etiquetas', 'Etiquetas sobre la foto', 'etiqueta', { max: 3 }),
    etiqueta('nosotros', 'Acerca de nosotros'), titulo('nosotros'), parrafo('nosotros.destacado', 'Frase destacada', { max: 260 }),
    parrafo('nosotros.texto', 'Texto', { alto: 9, ayuda: 'Deje una línea en blanco para separar párrafos.' }),
    lista('nosotros.valores', 'Valores', 'valor', [texto('titulo', 'Título', { max: 20 }), parrafo('texto', 'Descripción', { max: 120 }), icono(SERVICIO)], (x) => x.titulo, { titulo: 'Nuevo valor', texto: '', icono: 'calidad' }, { max: 3 })
  ] },
  { id: 'video', nombre: 'Video', bloque: '#video', grupo: 'Quiénes son', ayuda: 'Para cambiar el archivo del video, pídalo a soporte.', campos: [
    visible('video'), etiqueta('video', 'En video'), titulo('video'), intro('video'),
    foto('video.portada', 'Foto de portada del video', { forma: 'alta', ayuda: 'Foto vertical. Se ve antes de que empiece el video.' }),
    lista('video.momentos', 'Temas del video', 'tema', [texto('titulo', 'Tema', { max: 40 }), { tipo: 'numero', ruta: 'segundo', label: 'Segundo en que empieza' }, icono(SERVICIO)], (x) => x.titulo, { titulo: 'Nuevo tema', segundo: 0, icono: 'manguera' }, { max: 8 })
  ] },
  { id: 'galeria', nombre: 'Galería de fotos', bloque: '#galeria', grupo: 'Quiénes son', campos: [
    visible('galeria'), etiqueta('galeria', 'Nuestro taller'), titulo('galeria'), intro('galeria'),
    lista('galeria.fotos', 'Fotos', 'foto', [foto('imagen', 'Foto', { alt: 'alt' })], (x) => x.alt || 'Foto sin descripción', { imagen: '', alt: '' }, { miniatura: 'imagen', max: 24, ayuda: 'La primera foto sale más grande.' })
  ] },
  { id: 'clientes', nombre: 'Clientes', bloque: '#clientes', grupo: 'Quiénes son', campos: [
    visible('clientes'), titulo('clientes'),
    lista('clientes.lista', 'Clientes', 'cliente', [foto('logo', 'Logo', { forma: 'logo' }), texto('nombre', 'Nombre', { max: 50 })], (x) => x.nombre, { nombre: 'Nuevo cliente', logo: '' }, { miniatura: 'logo', max: 80, ayuda: 'Un cliente sin logo no aparece en la página.' })
  ] },
  { id: 'testimonios', nombre: 'Testimonios', bloque: '#testimonios', grupo: 'Quiénes son', campos: [
    visible('testimonios'), titulo('testimonios'),
    lista('testimonios.lista', 'Testimonios', 'testimonio', [parrafo('texto', 'Lo que dijo el cliente', { max: 260 }), texto('autor', 'Nombre del cliente (opcional)', { max: 50 })], (x) => x.texto, { texto: '', autor: '' }, { max: 8 })
  ] },

  { id: 'contacto', nombre: 'Contacto y horario', bloque: '#contacto', grupo: 'Contacto y final', ayuda: 'Estos datos también se usan en los botones de WhatsApp y al final de la página.', claves: ['contacto', 'contacto_seccion'], campos: [
    grupo('Datos del negocio', [
      texto('contacto.whatsapp', 'WhatsApp', { formato: 'tel', obligatorio: true, ayuda: '10 dígitos.' }), texto('contacto.mensaje_whatsapp', 'Mensaje con el que se abre WhatsApp', { max: 120 }),
      lista('contacto.telefonos', 'Teléfonos', 'teléfono', [texto('numero', 'Número', { formato: 'tel', ayuda: '10 dígitos.' }), texto('etiqueta', 'Tipo', { max: 24 })], (x) => x.numero || 'Sin número', { numero: '', etiqueta: 'Teléfono fijo' }, { max: 4 }),
      texto('contacto.correo', 'Correo', { formato: 'email' }),
      parrafo('contacto.horario', 'Horario de atención', { ejemplo: 'Lunes a viernes de 9:00 a 18:00\nSábado de 9:00 a 14:00', ayuda: 'Si lo deja vacío, no aparece.' }),
      texto('contacto.direccion', 'Calle y número', { ayuda: 'También mueve el mapa.' }), texto('contacto.ciudad', 'Ciudad y estado')
    ]),
    grupo('Redes sociales', [texto('contacto.facebook', 'Facebook', { formato: 'url' }), texto('contacto.instagram', 'Instagram', { formato: 'url' }), texto('contacto.x', 'X (Twitter)', { formato: 'url' })]),
    grupo('Textos de la sección', [etiqueta('contacto_seccion', 'Contacto'), titulo('contacto_seccion'), intro('contacto_seccion')]),
    grupo('Formulario', [texto('contacto_seccion.formulario_titulo', 'Título del formulario', { max: 36, ejemplo: 'Envíenos un mensaje' }), texto('contacto_seccion.formulario_texto', 'Texto del formulario', { max: 90, ejemplo: 'Al enviar se abre WhatsApp con su mensaje listo.' }), frases('contacto_seccion.opciones_formulario', 'Opciones de «Me interesa»', 'opción')])
  ] },
  { id: 'pie', nombre: 'Pie de página', bloque: '.ftr', grupo: 'Contacto y final', ayuda: 'Dirección, teléfonos y redes se cambian en «Contacto y horario».', campos: [
    parrafo('pie.texto', 'Texto debajo del logo (opcional)', { max: 140 }),
    texto('pie.titulo_servicios', 'Título de la columna de servicios', { max: 20 }), texto('pie.titulo_herramientas', 'Título de la columna de herramientas', { max: 20 }), texto('pie.titulo_visita', 'Título de la columna de dirección', { max: 20 }),
    texto('pie.derechos', 'Texto final', { max: 110, ayuda: 'El año se pone solo.' })
  ] },
  { id: 'seo', nombre: 'Cómo aparece en Google', bloque: null, grupo: 'Contacto y final', ayuda: 'Google puede tardar días en mostrar los cambios.', campos: [
    texto('seo.titulo', 'Título', { max: 60 }), parrafo('seo.descripcion', 'Descripción', { max: 160 }), { tipo: 'google' }
  ] }
];
