"""Genera public/fondo-topografico.svg: curvas de nivel suaves (identidad "atlas" de la marca).
Estático a propósito: el navegador lo dibuja una vez y no gasta nada al hacer scroll."""
import math, random

random.seed(7)
W, H = 1600, 1000

def ring(cx, cy, r, phase, wob):
    pts = []
    n = 36
    for i in range(n):
        a = 2 * math.pi * i / n
        k = (1 + wob * (0.55 * math.sin(3 * a + phase) + 0.3 * math.sin(5 * a + phase * 1.7) + 0.15 * math.sin(2 * a - phase)))
        pts.append((cx + r * k * math.cos(a) * 1.25, cy + r * k * math.sin(a)))
    # Curva suave (Catmull-Rom a Bézier).
    d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}"
    return d + "Z"

paths = []
for cx, cy, rings, phase in [(1380, 130, 11, 0.4), (180, 900, 9, 2.1), (980, 1080, 6, 4.0)]:
    for j in range(1, rings + 1):
        r = 38 * j
        paths.append((ring(cx, cy, r, phase + j * 0.18, 0.10 + j * 0.006), j % 4 == 0))

body = "".join(
    f'<path d="{d}" stroke-width="{1.4 if strong else 0.9}" stroke-opacity="{0.22 if strong else 0.13}"/>' for d, strong in paths
)
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">'
    f'<g fill="none" stroke="#059669">{body}</g></svg>'
)
open("public/fondo-topografico.svg", "w", encoding="utf-8").write(svg)
print(len(svg), "bytes")
