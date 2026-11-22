# MOYRO web

Propuestas de sitio para Mangueras y Conexiones MOYRO. Sitio estático, sin dependencias ni paso de compilación.

| Ruta | Contenido |
|---|---|
| `/` | Portada para elegir entre las opciones |
| `/opcion-b/` | Sitio informativo con manómetro interactivo |
| `/opcion-c/` | Opción B más tienda en línea, carrito y pago simulado |

## Publicar en Vercel

1. En Vercel, **Add New → Project** e importar este repositorio.
2. Framework Preset: **Other**. Sin comando de build; directorio de salida: la raíz.
3. Deploy. Cada push a `main` vuelve a publicar.

## Pendiente antes de producción

- Dirección, horario y correo del taller (marcados como "por confirmar").
- Testimonios reales con nombre.
- Precios e inventario reales en la opción C.
- El pago de la opción C es una simulación: para cobrar se necesita una pasarela real (Mercado Pago, Stripe, Conekta u Openpay) y un backend.
- Las páginas llevan `noindex` para que Google no las indexe mientras son propuesta. Quitarlo al publicar el sitio definitivo.
