#!/usr/bin/env python3
"""
Genera el código QR del menú para imprimir en las mesas.

Uso:
  pip install segno Pillow
  python generate_qr.py

Si cambias la URL de Vercel, edita URL_MENU abajo y vuelve a correrlo.
Salidas:
  qr-menu.png          -> solo el QR (para pegar en mesas)
  qr-poster-mesas.png  -> póster con título "El Asador J\"A" (listo para imprimir)
"""
import segno
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

URL_MENU = "https://menu-digital-eight-sigma.vercel.app/"

BASE = Path(__file__).resolve().parent
SALIDA_QR = BASE / "qr-menu.png"
SALIDA_POSTER = BASE / "qr-poster-mesas.png"

# Colores de marca: módulos marrón oscuro sobre crema (buen contraste al escanear)
OSCURO = "#1a110d"
CLARO = "#fff7ee"


def hacer_qr() -> Image.Image:
    codigo = segno.make(URL_MENU, error="m")
    ruta_temp = BASE / "_qr_temp.png"
    codigo.save(str(ruta_temp), scale=24, border=4, dark=OSCURO, light=CLARO)
    img = Image.open(ruta_temp).convert("RGB")
    ruta_temp.unlink()
    return img


def fuente(size: int, negrita: bool = True):
    nombre = "arialbd.ttf" if negrita else "arial.ttf"
    ruta = Path("C:/Windows/Fonts") / nombre
    try:
        return ImageFont.truetype(str(ruta), size)
    except Exception:
        return ImageFont.load_default()


def hacer_poster(qr: Image.Image) -> Image.Image:
    ancho, alto = 1240, 1754  # proporción A4
    poster = Image.new("RGB", (ancho, alto), CLARO)
    dibujo = ImageDraw.Draw(poster)

    # Franja superior oscura con el nombre
    dibujo.rectangle([0, 0, ancho, 330], fill="#0d0907")
    titulo = 'EL ASADOR J"A'
    f_titulo = fuente(92)
    caja = dibujo.textbbox((0, 0), titulo, font=f_titulo)
    dibujo.text(((ancho - (caja[2] - caja[0])) // 2, 88), titulo, font=f_titulo, fill="#fff7ee")

    subtitulo = "Parrilladas y Menestras"
    f_sub = fuente(52, negrita=False)
    caja = dibujo.textbbox((0, 0), subtitulo, font=f_sub)
    dibujo.text(((ancho - (caja[2] - caja[0])) // 2, 210), subtitulo, font=f_sub, fill="#ffb02e")

    # QR centrado
    qr_size = 880
    qr_redimensionado = qr.resize((qr_size, qr_size), Image.NEAREST)
    x = (ancho - qr_size) // 2
    poster.paste(qr_redimensionado, (x, 400))

    # Texto inferior
    texto1 = "Escanea el código QR"
    texto2 = "y mira nuestro menú"
    f_texto = fuente(64)
    y = 1340
    for linea in (texto1, texto2):
        caja = dibujo.textbbox((0, 0), linea, font=f_texto)
        dibujo.text(((ancho - (caja[2] - caja[0])) // 2, y), linea, font=f_texto, fill="#1a110d")
        y += 86

    return poster


def main():
    qr = hacer_qr()
    # QR solo: ~1100 px de lado, ideal para imprimir a 6-8 cm
    qr.save(SALIDA_QR, "PNG", optimize=True)
    print(f"OK {SALIDA_QR.name} -> {qr.width}x{qr.height} (apunta a {URL_MENU})")

    poster = hacer_poster(qr)
    poster.save(SALIDA_POSTER, "PNG", optimize=True)
    print(f"OK {SALIDA_POSTER.name} -> {poster.width}x{poster.height} (A4)")


if __name__ == "__main__":
    main()
