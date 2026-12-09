#!/usr/bin/env python3
"""Convierte un extracto de OpenStreetMap (.osm.pbf) en el mapa ligero de una ciudad para el juego.

Uso: python3 osm_ciudad.py <ciudad> <extracto.osm.pbf> <salida.js>
Datos © colaboradores de OpenStreetMap (ODbL). Requiere `pip install osmium`.
Salida: coordenadas en medios metros respecto al centro de la ciudad, con el sur hacia +y.
"""
import sys, json, math, collections
import osmium

CIUDADES = {
    # centro (lat, lon), zona jugable (s, o, n, e), núcleo con callejero completo (s, o, n, e), puntos de mar (lat, lon), conduce por la izquierda
    'madrid':    dict(nombre='Madrid', c=(40.4169, -3.7035), bb=(40.335, -3.842, 40.512, -3.575), nuc=(40.385, -3.728, 40.482, -3.652), mar=[], izq=0),
    'nuevayork': dict(nombre='Nueva York', c=(40.7580, -73.9855), bb=(40.695, -74.025, 40.830, -73.925), nuc=(40.698, -74.022, 40.802, -73.938), mar=[(40.760, -74.012), (40.745, -73.964), (40.700, -74.022), (40.790, -73.930), (40.7065, -73.9820)], izq=0),
    'paris':     dict(nombre='París', c=(48.8566, 2.3470), bb=(48.812, 2.250, 48.905, 2.420), nuc=(48.832, 2.280, 48.892, 2.392), mar=[], izq=0),
    'londres':   dict(trunk1=1, nombre='Londres', c=(51.5074, -0.1278), bb=(51.465, -0.215, 51.550, -0.010), nuc=(51.484, -0.190, 51.538, -0.055), mar=[], izq=1),
    'roma':      dict(nombre='Roma', c=(41.8959, 12.4823), bb=(41.850, 12.420, 41.940, 12.550), nuc=(41.872, 12.440, 41.922, 12.520), mar=[], izq=0),
    'tokio':     dict(trunk1=1, nombre='Tokio', c=(35.6812, 139.7671), bb=(35.630, 139.690, 35.725, 139.815), nuc=(35.645, 139.695, 35.720, 139.805), mar=[(35.633, 139.778), (35.640, 139.800), (35.632, 139.760)], izq=1),
}
CLS = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4,
       'motorway_link': 5, 'trunk_link': 5, 'primary_link': 5, 'secondary_link': 5, 'tertiary_link': 5, 'pedestrian': 6}

cid, src, dst = sys.argv[1], sys.argv[2], sys.argv[3]
C = CIUDADES[cid]
lat0, lon0 = C['c']
KX = 111320.0 * math.cos(math.radians(lat0)); KY = 110540.0
S, W, N, E = C['bb']; ns, nw, nn, ne = C['nuc']
def P(lat, lon): return ((lon - lon0) * KX, -(lat - lat0) * KY)
def inbb(lat, lon, m=0.0): return S - m <= lat <= N + m and W - m <= lon <= E + m
def innuc(lat, lon): return ns <= lat <= nn and nw <= lon <= ne

def nm(t):
    """Nombre visible: en Tokio se prefiere la transcripción latina."""
    n = t.get('name') or ''
    if cid == 'tokio':
        for k in ('name:es', 'name:en', 'name:ja-Latn', 'name:ja_rm'):
            if t.get(k): return t[k]
        return n if all(ord(ch) < 0x250 for ch in n) else ''
    return n

class H(osmium.SimpleHandler):
    def __init__(s):
        super().__init__(); s.ways = []; s.parks = []; s.water = []; s.plazas = []; s.coast = []; s.metro = {}; s.barrios = []
    def node(s, n):
        t = n.tags
        if not n.location.valid(): return
        la, lo = n.location.lat, n.location.lon
        if not inbb(la, lo): return
        name = nm(t)
        if not name: return
        if t.get('railway') == 'station' and (t.get('station') == 'subway' or t.get('subway') == 'yes' or cid == 'tokio'):
            s.metro.setdefault(name, (la, lo))
        elif t.get('place') in ('suburb', 'quarter', 'neighbourhood'):
            s.barrios.append((name, la, lo, t.get('place')))
    def way(s, w):
        t = w.tags
        hw = t.get('highway'); nat = t.get('natural')
        if nat == 'coastline':
            pts = [(n.lat, n.lon) for n in w.nodes if n.location.valid()]
            if any(inbb(a, b, 0.01) for a, b in pts): s.coast.append(pts)
            return
        if hw not in CLS: return
        if t.get('area') == 'yes' or t.get('access') in ('private', 'no') or t.get('tunnel') == 'building_passage': return
        nd = [(n.ref, n.lat, n.lon) for n in w.nodes if n.location.valid()]
        if len(nd) < 2 or not any(inbb(a, b) for _, a, b in nd): return
        c = CLS[hw]
        if hw == 'trunk' and C.get('trunk1') and t.get('motorroad') != 'yes': c = 1   # avenidas urbanas, no autopistas
        if c in (4, 6):
            mid = nd[len(nd) // 2]
            if not innuc(mid[1], mid[2]): return
        ow = 1 if (t.get('oneway') in ('yes', '1', 'true') or t.get('junction') in ('roundabout', 'circular') or hw == 'motorway') else 0
        if t.get('oneway') == '-1': nd.reverse(); ow = 1
        fl = (16 if t.get('junction') in ('roundabout', 'circular') else 0) | (32 if t.get('tunnel') in ('yes', 'true') else 0) | (64 if t.get('bridge') in ('yes', 'viaduct', 'true') else 0)
        s.ways.append((c, nm(t) or t.get('ref') or '', ow, nd, fl))
    def area(s, a):
        t = a.tags
        kind = None
        if t.get('leisure') in ('park', 'garden', 'golf_course', 'nature_reserve') or t.get('landuse') in ('forest', 'recreation_ground', 'cemetery', 'grass', 'meadow', 'village_green') or t.get('natural') == 'wood': kind = s.parks
        if t.get('natural') == 'water' or t.get('waterway') in ('riverbank', 'dock') or t.get('landuse') in ('reservoir', 'basin'): kind = s.water
        if (t.get('highway') == 'pedestrian' or t.get('place') == 'square') : kind = s.plazas
        if kind is None: return
        try:
            for ring in a.outer_rings():
                pts = [(n.lat, n.lon) for n in ring if n.location.valid()]
                if len(pts) >= 4 and any(inbb(la, lo) for la, lo in pts): kind.append((nm(t), pts))
        except Exception:
            pass

h = H()
h.apply_file(src, locations=True)
print(cid, 'vias', len(h.ways), 'parques', len(h.parks), 'agua', len(h.water), 'plazas', len(h.plazas), 'costa', len(h.coast), 'metro', len(h.metro), 'barrios', len(h.barrios), file=sys.stderr)

def dp(pts, tol):  # Douglas-Peucker iterativo
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy or 1e-9; md, mi = 0, -1
        for i in range(a + 1, b):
            px, py = pts[i]; t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); d = (px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2
            if d > md: md, mi = d, i
        if md > tol * tol: keep[mi] = True; st.append((a, mi)); st.append((mi, b))
    return [p for p, k in zip(pts, keep) if k]
def area(p): return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2
def plen(p): return sum(math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) for i in range(1, len(p)))

# ---- calles: aclarado del callejero denso (las calles locales que corren pegadas a otra ya aceptada se descartan)
G = 9.0; occ = {}
def cells(pts, step=8.0):
    out = []
    for i in range(1, len(pts)):
        ax, ay = pts[i - 1]; bx, by = pts[i]; l = math.hypot(bx - ax, by - ay); n = max(1, int(l / step))
        for k in range(n + 1): out.append((ax + (bx - ax) * k / n, ay + (by - ay) * k / n))
    return out
def mark(pts, wid):
    for x, y in cells(pts):
        cx, cy = int(x // G), int(y // G)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): occ[(cx + dx, cy + dy)] = occ.get((cx + dx, cy + dy), 0) | wid
ways = []
for c, name, ow, nd, rb in h.ways:
    ways.append(dict(c=c, name=name, ow=ow, rb=rb, nd=nd, xy=[P(a, b) for _, a, b in nd]))
ways.sort(key=lambda w: (0 if w['c'] <= 3 or w['c'] == 5 else 1 if w['c'] == 4 else 2, -plen(w['xy'])))
acc = []
for i, w in enumerate(ways):
    if w['c'] in (4, 6):
        cs = cells(w['xy']); hit = sum(1 for x, y in cs if occ.get((int(x // G), int(y // G)))); L = plen(w['xy'])
        if L < 30 or hit > 0.6 * len(cs): continue
    acc.append(w); mark(w['xy'], 1)
print('vias aceptadas', len(acc), 'de', len(ways), file=sys.stderr)

# ---- troceado en tramos entre cruces
use = collections.Counter()
for w in acc:
    refs = [r for r, _, _ in w['nd']]
    for k, r in enumerate(refs): use[r] += 2 if k in (0, len(refs) - 1) else 1
    for r, n in collections.Counter(refs).items():
        if n > 1: use[r] += 2
segs = []
for w in acc:
    cur = [w['xy'][0]]; a = w['nd'][0][0]
    for k in range(1, len(w['nd'])):
        cur.append(w['xy'][k]); r = w['nd'][k][0]
        if use[r] > 1 or k == len(w['nd']) - 1:
            if len(cur) >= 2 and plen(cur) > 0.5: segs.append((w, cur, a, r))
            cur = [w['xy'][k]]; a = r
# componente conexa principal (evita islas sueltas a las que el tráfico no puede llegar)
par = {}
def find(x):
    while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
    return x
for w, pts, a, b in segs:
    par[find(a)] = find(b)
cnt = collections.Counter(find(a) for w, pts, a, b in segs)
main = cnt.most_common(1)[0][0]
segs = [s for s in segs if find(s[2]) == main]

xmin, ymin = P(N, W); xmax, ymax = P(S, E)
def clampp(p): return (max(xmin - 60, min(xmax + 60, p[0])), max(ymin - 60, min(ymax + 60, p[1])))
names = []; nidx = {}
def nid(n):
    if n not in nidx: nidx[n] = len(names); names.append(n)
    return nidx[n]
def enc(pts):
    q = [(int(round(x * 2)), int(round(y * 2))) for x, y in pts]; out = [q[0][0], q[0][1]]
    for i in range(1, len(q)):
        if q[i] != q[i - 1]: out += [q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]]
    return out
vias = []
for w, pts, a, b in segs:
    tol = 5.0 if w['c'] == 0 else 2.5 if w['c'] <= 3 or w['c'] == 5 else 2.0
    p = dp(pts, 0.8 if (w['rb'] & 16) else tol)
    e = enc(p)
    if len(e) >= 4: vias.append([w['c'] | w['rb'], nid(w['name']), w['ow']] + e)
def polys(lst, tol, amin, maxn):
    out = []
    for name, pts in lst:
        p = dp([clampp(P(a, b)) for a, b in pts], tol)
        if len(p) >= 4 and area(p) >= amin: out.append((area(p), name, p))
    out.sort(key=lambda t: -t[0])
    return [[nid(n)] + enc(p) for _, n, p in out[:maxn]]
out = dict(id=cid, nombre=C['nombre'], lat0=lat0, lon0=lon0, kx=KX, ky=KY, izq=C['izq'], bb=[round(v * 2) for v in (xmin, ymin, xmax, ymax)],
           nuc=[round(v * 2) for v in (P(nn, nw) + P(ns, ne))], nombres=names, vias=vias,
           parques=polys(h.parks, 4.0, 5000, 900), agua=polys(h.water, 3.0, 1500, 500), plazas=polys(h.plazas, 1.5, 500, 400),
           costa=[enc(dp([clampp(P(a, b)) for a, b in pts], 4.0)) for pts in h.coast],
           mar=[[round(v * 2) for v in P(a, b)] for a, b in C['mar']],
           metro=[[n] + [round(v * 2) for v in P(a, b)] for n, (a, b) in sorted(h.metro.items())],
           barrios=[[n] + [round(v * 2) for v in P(a, b)] for n, a, b, k in h.barrios])
out['nombres'] = names
js = 'window.M=window.M||{};M.ciudades=M.ciudades||{};M.ciudades[%s]=%s;\n' % (json.dumps(cid), json.dumps(out, ensure_ascii=False, separators=(',', ':')))
open(dst, 'w', encoding='utf8').write(js)
print(cid, 'tramos', len(vias), 'nombres', len(names), 'bytes', len(js.encode('utf8')), file=sys.stderr)
