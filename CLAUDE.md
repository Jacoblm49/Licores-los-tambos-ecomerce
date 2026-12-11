# CLAUDE.md — Licores los Tambos · Shopify Theme

## Contexto del proyecto

Tienda online colombiana de licores: **Licores los Tambos**.  
Base: tema **Dawn** de Shopify, altamente personalizado.  
Número WhatsApp principal: `573054539782` (Colombia).

**Estado actual**: la venta online mediante carrito/checkout está **desactivada**. El flujo de compra se hace 100 % vía WhatsApp. Los botones de "Agregar al carrito" están comentados en `sections/main-product.liquid:501-510`. No los actives salvo que se pida explícitamente.

---

## Estructura del repositorio

```
assets/          CSS por componente, JS con Custom Elements, SVG icons inline
blocks/          Bloques AI-generados (ai_gen_block_*.liquid)
config/          settings_schema.json, settings_data.json
layout/          theme.liquid — plantilla raíz HTML
locales/         Strings i18n (es.json es el principal)
sections/        Secciones configurables desde el editor de Shopify
snippets/        Fragmentos reutilizables (sin schema)
templates/       JSON de composición de páginas
```

---

## Reglas de arquitectura

### Liquid
- Usa `{%- -%}` (con guiones) para suprimir espacios en blanco en atributos, URL y variables intermedias. Usa `{% %}` sin guiones en bloques de lógica de mayor legibilidad.
- Asigna variables con `{%- liquid assign ... -%}` cuando agrupas múltiples asignaciones seguidas.
- Nunca accedas directamente a `product.variants` para leer precio/inventario; usa siempre `product.selected_or_first_available_variant`.
- Para URLs de imágenes usa `image_url: width: N` en lugar de `| img_url:` (deprecado).
- Escapa toda salida de usuario: `{{ variable | escape }}`. Excepción: bloques de richtext/HTML confiable del admin.

### Secciones (`sections/`)
Cada sección debe tener:
1. HTML/Liquid de la vista.
2. CSS cargado con `stylesheet_tag` al inicio del archivo (lazy si es posible con `media="print" onload`).
3. JS cargado con `script_tag` o `asset_url | script_tag` con `defer="defer"`.
4. Bloque `{% schema %}` al final.

**Patrón de padding estándar** (cópialo en secciones nuevas):
```liquid
{%- style -%}
  .section-{{ section.id }}-padding {
    padding-top: {{ section.settings.padding_top | times: 0.75 | round: 0 }}px;
    padding-bottom: {{ section.settings.padding_bottom | times: 0.75 | round: 0 }}px;
  }
  @media screen and (min-width: 750px) {
    .section-{{ section.id }}-padding {
      padding-top: {{ section.settings.padding_top }}px;
      padding-bottom: {{ section.settings.padding_bottom }}px;
    }
  }
{%- endstyle -%}
```
Y en el schema:
```json
{ "type": "range", "id": "padding_top", "min": 0, "max": 100, "step": 4, "default": 36, "label": "Padding superior" },
{ "type": "range", "id": "padding_bottom", "min": 0, "max": 100, "step": 4, "default": 36, "label": "Padding inferior" }
```

**Color scheme**: añade `gradient color-{{ section.settings.color_scheme }}` al contenedor raíz y la setting correspondiente:
```json
{ "type": "color_scheme", "id": "color_scheme", "label": "Combinación de colores", "default": "scheme-1" }
```

### Snippets (`snippets/`)
- Son fragmentos sin schema ni presets.
- Reciben parámetros vía `render 'nombre', param: valor`.
- Documéntalos con `{%- doc -%} ... {%- enddoc -%}` al inicio (ver `whatsapp-order-button.liquid` como referencia).
- No incluyas `<script>` ni `<link>` globales dentro de snippets; pásalos a la sección padre o al layout.

### JavaScript — Custom Elements
Todo JS del tema sigue el patrón **Web Component / Custom Element**:

```js
if (!customElements.get('mi-componente')) {
  customElements.define('mi-componente', class MiComponente extends HTMLElement {
    connectedCallback() { /* init */ }
    disconnectedCallback() { /* cleanup */ }
  });
}
```

- **Sin frameworks**: vanilla JS únicamente. No importes React, Vue, ni ninguna librería externa.
- **Sin `document.querySelector` global**: acota las búsquedas a `this` o al ancestro `product-info` más cercano.
- **PubSub**: usa el sistema propio del tema para comunicación entre componentes:
  ```js
  // publicar
  publish(PUB_SUB_EVENTS.variantChange, { data: { variant, sectionId } });
  // suscribir
  this.unsubscriber = subscribe(PUB_SUB_EVENTS.variantChange, ({ data }) => { ... });
  // limpiar en disconnectedCallback
  this.unsubscriber?.();
  ```
  Eventos disponibles en `assets/constants.js`: `variantChange`, `quantityUpdate`, `cartUpdate`, `cartError`.
- Guarda el archivo JS en `assets/` y cárgalo con `defer="defer"` desde la sección o snippet.

### CSS
- Archivos por componente: `component-nombre.css`, `section-nombre.css`.
- Usa variables CSS del tema (definidas en `layout/theme.liquid`): `--color-background`, `--color-foreground`, `--buttons-radius`, `--font-body-family`, etc.
- Mobile-first: escribe los estilos base para móvil y usa `@media screen and (min-width: 750px)` para tablet/desktop.
- Respeta `@media (prefers-reduced-motion: reduce)` desactivando transiciones y animaciones.
- No uses `!important` salvo para sobrescribir estilos de apps de terceros.

---

## Consumo de datos de Shopify

### Liquid (server-side)

| Objeto | Uso típico |
|--------|-----------|
| `product` | Disponible en `sections/main-product.liquid` y en templates de producto |
| `product.selected_or_first_available_variant` | Variante activa con precio, inventario, SKU |
| `collection.products` | Listado en colecciones |
| `cart` | Carrito actual (ítems, total, moneda) |
| `shop` | Nombre, moneda, políticas |
| `settings` | Config global del tema (`config/settings_data.json`) |
| `section.settings` | Config de la sección actual |
| `block.settings` | Config del bloque actual |

**Metafields** (si están definidos en el admin):
```liquid
{{ product.metafields.namespace.key }}
{{ product.metafields.reviews.rating.value.rating }}
```

### Ajax API (client-side)

**Cart API** — base URL: `/cart`
```js
// Agregar al carrito
fetch('/cart/add.js', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id: variantId, quantity: 1 })
});

// Obtener carrito
fetch('/cart.js').then(r => r.json());

// Actualizar cantidad
fetch('/cart/change.js', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id: variantId, quantity: newQty })
});
```

**Product recommendations**:
```js
fetch(`${routes.product_recommendations_url}?section_id=${sectionId}&product_id=${productId}&limit=4`)
```

**Predictive search**:
```js
fetch(`${routes.predictive_search_url}?q=${query}&resources[type]=product&resources[limit]=5&section_id=predictive-search`)
```

**Section rendering API** — re-renderiza una sección completa:
```js
fetch(`${window.location.pathname}?section_id=cart-drawer`)
  .then(r => r.text())
  .then(html => { /* reemplaza el DOM */ });
```

---

## Integración WhatsApp

El flujo actual reemplaza el checkout estándar.

**Snippet**: `snippets/whatsapp-order-button.liquid`  
**JS**: `assets/whatsapp-order.js` (Custom Element `<whatsapp-order-button>`)

### Cómo funciona
1. El snippet genera el HTML con `data-*` attributes: `data-phone`, `data-product-title`, `data-variant-id`, `data-variant-title`, `data-variant-price`, `data-has-variants`, `data-section-id`.
2. El Custom Element escucha cambios de variante vía PubSub (`PUB_SUB_EVENTS.variantChange`) y cambios de cantidad vía eventos `input`/`change` en `.quantity__input`.
3. Al hacer click, construye la URL `https://wa.me/{phone}?text={mensaje_encoded}`.
4. El mensaje incluye: nombre del producto, presentación, cantidad, precio unitario y URL del producto.

### Para cambiar el teléfono
En `sections/main-product.liquid:499`:
```liquid
{%- render 'whatsapp-order-button', block: block, product: product, section_id: section.id, phone: 'NUEVO_NUMERO' -%}
```

### Para cambiar el mensaje
Edita el método `buildMessage(quantity)` en `assets/whatsapp-order.js:124`.

---

## Creación de secciones nuevas

### Checklist
1. Crea `sections/nombre-seccion.liquid`.
2. Incluye CSS y JS necesarios al inicio.
3. Escribe el HTML usando clases del tema cuando corresponda (`page-width`, `grid`, `grid__item`, `button`).
4. Cierra con el bloque `{% schema %}`.
5. Si la sección necesita JS: crea `assets/nombre-seccion.js` como Custom Element.
6. Si necesita CSS dedicado: crea `assets/section-nombre-seccion.css`.
7. Agrega la sección a un template JSON o al editor para probarla.

### Schema mínimo de sección
```json
{% schema %}
{
  "name": "Nombre de sección",
  "tag": "section",
  "class": "section",
  "settings": [
    { "type": "color_scheme", "id": "color_scheme", "label": "Combinación de colores", "default": "scheme-1" },
    { "type": "range", "id": "padding_top", "min": 0, "max": 100, "step": 4, "default": 36, "label": "Padding superior" },
    { "type": "range", "id": "padding_bottom", "min": 0, "max": 100, "step": 4, "default": 36, "label": "Padding inferior" }
  ],
  "blocks": [],
  "presets": [
    { "name": "Nombre de sección" }
  ]
}
{% endschema %}
```

---

## Secciones y snippets personalizados existentes

| Archivo | Descripción |
|---------|-------------|
| `sections/banner-sliders.liquid` | Slider de banners con imagen desktop/mobile y link. Autorotación configurable. |
| `sections/tpt-breadcrumb.liquid` | Breadcrumb con colores y estilos configurables. |
| `sections/test-section.liquid` | Sección de pruebas, no usar en producción. |
| `snippets/whatsapp-order-button.liquid` | Botón principal de orden por WhatsApp. |
| `snippets/tpt-section-header.liquid` | Header reutilizable de sección. |
| `snippets/tpt-section-footer.liquid` | Footer reutilizable de sección. |
| `snippets/tpt-section-setting.liquid` | Configuraciones comunes para secciones. |

---

## Mejoras de UI — guías

- **Animaciones de entrada**: usa la clase `scroll-trigger animate--slide-in` en el contenedor (requiere `settings.animations_reveal_on_scroll` activo).
- **Iconos inline**: `{{- 'icon-nombre.svg' | inline_asset_content -}}` evita peticiones extra. Disponibles en `assets/icon-*.svg`.
- **Loading spinner**: `{% render 'loading-spinner' %}`.
- **Accesibilidad**: usa `aria-label`, `role`, `aria-live="polite"` en elementos dinámicos. Nunca omitas texto alternativo.
- **Responsive images**: siempre usa `image_url: width: N` y el atributo `loading="lazy"` salvo en imágenes above-the-fold (usa `loading="eager"` + `fetchpriority="high"`).

---

## Convenciones de código

- **Sin comentarios obvios**: solo comenta el "por qué", no el "qué". Usa comentarios Liquid `{% comment %}` para desactivar bloques temporalmente.
- **Naming**: clases CSS en kebab-case. Variables Liquid en snake_case. Clases JS en PascalCase.
- **Sin dependencias externas**: no agregues npm packages, CDN de terceros ni librerías JS al storefront.
- **Sin inline styles** salvo los generados por Liquid (ej. padding dinámico por `section.id`).
- Prioriza editar archivos existentes sobre crear nuevos.

---

## Despliegue

El tema se gestiona con **Shopify CLI**:
```bash
shopify theme push          # sube cambios al tema activo
shopify theme dev           # servidor de desarrollo con hot-reload
shopify theme check         # valida Liquid (equivale a pnpm theme-check)
```

No hagas `theme push` sin confirmación explícita del usuario.
