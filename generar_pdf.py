#!/usr/bin/env python3
"""
Genera el menú de El Asador J"A en PDF (A4, 2 páginas, sin fotos de platos).

Uso:
  python generar_pdf.py

Lee data/menu.json y js/config.js, arma un HTML listo para imprimir y lo
convierte a PDF con Microsoft Edge (modo headless).
Salida: menu-el-asador-ja.pdf
"""
import base64
import html
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent
MENU_JSON = BASE / "data" / "menu.json"
CONFIG_JS = BASE / "js" / "config.js"
LOGO = BASE / "img" / "logo.webp"
QR = next((p for p in (BASE / "qr-menu.png", BASE.parent / "qr-menu.png") if p.exists()), BASE / "qr-menu.png")
HTML_SALIDA = BASE / "_menu_pdf.html"
PDF_SALIDA = BASE / "menu-el-asador-ja.pdf"


def leer_config():
    texto = CONFIG_JS.read_text(encoding="utf-8")
    cfg = {}
    for clave in (
        "WHATSAPP_NUMBER", "NOMBRE", "SUBTITULO", "HORARIO", "DIRECCION",
        "TELEFONO", "MAPS_URL", "LEYENDA_ALCOHOL"
    ):
        m = re.search(r'^\s*' + clave + r'\s*:\s*"((?:[^"\\]|\\.)*)"', texto, re.M)
        if m:
            cfg[clave] = m.group(1).replace('\\"', '"')
    return cfg


def money(valor):
    return "$" + format(float(valor), ".2f")


def esc(texto):
    return html.escape(str(texto or ""), quote=True)


def formato_tel(tel):
    d = re.sub(r"\D", "", str(tel or ""))
    if len(d) == 10:
        return d[:3] + " " + d[3:6] + " " + d[6:]
    if len(d) == 7:
        return d[:3] + " " + d[3:]
    return str(tel or "")


def data_uri(ruta, mime):
    if not ruta.exists():
        return ""
    return "data:" + mime + ";base64," + base64.b64encode(ruta.read_bytes()).decode("ascii")


def item_html(plato, compacto=False):
    etiquetas = "".join(
        '<span class="badge">' + esc(e) + "</span>" for e in (plato.get("etiquetas") or [])
    )
    desc = plato.get("descripcion") or ""
    nombre = plato.get("nombre") or ""
    clases = "item" + (" item-compacto" if compacto else "")
    salida = [
        '<div class="' + clases + '">',
        '<div class="item-top">',
        '<span class="item-name">' + esc(nombre) + etiquetas + "</span>",
        '<span class="item-price">' + money(plato["precio"]) + "</span>",
        "</div>",
    ]
    if desc:
        salida.append('<div class="item-desc">' + esc(desc) + "</div>")
    salida.append("</div>")
    return "".join(salida)


def seccion_html(cat, visibles, cfg):
    platos = [p for p in visibles if p.get("categoria") == cat["id"]]
    if not platos:
        return ""
    partes = [
        '<section class="sec">',
        '<div class="sec-head"><h2>' + esc(cat["nombre"]) + '</h2><span class="sec-line"></span></div>',
    ]
    if cat.get("descripcion"):
        partes.append('<p class="sec-desc">' + esc(cat["descripcion"]) + "</p>")
    partes.append('<div class="items">')

    subs = cat.get("subsecciones") or []
    if subs:
        for sub in subs:
            platos_sub = [p for p in platos if (p.get("subseccion") or p.get("categoria")) == sub["id"]]
            if not platos_sub:
                continue
            partes.append('<h3 class="sub-titulo">' + esc(sub["nombre"]) + "</h3>")
            for p in platos_sub:
                partes.append(item_html(p, compacto=not p.get("descripcion")))
            if sub["id"] == "cervezas" and cfg.get("LEYENDA_ALCOHOL"):
                partes.append('<p class="nota-legal">' + esc(cfg["LEYENDA_ALCOHOL"]) + "</p>")
    else:
        for p in platos:
            partes.append(item_html(p, compacto=not p.get("descripcion")))

    partes.append("</div></section>")
    return "\n".join(partes)


def construir_html(data, cfg):
    visibles = [p for p in data.get("platos", []) if p.get("precio") is not None]
    categorias = {c["id"]: c for c in data.get("categorias", [])}

    def col(cat_id):
        cat = categorias.get(cat_id)
        return seccion_html(cat, visibles, cfg) if cat else ""

    # Reparto fijo en 2 páginas y 2 columnas (A4 vertical)
    pag1_col1 = "\n".join(col(c) for c in ("especiales", "parrilladas"))
    pag1_col2 = "\n".join(col(c) for c in ("menestras", "mixtos"))
    pag2_col1 = "\n".join(col(c) for c in ("pinchos", "porciones"))
    pag2_col2 = col("bebidas")

    nombre = cfg.get("NOMBRE", 'El Asador J"A')
    subtitulo = cfg.get("SUBTITULO", "Parrilladas y Menestras")
    horario = cfg.get("HORARIO", "")
    direccion = cfg.get("DIRECCION", "")
    telefono = formato_tel(cfg.get("TELEFONO", ""))
    logo_uri = data_uri(LOGO, "image/webp")
    qr_uri = data_uri(QR, "image/png")

    # Título con la parte J"A resaltada en naranja
    titulo_html = esc(nombre).replace("J&quot;A", '<span class="fire">J"A</span>')

    meta_partes = []
    if telefono:
        meta_partes.append("WhatsApp / Tel: " + esc(telefono))
    if horario:
        meta_partes.append(esc(horario))
    if direccion:
        meta_partes.append(esc(direccion))
    meta_html = " &nbsp;·&nbsp; ".join(meta_partes)

    logo_html = '<img class="logo" src="' + logo_uri + '" alt="Logo">' if logo_uri else ""
    cta_info = []
    if horario:
        cta_info.append('<div><strong>Horario</strong><br>' + esc(horario) + "</div>")
    if direccion:
        cta_info.append('<div><strong>Dirección</strong><br>' + esc(direccion) + "</div>")
    cta_html = ""
    if qr_uri or telefono or cta_info:
        cta_html = (
            '<div class="cta">'
            + ('<img class="cta-qr" src="' + qr_uri + '" alt="QR menú digital">' if qr_uri else "")
            + '<div class="cta-txt">'
            + '<div class="cta-title">Pide por WhatsApp' + (" · " + esc(telefono) if telefono else "") + "</div>"
            + '<div class="cta-sub">Escanea el código QR para ver el menú digital actualizado y hacer tu pedido.</div>'
            + "</div>"
            + ('<div class="cta-info">' + "".join(cta_info) + "</div>" if cta_info else "")
            + "</div>"
        )

    css = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fbf3e8; }
body {
  font-family: "Segoe UI", Arial, sans-serif;
  color: #2a170f;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.page {
  width: 210mm; height: 297mm;
  padding: 10mm 11mm 9mm;
  background:
    radial-gradient(120mm 60mm at 100% 0%, rgba(255, 122, 26, .07), transparent 70%),
    radial-gradient(120mm 60mm at 0% 100%, rgba(226, 53, 43, .05), transparent 70%),
    #fbf3e8;
  display: flex; flex-direction: column;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
  position: relative;
}
.page:last-child { page-break-after: auto; break-after: auto; }

/* ---------- Cabecera página 1 ---------- */
.hero {
  position: relative;
  display: flex; align-items: center; gap: 7mm;
  padding: 6.5mm 8mm;
  border-radius: 4mm;
  background:
    radial-gradient(80mm 45mm at 88% 10%, rgba(255, 122, 26, .32), transparent 70%),
    linear-gradient(135deg, #100a07 0%, #1d120d 60%, #2a160d 100%);
  color: #fff7ee;
  overflow: hidden;
  box-shadow: 0 3mm 8mm rgba(26, 17, 13, .25);
}
.hero::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 1.3mm;
  background: linear-gradient(90deg, #ff7a1a, #ffb02e 45%, #e2352b);
}
.hero .logo {
  height: 33mm; width: auto; border-radius: 3mm;
  border: 0.4mm solid rgba(255, 247, 238, .18);
  box-shadow: 0 2mm 6mm rgba(0, 0, 0, .45);
}
.hero-txt { flex: 1; min-width: 0; }
.hero .eyebrow {
  font-family: Georgia, "Times New Roman", serif; font-style: italic;
  color: #ffd89a; font-size: 12.5pt; letter-spacing: .02em;
}
.hero h1 {
  font-family: "Bahnschrift", "Arial Narrow", Impact, sans-serif;
  font-weight: 700; font-size: 38pt; line-height: 1; letter-spacing: .035em;
  text-transform: uppercase; margin: 1mm 0 2.2mm;
  color: #fff7ee;
}
.hero h1 .fire { color: #ff9a2e; }
.hero .meta { font-size: 8.6pt; color: #e9d6c5; line-height: 1.45; }

/* ---------- Página 2: cabecera fina ---------- */
.top2 {
  display: flex; align-items: baseline; justify-content: space-between;
  padding-bottom: 2.5mm; margin-bottom: 5mm;
  border-bottom: 0.5mm solid #e7d3bd;
}
.top2 .marca {
  font-family: "Bahnschrift", "Arial Narrow", Impact, sans-serif;
  font-weight: 700; font-size: 17pt; letter-spacing: .05em; color: #2a170f;
}
.top2 .marca span { color: #e2621c; }
.top2 .sub {
  font-family: Georgia, serif; font-style: italic; font-size: 10pt; color: #7a5b43;
}

/* ---------- Columnas ---------- */
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; flex: 1; align-content: start; }
.col { min-width: 0; }

/* ---------- Secciones ---------- */
.sec { margin-bottom: 5.6mm; break-inside: avoid; }
.sec-head { display: flex; align-items: center; gap: 3mm; }
.sec-head h2 {
  font-family: "Bahnschrift", "Arial Narrow", Impact, sans-serif;
  font-weight: 700; font-size: 16pt; letter-spacing: .07em; text-transform: uppercase;
  color: #2a170f; white-space: nowrap;
}
.sec-line {
  flex: 1; height: 0.8mm; border-radius: 1mm;
  background: linear-gradient(90deg, #e2352b, #ff7a1a 55%, rgba(255, 122, 26, 0));
}
.sec-desc {
  font-family: Georgia, "Times New Roman", serif; font-style: italic;
  font-size: 8.8pt; color: #8a6242; margin: 1mm 0 2.2mm;
}
.sub-titulo {
  font-family: Georgia, serif; font-size: 10.5pt; font-weight: 700; color: #7a3a16;
  margin: 2.4mm 0 1.4mm; display: flex; align-items: center; gap: 2mm;
}
.sub-titulo::before {
  content: ""; width: 2mm; height: 2mm; border-radius: 50%;
  background: linear-gradient(180deg, #ffb02e, #e2352b);
  display: inline-block;
}

/* ---------- Ítems ---------- */
.item { padding: 1.5mm 0 1.7mm; border-bottom: 0.3mm dotted #dfc9b2; break-inside: avoid; }
.item:last-child { border-bottom: 0; }
.item-top { display: flex; align-items: center; justify-content: space-between; gap: 2.5mm; }
.item-name {
  font-family: Georgia, "Times New Roman", serif; font-weight: 700;
  font-size: 10.6pt; color: #24130c; line-height: 1.2;
}
.item-price {
  flex: 0 0 auto;
  font-family: "Segoe UI", Arial, sans-serif; font-weight: 700; font-size: 8.6pt;
  color: #fff7ee; background: #231309;
  padding: 0.7mm 2.8mm; border-radius: 99mm; white-space: nowrap;
}
.item-desc {
  font-size: 8.4pt; color: #6b5647; line-height: 1.38; margin-top: 0.7mm;
}
.item-compacto { padding: 1.15mm 0; }
.item-compacto .item-name { font-size: 10.2pt; }
.badge {
  display: inline-block; margin-left: 2mm; vertical-align: 1px;
  font-family: "Segoe UI", Arial, sans-serif; font-size: 6.6pt; font-weight: 700;
  letter-spacing: .03em; text-transform: uppercase;
  color: #fff7ee; background: linear-gradient(90deg, #e2621c, #f09a24);
  padding: 0.5mm 1.8mm; border-radius: 99mm;
}
.nota-legal {
  margin-top: 2.4mm; padding-left: 2.2mm; border-left: 0.7mm solid #f0a23a;
  font-size: 7.2pt; color: #8a6a52; line-height: 1.45;
}

/* ---------- Banda final: QR + WhatsApp ---------- */
.cta {
  margin-top: 5mm; padding: 4.5mm 6mm;
  display: flex; align-items: center; gap: 5.5mm;
  border-radius: 4mm; color: #fff7ee;
  background:
    radial-gradient(70mm 40mm at 92% 0%, rgba(255, 122, 26, .34), transparent 70%),
    linear-gradient(135deg, #100a07 0%, #1d120d 60%, #2a160d 100%);
  box-shadow: 0 2.5mm 7mm rgba(26, 17, 13, .22);
  break-inside: avoid;
}
.cta-qr {
  width: 27mm; height: 27mm; flex: 0 0 auto;
  border-radius: 2mm; background: #fff7ee; padding: 0.8mm;
}
.cta-txt { flex: 1; min-width: 0; }
.cta-title {
  font-family: "Bahnschrift", "Arial Narrow", Impact, sans-serif;
  font-weight: 700; font-size: 15pt; letter-spacing: .05em;
  text-transform: uppercase; color: #ffb02e;
}
.cta-sub { margin-top: 1.2mm; font-size: 8.4pt; color: #e9d6c5; line-height: 1.45; }
.cta-info {
  flex: 0 0 auto; display: flex; flex-direction: column; gap: 2mm;
  font-size: 7.8pt; color: #e9d6c5; line-height: 1.4;
  padding-left: 5mm; border-left: 0.4mm solid rgba(255, 176, 46, .4);
}
.cta-info strong { color: #ffd89a; font-size: 7.4pt; text-transform: uppercase; letter-spacing: .07em; }

/* ---------- Pie ---------- */
.pie {
  margin-top: auto; padding-top: 3.5mm; border-top: 0.5mm solid #e7d3bd;
  display: flex; align-items: center; justify-content: space-between;
  font-size: 7.8pt; color: #7a5b43;
}
.pie strong { color: #2a170f; letter-spacing: .02em; }
"""

    html_doc = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>__TITULO__ — Menú</title>
<style>__CSS__</style>
</head>
<body>

<div class="page">
  <header class="hero">
    __LOGO__
    <div class="hero-txt">
      <div class="eyebrow">__SUBTITULO__</div>
      <h1>__TITULO_HTML__</h1>
      <div class="meta">__META__</div>
    </div>
  </header>
  <div class="cols" style="margin-top:5.5mm">
    <div class="col">
__PAG1_COL1__
    </div>
    <div class="col">
__PAG1_COL2__
    </div>
  </div>
</div>

<div class="page">
  <div class="top2">
    <div class="marca">EL ASADOR <span>J"A</span></div>
    <div class="sub">__SUBTITULO__</div>
  </div>
  <div class="cols">
    <div class="col">
__PAG2_COL1__
    </div>
    <div class="col">
__PAG2_COL2__
    </div>
  </div>
__CTA__
  <div class="pie">
    <span><strong>__NOMBRE__</strong> · __SUBTITULO__</span>
    <span>Precios en USD</span>
  </div>
</div>

</body>
</html>
"""

    reemplazos = {
        "__CSS__": css,
        "__TITULO__": esc(nombre),
        "__SUBTITULO__": esc(subtitulo),
        "__TITULO_HTML__": titulo_html,
        "__META__": meta_html,
        "__LOGO__": logo_html,
        "__PAG1_COL1__": pag1_col1,
        "__PAG1_COL2__": pag1_col2,
        "__PAG2_COL1__": pag2_col1,
        "__PAG2_COL2__": pag2_col2,
        "__CTA__": cta_html,
        "__NOMBRE__": esc(nombre),
    }
    for k, v in reemplazos.items():
        html_doc = html_doc.replace(k, v)
    return html_doc


def buscar_navegador():
    candidatos = [
        Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
        Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
        Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
        Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    ]
    for c in candidatos:
        if c.exists():
            return c
    for nombre in ("msedge", "chrome", "chromium"):
        ruta = shutil.which(nombre)
        if ruta:
            return Path(ruta)
    return None


def main():
    data = json.loads(MENU_JSON.read_text(encoding="utf-8"))
    cfg = leer_config()
    HTML_SALIDA.write_text(construir_html(data, cfg), encoding="utf-8")

    navegador = buscar_navegador()
    if not navegador:
        print("ERROR: no se encontró Edge ni Chrome. Abre _menu_pdf.html e imprime a PDF (A4, márgenes ninguno).")
        return

    perfil = Path.home() / "AppData" / "Local" / "Temp" / "asador-pdf-profile"
    perfil.mkdir(parents=True, exist_ok=True)
    if PDF_SALIDA.exists():
        PDF_SALIDA.unlink()
    url = HTML_SALIDA.resolve().as_uri()
    cmd = [
        str(navegador),
        "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
        "--user-data-dir=" + str(perfil),
        "--print-to-pdf=" + str(PDF_SALIDA),
        "--no-pdf-header-footer",
        url,
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    for _ in range(60):
        if PDF_SALIDA.exists() and PDF_SALIDA.stat().st_size > 10000:
            break
        time.sleep(0.5)
    if not PDF_SALIDA.exists():
        print("ERROR: no se generó el PDF. Abre _menu_pdf.html e imprime a PDF (A4, márgenes ninguno).")
        return
    copia = BASE.parent / "Menu-El-Asador-JA.pdf"
    shutil.copyfile(PDF_SALIDA, copia)
    print("OK ", PDF_SALIDA.name, "->", PDF_SALIDA.stat().st_size // 1024, "KB")
    print("Copia lista para enviar:", copia)
    HTML_SALIDA.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
