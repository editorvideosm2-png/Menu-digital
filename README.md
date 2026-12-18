# El Asador J"A - Men? Digital

Men? web m?vil para mostrar con c?digo QR en las mesas y compartir por WhatsApp.
Sitio est?tico puro (HTML + CSS + JavaScript), sin frameworks ni backend.

## Estructura

```
menu-el-asador-ja/
??? index.html
??? css/styles.css
??? js/config.js          <- WhatsApp, horario, direcci?n, redes, leyenda alcohol, carrito
??? js/app.js
??? data/menu.json        <- TODOS los platos, precios, categor?as/subsecciones
??? img/platos/*.webp     <- 41 platos (grande + thumb)
??? img/logo.webp / img/fondo.webp
??? icons/                <- iconos PWA
??? manifest.webmanifest
??? sw.js
??? optimize_images.py
??? README.md
```

## Probar en tu computadora

El men? carga `data/menu.json`, as? que no basta con doble clic en `index.html`.
Usa un servidor local:

```bash
cd menu-el-asador-ja
python -m http.server 8000
```

Abre `http://localhost:8000` (o usa VS Code "Live Server").

## Editar precios / platos (`data/menu.json`)

Todo el contenido sale de este archivo.

- `precio`: n?mero en USD (ej. `5.50`). Si es `null`, el ?tem **no se muestra**.
- `disponible: false` + precio num?rico: se muestra como **AGOTADO**.
- `disponible: false` + `precio: null`: **oculto** (no aparece "$0.00" ni "-").
- `descripcion: ""`: se muestra en tarjeta compacta (sin hueco de texto).
- `grupo`: prefijo para WhatsApp (ej. "Quaker y Jugo Natural - Vaso").
- `subseccion`: agrupa dentro de una categor?a (Bebidas / Quaker y Jugo Natural / Cervezas).
- `imagen_detalle` (opcional): segunda foto en el modal (ej. Alitas).

### Poner precio a Club 330 ml y Heineken 330 ml (para que aparezcan)

En `data/menu.json` busca estos ids y cambia `precio` y `disponible`:

```json
{ "id": "cerveza-club-330ml", "precio": 2.50, "disponible": true, ... }
{ "id": "cerveza-heineken-330ml", "precio": 2.50, "disponible": true, ... }
```

(Usa el precio real; al guardar y recargar ya se muestran en Cervezas.)

## Cambiar WhatsApp / datos del local (`js/config.js`)

Edita solo `js/config.js`:

- `WHATSAPP_NUMBER`: formato internacional sin "+" ni espacios. Ej. Ecuador `593969880807`.
- `HORARIO`, `DIRECCION`, `MAPS_URL`, `TELEFONO`.
- `INSTAGRAM_URL` / `FACEBOOK_URL` / `TIKTOK_URL` (vac?o = oculto).
- `LEYENDA_ALCOHOL`: texto legal al final de Cervezas.
- `CARRITO_ACTIVO`: `false` para ocultar el carrito.

## Agregar un plato nuevo con foto

1. Copia la foto original (PNG/JPG, ideal 1152x864) a `../menu_el_asador_ja/` con nombre tipo `42_nuevo_plato.png`.
2. Ejecuta:

```bash
pip install Pillow
python optimize_images.py
```

El script procesa autom?ticamente toda la carpeta (incluye 25-41 y futuros) y genera `.webp` + `-thumb.webp` en `img/platos/`.
3. Agrega el ?tem en `data/menu.json` (copia un bloque existente y ajusta campos).
4. Despliega los cambios.

## Publicar en Vercel

### Opci?n A - Arrastrar carpeta (r?pida)
1. Entra a https://vercel.com y crea cuenta.
2. **Add New -> Project** y arrastra la carpeta `menu-el-asador-ja`.
3. Framework Preset: **Other** (sin build). Deploy.
4. Obtendr?s una URL tipo `https://tu-proyecto.vercel.app`.

### Opci?n B - GitHub (recomendada)
1. Sube `menu-el-asador-ja` a un repo en GitHub.
2. En Vercel importa el repo y deploy.
3. Cada `push` actualiza el sitio autom?ticamente.

## Generar el c?digo QR

1. Copia la URL final publicada.
2. Genera el QR gratis en https://www.qr-code-generator.com o https://goqr.me (PNG alta resoluci?n).
3. Tama?o de impresi?n sugerido: mesa 6x6 cm (m?nimo) / 8x8 cm c?modo; entrada 15 cm+.
4. Imprime con buen contraste y margen blanco. Prueba el QR impreso con 2 celulares antes de repartir.

## Rendimiento

- 41 platos en WebP: thumbs ~8-33 KB, grandes ~36-119 KB (lazy-load).
- Fondo 49 KB, logo 40 KB. Carga ?til inicial baja; detalle grande se descarga al abrir el modal.
- `sw.js` cachea lo b?sico (solo http/https). Si cambias CSS/JS, sube la versi?n de cache en `sw.js`.

## Datos pendientes (completar antes de imprimir QR)

- [ ] Confirmar **n?mero WhatsApp** real (actual: 0969880807 / 593969880807).
- [ ] Confirmar **horario** real (placeholder: Lun a Dom 11:00 a 22:00).
- [ ] Agregar **direcci?n** exacta del local.
- [ ] Confirmar enlace de **Google Maps**.
- [ ] Agregar **redes sociales** (Instagram/Facebook/TikTok) si aplica.
- [ ] Precio de **Club 330 ml** (en men? f?sico aparece "-") -> poner precio y `disponible:true`.
- [ ] Precio de **Heineken 330 ml** (en men? f?sico aparece "-") -> poner precio y `disponible:true`.
- [ ] Confirmar que **1.35 L** est? bien (en men? f?sico dice "1.35 ML").
- [ ] Confirmar tipo/sabores de bebidas 200 ml, 300 ml, 1.35 L y 3 L (men? f?sico no lo especifica).
- [ ] Confirmar si Porciones deben llevar descripci?n.
- [ ] Confirmar texto exacto de la **leyenda legal de alcohol**.
- [ ] Aclarar qu? es el **"bot?n"** en la Parrillada Familiar (embutido/bebida/otro).
