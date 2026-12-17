#!/usr/bin/env python3
"""Genera via-rapida/js/maps.js: siluetas de continentes y países para el menú.

Fuente: Natural Earth (dominio público), ficheros GeoJSON de países a escala 1:110 m (continentes) y 1:50 m (países):
  https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
Uso: python3 mkmaps.py ne_110m_admin_0_countries.geojson ne_50m_admin_0_countries.geojson > ../../via-rapida/js/maps.js
Para añadir un país: su código ISO de dos letras y el ADM0_A3 de Natural Earth en COUNTRIES.
"""
import json, math, sys

COUNTRIES = {
    'ES': 'ESP', 'PT': 'PRT', 'FR': 'FRA', 'NL': 'NLD', 'IT': 'ITA', 'GR': 'GRC', 'CH': 'CHE', 'AT': 'AUT', 'DE': 'DEU', 'GB': 'GBR', 'SE': 'SWE', 'RU': 'RUS',
    'MX': 'MEX', 'CU': 'CUB', 'CO': 'COL', 'PE': 'PER', 'CL': 'CHL', 'AR': 'ARG', 'BR': 'BRA', 'CA': 'CAN', 'US': 'USA',
    'TR': 'TUR', 'AE': 'ARE', 'SA': 'SAU', 'IN': 'IND', 'TH': 'THA', 'VN': 'VNM', 'ID': 'IDN', 'CN': 'CHN', 'KR': 'KOR', 'JP': 'JPN',
    'MA': 'MAR', 'NG': 'NGA', 'KE': 'KEN', 'TZ': 'TZA', 'EG': 'EGY', 'ZA': 'ZAF',
    'AU': 'AUS', 'NZ': 'NZL',
}
# continente: (continentes de Natural Earth, lon mín, lon máx, lat mín, lat máx, países que se recortan a ese marco, excluidos)
CONTS = {
    'eu': (('Europe',), -25, 45, 34, 72, ('RUS',), ()),
    'am': (('North America', 'South America'), -170, -30, -57, 84, (), ('GRL',)),
    'as': (('Asia',), 25, 191, -11, 78, ('RUS',), ()),
    'af': (('Africa',), -20, 55, -36, 38, (), ()),
    'oc': (('Oceania',), 110, 180, -48, 0, (), ()),
}
SIZE = 200


def rings(feat, shift):
    g = feat['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        r = [(x + 360 if shift and x < -20 else x, y) for x, y in p[0]]
        out.append(r)
    return out


def area(r):
    return abs(sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))) / 2


def centroid(r):
    return sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1e-9
    k, dm = 0, -1
    for i in range(1, len(pts) - 1):
        d = abs((pts[i][0] - a[0]) * dy - (pts[i][1] - a[1]) * dx) / L if L > 1e-8 else math.hypot(pts[i][0] - a[0], pts[i][1] - a[1])
        if d > dm:
            k, dm = i, d
    if dm <= tol:
        return [a, b]
    return dp(pts[:k + 1], tol)[:-1] + dp(pts[k:], tol)


def simplify(r, tol):
    # anillo cerrado: se parte por el punto más alejado del primero para no perder forma
    r = r[:-1] if r[0] == r[-1] else r
    k = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    a = dp(r[:k + 1], tol)
    b = dp(r[k:] + [r[0]], tol)
    return a[:-1] + b[:-1]


def path(polys, tol_k):
    """polys: anillos en (lon, lat). Devuelve (ancho, alto, d) en una caja de SIZE de lado mayor."""
    lats = [p[1] for r in polys for p in r]
    k = math.cos(math.radians((min(lats) + max(lats)) / 2))
    P = [[(x * k, -y) for x, y in r] for r in polys]
    xs = [p[0] for r in P for p in r]
    ys = [p[1] for r in P for p in r]
    x0, y0, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
    s = SIZE / max(w, h)
    d = []
    for r in P:
        q = simplify(r, tol_k * max(w, h))
        pts = []
        for x, y in q:
            pt = (round((x - x0) * s), round((y - y0) * s))
            if not pts or pt != pts[-1]:
                pts.append(pt)
        if len(pts) >= 3:
            d.append('M' + 'L'.join(f'{x},{y}' for x, y in pts) + 'Z')
    return round(w * s), round(h * s), ''.join(d)


def main():
    f110 = json.load(open(sys.argv[1]))['features']
    f50 = json.load(open(sys.argv[2]))['features']
    by50 = {f['properties']['ADM0_A3']: f for f in f50}
    out = ['// Siluetas de continentes y países para el menú. Fichero GENERADO por via-rapida-app/tools/mkmaps.py a partir de',
           '// Natural Earth (dominio público): no editar a mano. Cada entrada: [ancho, alto, trazado SVG].', 'export const CONT_MAPS = {']
    for cid, (names, lo0, lo1, la0, la1, clip, skip) in CONTS.items():
        polys = []
        for f in f110:
            p = f['properties']
            a3 = p['ADM0_A3']
            if a3 in skip or (p['CONTINENT'] not in names and a3 not in clip):
                continue
            for r in rings(f, cid == 'as' and a3 == 'RUS'):
                if a3 in clip:
                    b0 = lo0 if cid == 'eu' else 60
                    r = [(min(max(x, b0), lo1), y) for x, y in r]
                    # los tramos que quedan sobre el borde del recorte se reducen a sus extremos
                    r = [q for i, q in enumerate(r) if not (q[0] in (b0, lo1) and r[i - 1][0] == q[0] and r[(i + 1) % len(r)][0] == q[0])]
                    if area(r) < 1:
                        continue
                cx, cy = centroid(r)
                if lo0 <= cx <= lo1 and la0 <= cy <= la1 and area(r) > 0.6:
                    polys.append(r)
        w, h, d = path(polys, 0.005)
        out.append(f"  {cid}: [{w}, {h}, '{d}'],")
    out.append('};')
    out.append('export const COUNTRY_MAPS = {')
    for cid, a3 in COUNTRIES.items():
        rs = rings(by50[a3], a3 == 'RUS')
        big = max(rs, key=area)
        bx, by = centroid(big)
        A = area(big)
        keep = [r for r in rs if area(r) >= 0.025 * A and abs(centroid(r)[0] - bx) < 40 and abs(centroid(r)[1] - by) < 40]
        w, h, d = path(keep, 0.012)
        out.append(f"  {cid}: [{w}, {h}, '{d}'],")
    out.append('};')
    print('\n'.join(out))


main()
