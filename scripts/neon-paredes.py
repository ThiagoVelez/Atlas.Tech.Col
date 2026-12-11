"""
Genera el catálogo de paredes de Neón Studio 3D con las texturas CC0 de ambientCG (https://ambientcg.com).
Uso: python3 scripts/neon-paredes.py   (necesita Pillow y acceso a ambientcg.com)

Baja el mapa de color de cada textura de las categorías que sirven de pared, la guarda en
public/neon/paredes/acg/ (768 px y miniatura de 192 px, WebP) y escribe utils/neon/wallCatalog.ts con el
nombre en español, el color que se ve (para buscar "blanco", "rojo"...) y las palabras de búsqueda.
Si una imagen ya existe no se vuelve a bajar.
"""
import colorsys
import concurrent.futures as cf
import io
import json
import os
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'neon', 'paredes', 'acg')
API = 'https://ambientcg.com/api/v2/full_json?type=Material&limit=250&sort=Popular&offset={}'
COLOR = 'https://acg-media.struffelproductions.com/file/ambientCG-Web/media/surface-preview/{0}/{0}_SQ_Color.jpg'

# Categoría de ambientCG: (nombre, palabras, ancho real en cm, brillo de la superficie, cuántas como máximo).
CATEGORIES = {
    'Bricks': ('Ladrillo', 'ladrillo ladrillos muro', 120, 0.15, 999),
    'Painted Bricks': ('Ladrillo pintado', 'ladrillo pintado muro', 120, 0.2, 999),
    'Tiles': ('Baldosa', 'baldosa azulejo ceramica enchape', 100, 0.6, 999),
    'Wood': ('Madera', 'madera', 100, 0.3, 999),
    'Painted Wood': ('Madera pintada', 'madera pintada', 100, 0.3, 999),
    'Wood Siding': ('Madera en listones', 'madera listones machihembrado', 150, 0.25, 999),
    'Planks': ('Tablas de madera', 'madera tablas', 150, 0.25, 999),
    'Bamboo': ('Bambú', 'bambu guadua', 100, 0.3, 999),
    'Concrete': ('Concreto', 'concreto cemento', 200, 0.15, 999),
    'Plaster': ('Estuco', 'estuco yeso panete', 150, 0.1, 999),
    'Painted Plaster': ('Estuco pintado', 'estuco pintado pintura', 150, 0.15, 999),
    'Paint': ('Pintura', 'pintura pintada', 150, 0.2, 999),
    'Wallpaper': ('Papel de colgadura', 'papel tapiz colgadura', 100, 0.2, 999),
    'Facade': ('Fachada', 'fachada edificio', 300, 0.2, 999),
    'Marble': ('Mármol', 'marmol piedra', 150, 0.6, 999),
    'Onyx': ('Ónix', 'onix piedra', 100, 0.6, 999),
    'Granite': ('Granito', 'granito piedra', 100, 0.55, 999),
    'Travertine': ('Travertino', 'travertino piedra', 120, 0.4, 999),
    'Terrazzo': ('Terrazo', 'terrazo granito pulido', 100, 0.5, 999),
    'Rock': ('Piedra', 'piedra roca', 150, 0.15, 25),
    'Metal': ('Metal', 'metal acero', 100, 0.5, 20),
    'Painted Metal': ('Metal pintado', 'metal pintado', 100, 0.45, 999),
    'Corrugated Steel': ('Lámina ondulada', 'metal zinc lamina ondulada', 150, 0.4, 999),
    'Cork': ('Corcho', 'corcho', 60, 0.15, 999),
    'Acoustic Foam': ('Espuma acústica', 'espuma acustica estudio', 100, 0.05, 999),
}

TAGS = {
    'old': 'viejo antiguo', 'modern': 'moderno', 'rough': 'rustico', 'rustic': 'rustico', 'clean': 'limpio', 'dirty': 'sucio',
    'painted': 'pintado', 'damaged': 'deteriorado', 'weathered': 'desgastado', 'worn': 'desgastado', 'mosaic': 'mosaico',
    'hexagonal': 'hexagonal', 'herringbone': 'espiga', 'square': 'cuadrado', 'glossy': 'brillante', 'polished': 'pulido',
    'industrial': 'industrial', 'decorative': 'decorativo', 'pattern': 'patron', 'stucco': 'estuco', 'plaster': 'estuco',
    'cement': 'cemento', 'stone': 'piedra', 'rock': 'piedra', 'brick': 'ladrillo', 'tile': 'baldosa', 'tiles': 'baldosa',
    'wood': 'madera', 'wooden': 'madera', 'plank': 'tablas', 'planks': 'tablas', 'panel': 'panel', 'siding': 'listones',
    'metal': 'metal', 'steel': 'acero', 'rust': 'oxido', 'rusty': 'oxido', 'corrugated': 'ondulado', 'marble': 'marmol',
    'granite': 'granito', 'bamboo': 'bambu', 'cork': 'corcho', 'wallpaper': 'papel tapiz', 'foam': 'espuma', 'ceramic': 'ceramica',
    'white': 'blanco', 'black': 'negro', 'red': 'rojo', 'blue': 'azul', 'green': 'verde', 'yellow': 'amarillo', 'brown': 'cafe marron',
    'grey': 'gris', 'gray': 'gris', 'beige': 'beige', 'orange': 'naranja', 'pink': 'rosado', 'purple': 'morado', 'dark': 'oscuro',
    'light': 'claro', 'colorful': 'colores', 'bathroom': 'bano', 'kitchen': 'cocina', 'floral': 'flores', 'striped': 'rayas',
    'facade': 'fachada', 'window': 'ventanas', 'windows': 'ventanas', 'roof': 'techo', 'wall': 'pared', 'floor': 'piso',
    'cracked': 'agrietado', 'smooth': 'liso', 'concrete': 'concreto', 'pavement': 'adoquin', 'cobblestone': 'adoquin',
    'subway': 'metro', 'gold': 'dorado', 'golden': 'dorado', 'silver': 'plateado', 'copper': 'cobre', 'terracotta': 'terracota',
}


DISPLAY = {'cafe': 'café'}


def color_words(img):
    """Colores que se ven en la textura, en español (el principal primero)."""
    small = img.resize((32, 32))
    px = list(small.getdata())
    r = sum(p[0] for p in px) / len(px) / 255
    g = sum(p[1] for p in px) / len(px) / 255
    b = sum(p[2] for p in px) / len(px) / 255
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    h *= 360
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    words = []
    if v < 0.2:
        words += ['negro', 'oscuro']
    elif s < 0.13:
        words += ['blanco', 'claro'] if v > 0.78 else (['gris', 'claro'] if v > 0.55 else ['gris', 'oscuro'])
    elif 20 <= h < 55 and s < 0.38 and v > 0.62:
        words += ['beige', 'crema', 'claro'] + (['blanco'] if v > 0.82 and s < 0.22 else [])
    elif h < 14 or h >= 340:
        words += ['rojo'] + (['oscuro'] if v < 0.45 else [])
    elif h < 45:
        words += ['cafe', 'marron'] if v < 0.6 else ['naranja', 'terracota']
    elif h < 68:
        words += ['cafe', 'marron'] if v < 0.5 else ['amarillo']
    elif h < 170:
        words += ['verde']
    elif h < 255:
        words += ['azul']
    elif h < 295:
        words += ['morado']
    else:
        words += ['rosado']
    return words, lum


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'neon-studio-catalog'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def main():
    assets = []
    for off in range(0, 2400, 250):
        page = json.loads(fetch(API.format(off)))['foundAssets']
        assets += page
        if len(page) < 250:
            break
    chosen, count = [], {}
    for a in assets:  # ya vienen de la más popular a la menos
        cat = a.get('displayCategory')
        if cat not in CATEGORIES or a.get('dataType') != 'Material':
            continue
        if count.get(cat, 0) >= CATEGORIES[cat][4]:
            continue
        count[cat] = count.get(cat, 0) + 1
        chosen.append(a)
    os.makedirs(OUT, exist_ok=True)

    def process(a):
        aid = a['assetId']
        wid = 'acg-' + aid.lower()
        big = os.path.join(OUT, wid + '.webp')
        thumb = os.path.join(OUT, wid + '-thumb.webp')
        try:
            if os.path.exists(big) and os.path.exists(thumb):
                img = Image.open(big).convert('RGB')
            else:
                img = Image.open(io.BytesIO(fetch(COLOR.format(aid)))).convert('RGB')
                img = img.resize((768, 768), Image.LANCZOS)
                img.save(big, 'WEBP', quality=74, method=6)
                img.resize((192, 192), Image.LANCZOS).save(thumb, 'WEBP', quality=70, method=6)
            return a, color_words(img)
        except Exception as e:  # una textura que no baja no detiene el resto
            print('sin imagen', aid, e)
            return a, None

    with cf.ThreadPoolExecutor(12) as pool:
        results = list(pool.map(process, chosen))

    lines = []
    for a, cw in results:
        if not cw:
            continue
        words, lum = cw
        name, kw, width, gloss, _ = CATEGORIES[a['displayCategory']]
        num = ''.join(ch for ch in a['assetId'] if ch.isdigit()).lstrip('0') or '1'
        suffix = ''.join(ch for ch in a['assetId'][-1:] if ch.isalpha() and ch.isupper())
        label = f"{name} {DISPLAY.get(words[0], words[0])} {num}{suffix}"
        tags = [TAGS[t] for t in a.get('tags', []) if t in TAGS]
        keywords = ' '.join(dict.fromkeys(' '.join([kw, *words, *tags, 'pared']).split()))
        reflect = round(min(0.8, max(0.12, 0.12 + 0.7 * lum)), 2)
        lines.append('|'.join(['acg-' + a['assetId'].lower(), label, str(width), str(reflect), str(gloss), keywords, a['assetId']]))

    header = (
        '// Archivo generado por scripts/neon-paredes.py con las texturas CC0 de ambientCG (https://ambientcg.com). No editar a mano.\n'
        '// Una línea por pared: id|nombre|ancho real en cm|reflejo|brillo|palabras de búsqueda|id en ambientCG.\n'
    )
    ts = header + f"export const AMBIENTCG_WALLS = {json.dumps(chr(10).join(lines), ensure_ascii=False)};\n"
    with open(os.path.join(ROOT, 'utils', 'neon', 'wallCatalog.ts'), 'w', encoding='utf8') as f:
        f.write(ts)
    print(len(lines), 'paredes de ambientCG')


if __name__ == '__main__':
    main()
