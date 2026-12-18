# El Asador J"A — Menú Digital

Menú web móvil para mostrar con código QR en las mesas y compartir por WhatsApp.
Sitio estático puro (HTML + CSS + JavaScript), sin frameworks ni backend:
listo para subir tal cual a **Vercel**.

## Estructura del proyecto

```
menu-el-asador-ja/
├── index.html              ← página principal
├── css/styles.css          ← estilos
├── js/
│   ├── config.js           ← ⭐ número de WhatsApp, horario, dirección, redes
│   └── app.js              ← lógica (modal, carrito, buscador, scrollspy)
├── data/menu.json          ← ⭐ TODOS los platos, precios y descripciones
├── img/
│   ├── logo.webp
│   ├── fondo.webp
│   └── platos/*.webp       ← fotos optimizadas (miniatura + grande)
├── icons/                  ← iconos PWA generados desde el logo
├── manifest.webmanifest    ← permite "instalar" el menú en el celular
├── sw.js                   ← caché offline básico
├── optimize_images.py      ← script para optimizar fotos nuevas
└── README.md               ← este archivo
```

## Cómo probar en tu computadora

El menú carga los datos desde `data/menu.json`, por lo que **no** basta abrir
`index.html` con doble clic (el navegador bloquea la lectura de archivos
locales). Usa un servidor local:

```bash
# Dentro de la carpeta menu-el-asador-ja/
python -m http.server 8000
```

Luego abre `http://localhost:8000` en el navegador. En VS Code también puedes
usar la extensión **Live Server** ("Go Live").

## Cómo editar precios y platos (`data/menu.json`)

Todo el contenido sale de este archivo. Para cambiar un precio, abre
`data/menu.json` y edita el número, por ejemplo:

```json
{
  "id": "especial-pollo",
  "categoria": "especiales",
  "nombre": "Especial de Pollo",
  "descripcion": "Papa frita · Ensalada · Filete de pollo",
  "precio": 4.00,
  "imagen": "img/platos/01_especial_de_pollo.webp",
  "imagen_thumb": "img/platos/01_especial_de_pollo-thumb.webp",
  "etiquetas": [],
  "disponible": true
}
```

- **`precio`**: número en USD (ej. `5.50`). Si lo dejas en `null`, el plato
  **no se muestra** (ideal para Porciones/Bebidas mientras defines precios).
- **`disponible: false`**: el plato se ve marcado como **AGOTADO**.
- **`etiquetas`**: textos como `"Más pedido"` o `"Para compartir"`; déjalo en
  `[]` para no mostrar ninguno.
- **`imagen_detalle`** (opcional): segunda foto que aparece en el detalle
  (hoy solo la usan las Alitas: la foto de las 4 salsas).
- Las **categorías vacías se ocultan solas**: por eso "Porciones" y "Bebidas"
  todavía no aparecen. Cuando agregues ítems con precio, aparecerán
  automáticamente en la barra superior.

> Al guardar cambios en Vercel, vuelve a desplegar (ver "Publicar" abajo).

## Cómo cambiar el WhatsApp y los datos del local (`js/config.js`)

Abre `js/config.js` — es el **único lugar** que debes tocar:

```js
WHATSAPP_NUMBER: "593XXXXXXXXX",   // ← TODO: número real, sin "+" ni espacios.
                                  //    593 = Ecuador. Ej: "593991234567"
HORARIO: "TODO: Lun a Dom · 11:00 – 22:00",
DIRECCION: "TODO: dirección del local",
MAPS_URL: "https://maps.google.com/?q=TODO",
CARRITO_ACTIVO: true,             // false = oculta el carrito de pedidos
INSTAGRAM_URL: "",                // déjalo vacío para ocultar el botón
```

El botón flotante, el botón de cada plato y el envío del carrito usan todos
este mismo número.

## Publicar en Vercel (paso a paso)

### Opción A — Arrastrar la carpeta (la más rápida, sin GitHub)

1. Entra a [vercel.com](https://vercel.com) y crea una cuenta gratis.
2. En el panel, pulsa **Add New → Project**.
3. Arrastra la carpeta `menu-el-asador-ja` (o su ZIP) a la zona de subida.
4. Vercel detecta un sitio estático: deja los valores por defecto
   (**Framework Preset: Other**, sin comando de build) y pulsa **Deploy**.
5. En 1 minuto tendrás tu URL, algo como `menu-el-asador-ja.vercel.app`.
   Puedes cambiar el nombre del proyecto (menú *Settings → General*) para que
   la URL quede más corta, ej. `asador-ja-menu.vercel.app`.

### Opción B — Desde GitHub

1. Sube la carpeta `menu-el-asador-ja` a un repositorio en GitHub.
2. En Vercel: **Add New → Project** e importa ese repositorio.
3. Deploy, y cada vez que hagas `push` Vercel actualizará el sitio solo.

### Opción C — Con la CLI de Vercel

```bash
npm i -g vercel
cd menu-el-asador-ja
vercel
```

### Actualizar el menú ya publicado

- **Opción A (arrastre):** vuelve a subir la carpeta como un proyecto nuevo y
  reemplaza el anterior, o usa `vercel --prod` desde la carpeta.
- **Opción B (GitHub):** edita el archivo en GitHub y haz commit; el sitio se
  actualiza solo en ~1 minuto. Es la opción recomendada a largo plazo.

## Generar el código QR para las mesas

1. Una vez desplegado, copia la URL final (ej.
   `https://asador-ja-menu.vercel.app`).
2. Genera el QR gratis en [qr-code-generator.com](https://www.qr-code-generator.com)
   o [goqr.me](https://goqr.me): pega la URL, elige **alta resolución (PNG)** y
   descarga. Si quieres el logo en el centro, usa la función "logo" de esas
   herramientas manteniendo el contraste (código oscuro sobre fondo claro).
3. **Tamaños sugeridos de impresión:**
   - Mesa (hoja plastificada o acrílico): **6 × 6 cm** mínimo, 8 × 8 cm cómodo.
   - Servilletero o sobre mesa: 5 × 5 cm.
   - Entrada/ventana (visible desde lejos): 15 cm o más.
4. Imprime con buen contraste y área blanca de margen alrededor del código.
5. **Prueba siempre** el QR impreso con dos celulares distintos antes de
   repartirlo: debe abrir el menú en menos de 2 segundos y verse bien con los
   datos móviles.

> Consejo: imprime también un QR pequeño en el empaque para llevar y en los
> estados de WhatsApp (Perfil → compartir). El mismo link sirve para todo.

## Agregar un plato nuevo con foto

1. Pon la foto original (PNG/JPG, ideal 1152×864) en la carpeta
   `../menu_el_asador_ja/` con un nombre como `25_mi_nuevo_plato.png`.
2. Desde esta carpeta ejecuta:

   ```bash
   pip install Pillow
   python optimize_images.py
   ```

   Esto genera automáticamente `img/platos/25_mi_nuevo_plato.webp` (grande) y
   `…-thumb.webp` (miniatura < 60 KB).
3. Agrega el plato en `data/menu.json` copiando un bloque existente y
   cambiando `id`, `nombre`, `descripcion`, `precio` e imágenes.
4. Vuelve a desplegar.

## Rendimiento

- Cada miniatura pesa ~21–28 KB (WebP 480 px); la foto grande del detalle
  ~100 KB y solo se descarga al tocar un plato.
- Fondo: 49 KB · Logo: 40 KB. Carga diferida (`loading="lazy"`) en todas las
  fotos del menú.
- El service worker guarda una copia para que el menú abra aunque la señal
  falle dentro del local (sube la versión en `sw.js` si cambias CSS/JS).

## Datos pendientes de completar ⚠️

Reemplaza estos valores antes de imprimir los QR:

- [ ] **Número de WhatsApp** real en `js/config.js` (`WHATSAPP_NUMBER`).
- [ ] **Horario** del local.
- [ ] **Dirección** y enlace real de **Google Maps**.
- [ ] **Redes sociales** (Instagram / Facebook / TikTok), si aplica.
- [ ] **Porciones**: listado completo con precios (papa frita, papa cocinada,
      choclo, consomé, embutidos…) — hoy la sección está vacía y oculta.
- [ ] **Bebidas**: listado completo con precios y presentaciones
      (200 ml, 300 ml, 1.35 L, 3 L…) — hoy la sección está vacía y oculta.
- [ ] Aclarar qué es el **"botón"** en la Parrillada Familiar (¿botón de la
      camisa? ¿un embutido? ¿una bebida?). Hoy se muestra tal cual dice el
      menú físico ("1 botón").
