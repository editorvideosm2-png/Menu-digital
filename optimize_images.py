#!/usr/bin/env python3
"""
Optimiza imágenes para El Asador J"A.
Convierte PNG/JPEG a WebP en dos tamaños: miniatura (480px) y grande (1000px).

Uso:
  pip install Pillow
  python optimize_images.py

Coloca las fotos originales en ../menu_el_asador_ja/ y el logo en ../imagenes/logo.jpeg
Los resultados van a img/platos/, img/logo.webp e img/fondo.webp
Si agregas un plato nuevo, copia su PNG a la carpeta origen y vuelve a correr este script.
"""
from PIL import Image
from pathlib import Path

BASE = Path(__file__).resolve().parent
ORIG_PLATOS = BASE.parent / "menu_el_asador_ja"
ORIG_LOGO = BASE.parent / "imagenes" / "logo.jpeg"
OUT_PLATOS = BASE / "img" / "platos"
OUT_IMG = BASE / "img"
OUT_PLATOS.mkdir(parents=True, exist_ok=True)
OUT_IMG.mkdir(parents=True, exist_ok=True)


def convertir(src: Path, destino: Path, ancho_max: int, calidad: int = 78):
    img = Image.open(src).convert("RGB")
    if img.width > ancho_max:
        alto = int(img.height * ancho_max / img.width)
        img = img.resize((ancho_max, alto), Image.LANCZOS)
    img.save(destino, "WEBP", quality=calidad, method=6)
    kb = destino.stat().st_size // 1024
    print(f"  {destino.name} -> {img.width}x{img.height} ({kb} KB)")


def main():
    print("=== Platos ===")
    if not ORIG_PLATOS.exists():
        print(f"ERROR: no existe {ORIG_PLATOS}")
        return
    for src in sorted(ORIG_PLATOS.rglob("*.png")):
        name = src.name
        if name.startswith("00_"):
            continue  # fondo se procesa aparte
        # si viene de la subcarpeta porciones_bebidas_cervezas_el_asador_ja, normaliza nombres
        mapping = {
            "01_papa_frita.png": "25_papa_frita.png",
            "02_papa_cocinada.png": "26_papa_cocinada.png",
            "03_choclo.png": "27_choclo.png",
            "04_consome.png": "28_consome.png",
            "05_embutido.png": "29_embutido.png",
            "06_bebida_200ml.png": "30_bebida_200ml.png",
            "07_bebida_300ml.png": "31_bebida_300ml.png",
            "08_bebida_1_35l.png": "32_bebida_1-35l.png",
            "09_bebida_3l.png": "33_bebida_3l.png",
            "10_vaso_jugo_o_quaker.png": "34_quaker_jugo_vaso.png",
            "11_jarra_jugo_o_quaker.png": "35_quaker_jugo_jarra.png",
            "12_club_850ml.png": "36_cerveza_club_850ml.png",
            "13_club_330ml.png": "37_cerveza_club_330ml.png",
            "14_pilsener_litro.png": "38_cerveza_pilsener_litro.png",
            "15_heineken_330ml.png": "39_cerveza_heineken_330ml.png",
            "16_heineken_600ml.png": "40_cerveza_heineken_600ml.png",
            "17_corona_355ml.png": "41_cerveza_corona_355ml.png",
        }
        if src.parent.name == "porciones_bebidas_cervezas_el_asador_ja":
            name = mapping.get(name, name)
        base = Path(name).stem  # ej: 01_especial_de_pollo
        print(f"{src.name} -> {name}")
        convertir(src, OUT_PLATOS / f"{base}.webp", 1000, 80)
        convertir(src, OUT_PLATOS / f"{base}-thumb.webp", 480, 75)

    print("\n=== Fondo ===")
    fondo = ORIG_PLATOS / "00_fondo_menu_digital_9x16.png"
    if fondo.exists():
        convertir(fondo, OUT_IMG / "fondo.webp", 1080, 70)

    print("\n=== Logo ===")
    if ORIG_LOGO.exists():
        convertir(ORIG_LOGO, OUT_IMG / "logo.webp", 512, 80)
        # Iconos PWA desde el logo
        for size in (72, 96, 128, 144, 192, 256, 384, 512):
            img = Image.open(ORIG_LOGO).convert("RGB")
            img.thumbnail((size, size), Image.LANCZOS)
            # Fondo negro para que no se vea deformado
            lienzo = Image.new("RGB", (size, size), (13, 9, 7))
            x = (size - img.width) // 2
            y = (size - img.height) // 2
            lienzo.paste(img, (x, y))
            destino = BASE / "icons" / f"icon-{size}.png"
            destino.parent.mkdir(parents=True, exist_ok=True)
            lienzo.save(destino, "PNG", optimize=True)
            print(f"  icons/icon-{size}.png")
        # Favicon 32 y apple-touch 180
        for size, name in ((32, "favicon-32.png"), (180, "apple-touch-icon.png")):
            img = Image.open(ORIG_LOGO).convert("RGB")
            img.thumbnail((size, size), Image.LANCZOS)
            lienzo = Image.new("RGB", (size, size), (13, 9, 7))
            lienzo.paste(img, ((size - img.width) // 2, (size - img.height) // 2))
            lienzo.save(BASE / "icons" / name, "PNG", optimize=True)
            print(f"  icons/{name}")

    print("\nListo. Revisa el tamaño: cada miniatura debería pesar < 60 KB.")


if __name__ == "__main__":
    main()
