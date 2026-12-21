# El Asador J"A - Menú Digital

Menú web móvil para mostrar con código QR en las mesas y compartir por WhatsApp.
Sitio estático puro (HTML + CSS + JavaScript), sin frameworks ni backend.

**Menú sin fotos:** la opción `MOSTRAR_FOTOS: false` en `js/config.js` oculta las fotos de los platos (tarjetas y detalle solo con texto). Si algún día quieres volver a mostrarlas, cambia a `true` y vuelve a desplegar; las imágenes siguen en `img/platos/`.

## Estructura

```
menu-el-asador-ja/
├── index.html
├── css/styles.css
├── js/config.js          <- WhatsApp, horario, dirección, redes, leyenda alcohol, carrito, MOSTRAR_FOTOS
├── js/app.js
├── data/menu.json        <- TODOS los platos, precios, categorías/subsecciones
├── img/platos/*.webp     <- 41 platos (grande + thumb) (no se usan si MOSTRAR_FOTOS = false)
├── img/logo.webp / img/fondo.webp
├── icons/                <- iconos PWA
├── manifest.webmanifest
├── sw.js
├── generar_pdf.py        <- genera el menú en PDF (A4, 2 páginas, sin fotos)
├── menu-el-asador-ja.pdf <- PDF del menú (también enlazado desde el botón "Descargar menú PDF")
├── optimize_images.py
└── README.md
```

## Probar en tu computadora

El menú carga `data/menu.json`, así que no basta con doble clic en `index.html`.
Usa un servidor local:

```bash
cd menu-el-asador-ja
python -m http.server 8000
```

Abre `http://localhost:8000` (o usa VS Code "Live Server").

## Editar precios / platos (`data/menu.json`)

Todo el contenido sale de este archivo.

- `precio`: número en USD (ej. `5.50`). Si es `null`, el ítem **no se muestra**.
- `disponible: false` + precio numérico: se muestra como **AGOTADO**.
- `disponible: false` + `precio: null`: **oculto** (no aparece "$0.00" ni "-").
- `descripcion: ""`: se muestra como fila compacta (sin hueco de texto).
- `grupo`: prefijo para WhatsApp (ej. "Quaker y Jugo Natural - Vaso").
- `subseccion`: agrupa dentro de una categoría (Bebidas / Quaker y Jugo Natural / Cervezas).
- `imagen_detalle` (opcional): segunda foto en el modal (solo si `MOSTRAR_FOTOS` es `true`).

### Precios de cervezas ya cargados

Todos los ítems tienen precio y están visibles. Si quieres ocultar uno, pon `precio: null`.

## Cambiar WhatsApp / datos del local (`js/config.js`)

Edita solo `js/config.js`:

- `WHATSAPP_NUMBER`: formato internacional sin "+" ni espacios. Ej. Ecuador `593969880807`.
- `HORARIO`, `DIRECCION`, `MAPS_URL`, `TELEFONO`.
- `INSTAGRAM_URL` / `FACEBOOK_URL` / `TIKTOK_URL` (vacío = oculto).
- `LEYENDA_ALCOHOL`: texto legal al final de Cervezas.
- `CARRITO_ACTIVO`: `false` para ocultar el carrito.
- `MOSTRAR_FOTOS`: `false` = menú solo texto (sin fotos de platos); `true` = con fotos.

## Generar el menú en PDF (sin fotos)

Cada vez que cambies precios o platos en `data/menu.json`, vuelve a generar el PDF:

```bash
python generar_pdf.py
```

- Lee `data/menu.json` y `js/config.js`.
- Usa Microsoft Edge (o Chrome) en modo headless; no necesita instalar nada más.
- Genera `menu-el-asador-ja.pdf` (A4, 2 páginas) y una copia en la carpeta padre como `Menu-El-Asador-JA.pdf`.
- El botón **Descargar menú PDF** del menú web apunta a `menu-el-asador-ja.pdf`.

## Agregar un plato nuevo con foto

1. Copia la foto original (PNG/JPG, ideal 1152x864) a `../menu_el_asador_ja/` con nombre tipo `42_nuevo_plato.png`.
2. Ejecuta:

```bash
pip install Pillow
python optimize_images.py
```

El script procesa automáticamente toda la carpeta y genera `.webp` + `-thumb.webp` en `img/platos/`.
3. Agrega el ítem en `data/menu.json` (copia un bloque existente y ajusta campos).
4. Regenera el PDF con `python generar_pdf.py` y despliega los cambios.

## Publicar en Vercel

> Importante: si ya publicaste una versión anterior, vuelve a desplegar para que el menú sin fotos y el PDF queden activos en la URL del QR.

### Opción A - Arrastrar carpeta (rápida)
1. Entra a https://vercel.com y crea cuenta.
2. **Add New -> Project** y arrastra la carpeta `menu-el-asador-ja`.
3. Framework Preset: **Other** (sin build). Deploy.
4. Obtendrás una URL tipo `https://tu-proyecto.vercel.app`.

### Opción B - GitHub (recomendada)
1. Sube `menu-el-asador-ja` a un repo en GitHub.
2. En Vercel importa el repo y deploy.
3. Cada `push` actualiza el sitio automáticamente.

## Generar el código QR

1. Copia la URL final publicada.
2. Genera el QR gratis en https://www.qr-code-generator.com o https://goqr.me (PNG alta resolución). También puedes usar `python generate_qr.py` (edita `URL_MENU`).
3. Tamaño de impresión sugerido: mesa 6x6 cm (mínimo) / 8x8 cm cómodo; entrada 15 cm+.
4. Imprime con buen contraste y margen blanco. Prueba el QR impreso con 2 celulares antes de repartir.

## Rendimiento

- Con `MOSTRAR_FOTOS: false` las tarjetas no descargan las fotos de los platos: la carga es todavía más rápida.
- Las 41 imágenes siguen optimizadas en `img/platos/` (WebP, thumbs ~8-33 KB) por si se reactivan.
- Fondo 49 KB, logo 40 KB. `sw.js` cachea lo básico (solo http/https). Si cambias CSS/JS, sube la versión de caché en `sw.js`.

## Datos pendientes (completar antes de imprimir QR)

- [ ] Confirmar **número WhatsApp** real (actual: 0969880807 / 593969880807).
- [ ] Confirmar **horario** real (placeholder: Lun a Dom 11:00 a 22:00).
- [ ] Agregar **dirección** exacta del local.
- [ ] Confirmar enlace de **Google Maps**.
- [ ] Agregar **redes sociales** (Instagram/Facebook/TikTok) si aplica.
- [ ] Confirmar que **1.35 L** está bien (en menú físico dice "1.35 ML").
- [ ] Confirmar tipo/sabores de bebidas 200 ml, 300 ml, 1.35 L y 3 L (menú físico no lo especifica).
- [ ] Confirmar si Porciones deben llevar descripción.
- [ ] Confirmar texto exacto de la **leyenda legal de alcohol**.
- [ ] Aclarar qué es el **"botón"** en la Parrillada Familiar (embutido/bebida/otro).
