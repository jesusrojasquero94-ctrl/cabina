"""Genera el sistema de logo de Cabina en SVG (texto convertido a trazos)."""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

OUT = "assets/marca"
os.makedirs(OUT, exist_ok=True)

NOCHE = "#0B1530"
AMBAR = "#F5A524"
NUBE = "#F6F3EC"
BLANCO = "#FFFFFF"

FONT = "node_modules/@fontsource/sora/files/sora-latin-600-normal.woff2"
font = TTFont(FONT)
gs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font["head"].unitsPerEm
hmtx = font["hmtx"]


def texto_a_path(txt, size, x0, baseline, tracking=0.0):
    """Devuelve (d, ancho) del texto en trazos."""
    escala = size / upm
    x = x0
    ds = []
    for ch in txt:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (escala, 0, 0, -escala, x, baseline))
        gs[g].draw(tp)
        ds.append(pen.getCommands())
        x += hmtx[g][0] * escala + tracking * size
    return " ".join(ds), x - x0 - tracking * size


def simbolo(ring, c, swoosh, tx=0, ty=0, s=1.0):
    """Simbolo en caja 120x120: ventanilla + C + horizonte."""
    return f'''<g transform="translate({tx} {ty}) scale({s})">
  <rect x="27" y="13" width="66" height="94" rx="33" fill="none" stroke="{ring}" stroke-width="10"/>
  <path d="M76.91 41.84A18 18 0 0 0 42 48V72A18 18 0 0 0 76.91 78.16" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/>
  <path d="M4 70Q60 47.5 116 70Q60 59.5 4 70Z" fill="{swoosh}"/>
</g>'''


def svg(w, h, body, bg=None, title="Cabina"):
    fondo = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{fondo}{body}</svg>\n')


def guardar(nombre, contenido):
    with open(os.path.join(OUT, nombre), "w") as f:
        f.write(contenido)


# Simbolo solo
guardar("simbolo.svg", svg(120, 120, simbolo(NOCHE, NOCHE, AMBAR), title="Cabina, símbolo"))
guardar("simbolo-negativo.svg", svg(120, 120, simbolo(BLANCO, BLANCO, AMBAR), bg=NOCHE, title="Cabina, símbolo en negativo"))
guardar("simbolo-mono.svg", svg(120, 120, simbolo(NOCHE, NOCHE, NOCHE), title="Cabina, símbolo monocromo"))
guardar("simbolo-blanco.svg", svg(120, 120, simbolo(BLANCO, BLANCO, BLANCO), title="Cabina, símbolo en blanco"))

# Logo horizontal: simbolo 120 alto + palabra
d, ancho = texto_a_path("Cabina", 74, 0, 0, tracking=-0.01)
pb = BoundsPen(gs)
# alto de mayúscula para centrar
cap = font["OS/2"].sCapHeight * 74 / upm
baseline = 60 + cap / 2
d, ancho = texto_a_path("Cabina", 74, 132, baseline, tracking=-0.01)
W = int(132 + ancho + 8)


def horizontal(color_txt, ring, c, sw, bg=None, nombre="", titulo="Cabina"):
    body = simbolo(ring, c, sw) + f'<path d="{d}" fill="{color_txt}"/>'
    guardar(nombre, svg(W, 120, body, bg=bg, title=titulo))


horizontal(NOCHE, NOCHE, NOCHE, AMBAR, nombre="logo-horizontal.svg")
horizontal(BLANCO, BLANCO, BLANCO, AMBAR, bg=NOCHE, nombre="logo-horizontal-negativo.svg", titulo="Cabina, logo en negativo")
horizontal(BLANCO, BLANCO, BLANCO, AMBAR, nombre="logo-horizontal-blanco.svg", titulo="Cabina, logo para fondos oscuros")
horizontal(NOCHE, NOCHE, NOCHE, NOCHE, nombre="logo-mono.svg", titulo="Cabina, logo monocromo")

# Vertical: simbolo arriba, palabra abajo, descriptor
dv, anchov = texto_a_path("Cabina", 64, 0, 0, tracking=-0.01)
WV = max(int(anchov) + 40, 240)
xv = (WV - anchov) / 2
dv, _ = texto_a_path("Cabina", 64, xv, 196, tracking=-0.01)
fd = TTFont("node_modules/@fontsource/sora/files/sora-latin-500-normal.woff2")


def texto_fuente(fnt, txt, size, x0, base, tracking):
    g2 = fnt.getGlyphSet(); cm = fnt.getBestCmap(); u = fnt["head"].unitsPerEm; hm = fnt["hmtx"]
    e = size / u; x = x0; ds = []
    for ch in txt:
        if ch == " ":
            x += hm[cm[32]][0] * e + tracking * size; continue
        g = cm[ord(ch)]; pen = SVGPathPen(g2)
        g2[g].draw(TransformPen(pen, (e, 0, 0, -e, x, base))); ds.append(pen.getCommands())
        x += hm[g][0] * e + tracking * size
    return " ".join(ds), x - x0 - tracking * size


_, anchod = texto_fuente(fd, "VUELOS QUE ESCOGES", 13, 0, 0, 0.22)
dd, _ = texto_fuente(fd, "VUELOS QUE ESCOGES", 13, (WV - anchod) / 2, 226, 0.22)


def vertical(txt, ring, c, sw, desc, bg=None, nombre="", titulo="Cabina"):
    body = simbolo(ring, c, sw, tx=(WV - 120) / 2, ty=6) + f'<path d="{dv}" fill="{txt}"/>' + f'<path d="{dd}" fill="{desc}"/>'
    guardar(nombre, svg(WV, 240, body, bg=bg, title=titulo))


vertical(NOCHE, NOCHE, NOCHE, AMBAR, "#5B6478", nombre="logo-vertical.svg")
vertical(BLANCO, BLANCO, BLANCO, AMBAR, "#AEB6C8", bg=NOCHE, nombre="logo-vertical-negativo.svg", titulo="Cabina, logo vertical en negativo")

# Icono de app: fondo noche con simbolo blanco
icon = f'<rect width="512" height="512" rx="0" fill="{NOCHE}"/>' + simbolo(BLANCO, BLANCO, AMBAR, tx=76, ty=76, s=3.0)
guardar("icono-app.svg", svg(512, 512, icon, title="Cabina, ícono de app"))
icon_r = f'<rect width="512" height="512" rx="112" fill="{NOCHE}"/>' + simbolo(BLANCO, BLANCO, AMBAR, tx=76, ty=76, s=3.0)
guardar("icono-app-redondeado.svg", svg(512, 512, icon_r, title="Cabina, ícono de app redondeado"))
# favicon: simbolo grande sobre noche
fav = f'<rect width="120" height="120" rx="26" fill="{NOCHE}"/>' + simbolo(BLANCO, BLANCO, AMBAR, tx=6, ty=6, s=0.9)
guardar("favicon.svg", svg(120, 120, fav, title="Cabina"))
print("ok", W, WV)
