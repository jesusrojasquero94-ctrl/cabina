"""Convierte los cuadros y fotos de origen en los archivos que usa el sitio.

Uso: python3 herramientas/preparar_imagenes.py ORIGEN
  ORIGEN/cuadros/001.png...  -> assets/recorrido/b (960 px) y hd (1600 px), WebP
  ORIGEN/vista-<zona>.(png|jpg|webp) -> assets/vistas/<zona>.webp (960) y <zona>-hd.webp (1920)
  ORIGEN/planta.png + planta.json -> assets/recorrido/planta.webp y planta.json
"""
import sys, os, json, glob, shutil
from PIL import Image

org = sys.argv[1]
rec, vis = 'assets/recorrido', 'assets/vistas'
os.makedirs(rec + '/b', exist_ok=True); os.makedirs(rec + '/hd', exist_ok=True); os.makedirs(vis, exist_ok=True)

cuadros = sorted(glob.glob(f'{org}/cuadros/*.*'))
if cuadros:
    for d in ('b', 'hd'):
        for f in glob.glob(f'{rec}/{d}/*.webp'): os.remove(f)
    for i, f in enumerate(cuadros):
        im = Image.open(f).convert('RGB')
        for d, w, q in (('b', 960, 70), ('hd', 1600, 78)):
            h = round(im.height * w / im.width)
            im.resize((w, h), Image.LANCZOS).save(f'{rec}/{d}/{i+1:03d}.webp', 'WEBP', quality=q, method=5)
    man = {'n': len(cuadros), 'raiz': '/assets/recorrido/', 'base': 'b/', 'hd': 'hd/', 'ext': 'webp', 'paradas': [0, 0.2, 0.5, 1], 'focoMovil': 0.66}
    json.dump(man, open(f'{rec}/recorrido.json', 'w'))
    print('cuadros', len(cuadros))

for f in glob.glob(f'{org}/vista-*.*'):
    zona = os.path.basename(f).split('.')[0][6:]
    im = Image.open(f).convert('RGB')
    for suf, w, q in (('', 960, 76), ('-hd', 1920, 80)):
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(f'{vis}/{zona}{suf}.webp', 'WEBP', quality=q, method=5)
    print('vista', zona)

if os.path.exists(f'{org}/planta.png'):
    Image.open(f'{org}/planta.png').save(f'{rec}/planta.webp', 'WEBP', quality=86, method=6)
    shutil.copy(f'{org}/planta.json', f'{rec}/planta.json')
    print('planta')
