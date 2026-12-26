"""Genera las versiones ligeras de las fotos y actualiza la galería de index.html.

Para añadir una foto:
  1. Copia el original en img/live, img/orchestra, img/street o img/match.
  2. Añade una línea en tools/fotos.json (el orden de la lista es el orden en la web).
     "alt" y "alt_es" -> qué se ve en la foto, en inglés y en español
     "wide": true  -> ocupa dos columnas
     "side": "left" / "right" -> usa solo media imagen, para dípticos de dos verticales
     "video": "video/match/clip1.mp4" -> clip mudo en bucle; "src" es su fotograma de portada
  3. Ejecuta:  python tools/fotos.py      (necesita: pip install pillow numpy)
"""
import html, io, json, re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img/web"
WIDTHS = (480, 960, 1920)
NAMES = {"live": "Live music", "orchestra": "Orchestra", "street": "Street", "match": "Charity match"}


def runs(v):
    e = np.flatnonzero(np.diff(np.r_[0, v.astype(int), 0]))
    return [(int(a), int(b)) for a, b in zip(e[::2], e[1::2]) if b - a > 20]


def load(src, side=None):
    im = ImageOps.exif_transpose(Image.open(ROOT / src))
    if im.mode == "RGBA":  # recorta los márgenes transparentes
        solid = np.array(im)[..., 3] > 250
        cols, rows = runs(solid.mean(0) > .3), runs(solid.mean(1) > .3)
        x0, x1 = cols[0 if side == "left" else -1] if side else (cols[0][0], cols[-1][1])
        im = im.crop((x0 + 2, rows[0][0] + 2, x1 - 2, rows[-1][1] - 2))
    icc = im.info.get("icc_profile")
    im = im.convert("RGB")
    if icc:
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
    return im


def export(im, name):
    """Guarda los webp y devuelve (srcset, ancho, alto, color dominante)."""
    parts, last = [], None
    for w in WIDTHS:
        w = min(w, im.width)
        if w == last:
            continue
        last = w
        path = OUT / f"{name}-{w}.webp"
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(path, quality=80, method=6)
        parts.append(f"img/web/{path.name} {w}w")
    px = np.array(im.resize((60, 60))).reshape(-1, 3).astype(float)
    sat = px.max(1) - px.min(1)
    r, g, b = px[np.argsort(sat * px.max(1))[-500:]].mean(0).astype(int)
    return ", ".join(parts), im.width, im.height, f"#{r:02x}{g:02x}{b:02x}"


def job(args):
    src, side, name = args
    return export(load(src, side), name)


def main():
    OUT.mkdir(exist_ok=True)
    items = json.loads((ROOT / "tools/fotos.json").read_text("utf-8"))
    jobs = [(i["src"], i.get("side"), i["id"]) for i in items] + [(f"img/{n}.jpg", None, n) for n in ("hero", "about")]
    with ProcessPoolExecutor(4) as pool:
        done = list(pool.map(job, jobs))
    rows = []
    for it, (srcset, w, h, tone) in zip(items, done):
        first, big = srcset.split(" ")[0], srcset.split(", ")[-1].split(" ")[0]
        wide = it.get("wide", False)
        sizes = "(max-width: 700px) 100vw, 50vw" if wide else "(max-width: 700px) 50vw, 25vw"
        video = f' data-video="{it["video"]}"' if "video" in it else ""
        rows.append(
            f'      <a class="ph{" wide" if wide else ""}" href="{big}" data-album="{it["album"]}" data-name="{NAMES[it["album"]]}"{video}'
            f' style="--r:{w / h:.4f};--tone:{tone}">'
            f'<img src="{first}" srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" loading="lazy" decoding="async"'
            f' alt="{html.escape(it["alt"], quote=True)}" data-es="{html.escape(it.get("alt_es", it["alt"]), quote=True)}">{'<span class="clip">Clip</span>' if video else ""}</a>')
        print(it["id"], w, h, tone)
    page = ROOT / "index.html"
    text = page.read_text("utf-8")
    text = re.sub(r"(<!-- FOTOS -->\n).*?( *<!-- /FOTOS -->)", lambda m: m[1] + "\n".join(rows) + "\n" + m[2], text, flags=re.S)
    for album in NAMES:
        n = sum(i["album"] == album for i in items)
        text = re.sub(rf'(data-count="{album}">)\d*', rf"\g<1>{n}", text)
    text = re.sub(r'(data-count="all">)\d*', rf"\g<1>{len(items)}", text)
    page.write_text(text, "utf-8", newline="\n")


if __name__ == "__main__":
    main()
