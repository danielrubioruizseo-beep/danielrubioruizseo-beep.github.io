#!/usr/bin/env python3
"""Monta el Excel de datos de Vía Rápida a partir del JSON de extract.mjs.

Uso:  VR_LANG=es node extract.mjs datos.json
      python3 build_xlsx.py datos.json ../../docs/via-rapida-datos.xlsx [versión]

Hojas: Resumen, Vehículos, Modos de juego, Circuitos, Países, Ciudades, Torneos, Reglas.
Precio, puntuación y prestaciones con mejoras van como fórmulas sobre la hoja Reglas; el script
comprueba que la puntuación y el precio calculados coinciden con los del juego y, si no, se detiene.
"""
import json
import os
import re
import sys

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as col

SRC, OUT = sys.argv[1], sys.argv[2]
VERSION = sys.argv[3] if len(sys.argv) > 3 else ''
D = json.load(open(SRC, encoding='utf-8'))
HERE = os.path.dirname(os.path.abspath(__file__))
README = open(os.path.join(HERE, '..', '..', '..', 'via-rapida', 'README.md'), encoding='utf-8').read()

FONT = 'Arial'
F = Font(name=FONT, size=10)
FB = Font(name=FONT, size=10, bold=True)
FH = Font(name=FONT, size=10, bold=True, color='FFFFFF')
FT = Font(name=FONT, size=16, bold=True)
FS = Font(name=FONT, size=12, bold=True)
FIN = Font(name=FONT, size=10, color='0000FF')      # azul: constante del juego (entrada de las fórmulas)
FLINK = Font(name=FONT, size=10, color='008000')    # verde: enlace a otra hoja
FNOTE = Font(name=FONT, size=9, italic=True, color='555555')
HFILL = PatternFill('solid', start_color='1F2A3A')
SFILL = PatternFill('solid', start_color='E8ECF2')
ZFILL = PatternFill('solid', start_color='F6F7F9')
THIN = Side(style='thin', color='D0D4DA')
BOX = Border(top=THIN, bottom=THIN, left=THIN, right=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')
CENTER = Alignment(horizontal='center', vertical='center', wrap_text=True)
SI = lambda v: 'Sí' if v else 'No'

wb = Workbook()


def sheet(title, first=False):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title
    ws.sheet_view.showGridLines = False
    return ws


def table(ws, r0, headers, rows, widths=None, fmts=None, fonts=None, wrap=(), zebra=True, filt=True):
    """Tabla con cabecera en r0. rows: listas de valores (o fórmulas). Devuelve la última fila escrita."""
    for j, h in enumerate(headers, 1):
        c = ws.cell(r0, j, h)
        c.font, c.fill, c.alignment, c.border = FH, HFILL, CENTER, BOX
    for i, row in enumerate(rows, 1):
        for j, v in enumerate(row, 1):
            c = ws.cell(r0 + i, j, v)
            c.font = (fonts or {}).get(j, F)
            c.border = BOX
            c.alignment = WRAP if j in wrap else Alignment(vertical='top')
            if fmts and j in fmts:
                c.number_format = fmts[j]
            if zebra and i % 2 == 0:
                c.fill = ZFILL
    if widths:
        for j, w in enumerate(widths, 1):
            ws.column_dimensions[col(j)].width = w
    ws.row_dimensions[r0].height = 44
    if filt and rows:
        ws.auto_filter.ref = f'A{r0}:{col(len(headers))}{r0 + len(rows)}'
    return r0 + len(rows)


def spanned(ws, r0, headers, rows, spans):
    """Tabla cuyas columnas ocupan varias columnas de la hoja (spans: (primera, última) por columna). Fija el alto de fila."""
    wd = [sum(ws.column_dimensions[col(k)].width for k in range(a, b + 1)) for a, b in spans]
    for i, row in enumerate([headers] + rows):
        r = r0 + i
        for (a, b), v in zip(spans, row):
            for k in range(a, b + 1):
                ws.cell(r, k).border = BOX
                if i == 0:
                    ws.cell(r, k).fill = HFILL
            c = ws.cell(r, a, v)
            c.font, c.alignment = (FH, CENTER) if i == 0 else (F, WRAP)
            if b > a:
                ws.merge_cells(start_row=r, start_column=a, end_row=r, end_column=b)
        lines = max(1 + int(len(str(v)) * 1.15 / w) for v, w in zip(row, wd))
        ws.row_dimensions[r].height = 22 if i == 0 else max(15, 13.5 * lines)
    return r0 + len(rows)


def title(ws, text, sub=None):
    ws['A1'] = text
    ws['A1'].font = FT
    if sub:
        ws['A2'] = sub
        ws['A2'].font = FNOTE


def note(ws, r, text, span=8):
    ws.cell(r, 1, text).font = FNOTE
    ws.cell(r, 1).alignment = WRAP
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=span)
    ws.row_dimensions[r].height = 15 * (1 + len(text) // 130)


# ───────────────────────── Reglas (constantes; las fórmulas de las demás hojas apuntan aquí) ─────────────────────────
R = sheet('Reglas', first=True)
title(R, 'Reglas y constantes del juego', 'Azul = constante tal como está en js/config.js. Cambiar un valor aquí recalcula las hojas que lo usan (precio, puntuación, mejoras, puntos).')
REF = {}
rr = 4


def block(name, items):
    """items: (clave, etiqueta, valor, unidad, explicación)."""
    global rr
    R.cell(rr, 1, name).font = FS
    rr += 1
    for j, h in enumerate(['Parámetro', 'Valor', 'Unidad', 'Qué hace'], 1):
        c = R.cell(rr, j, h)
        c.font, c.fill, c.alignment, c.border = FH, HFILL, CENTER, BOX
    rr += 1
    for key, label, val, unit, why in items:
        R.cell(rr, 1, label).font = F
        c = R.cell(rr, 2, val)
        c.font = FIN
        R.cell(rr, 3, unit).font = F
        R.cell(rr, 4, why).font = F
        R.cell(rr, 4).alignment = WRAP
        for j in range(1, 5):
            R.cell(rr, j).border = BOX
        if key:
            REF[key] = f"Reglas!$B${rr}"
        rr += 1
    rr += 1


P, U, RU, RA, PR, TO, K = D['PRICE'], D['UPG'], D['RULES'], D['RACE'], D['PRO'], D['TOUR'], D['K']
# pesos de carScore (js/config.js): no se exportan, así que van aquí y se comprueban contra la puntuación del juego
W = {'turbo': 0.5, 'power': 0.15, 'lat': 12, 'brake': 3, 'ram': 30, 'awd': 15}
block('Precio de los vehículos (PRICE)', [
    ('stars0', 'Precio en estrellas del más sencillo', P['stars0'], '★', 'El vehículo de salida es gratis; el siguiente por prestaciones cuesta esto.'),
    ('starStep', 'Estrellas por puesto', P['starStep'], '★', 'Lo que sube el precio por cada puesto en la lista ordenada por prestaciones.'),
    ('eur0', 'Precio en euros del más sencillo', P['eur0'], '€', 'Compra con dinero real: DESACTIVADA en el juego (PAYMENTS.enabled = false).'),
    ('eurStep', 'Euros por puesto', P['eurStep'], '€', ''),
    (None, 'Monedas por estrella', P['coinsPerStar'], 'monedas', 'Canje de monedas del juego por estrellas.'),
])
block('Puntuación de prestaciones (carScore): ordena el catálogo y fija el puesto', [
    (None, 'Punta', 1, '× km/h', 'Puntuación = punta + punta con turbo × peso + potencia × peso + agarre × peso + freno × peso + aguante × peso + tracción × peso.'),
    ('wTurbo', 'Punta con turbo', W['turbo'], '× km/h', ''),
    ('wPower', 'Potencia', W['power'], '× W/kg', ''),
    ('wLat', 'Agarre lateral', W['lat'], '× m/s', ''),
    ('wBrake', 'Freno', W['brake'], '× m/s²', ''),
    ('wRam', 'Aguante a los golpes', W['ram'], '× (0-1)', ''),
    ('wAwd', 'Tracción con mal tiempo', W['awd'], '× (0-1)', ''),
])
g = U['gain']
block('Mejoras (UPG): hasta 5 niveles por apartado, pagados con estrellas', [
    ('upMax', 'Niveles por apartado', U['max'], 'niveles', 'Apartados: ' + ', '.join(n for _, n in U['parts']) + '.'),
    ('gAcc', 'Aceleración: potencia por nivel', g['acc'], 'fracción', 'Potencia × (1 + ganancia × nivel).'),
    ('gHan', 'Manejo: agarre lateral por nivel', g['han'], 'fracción', ''),
    ('gBrk', 'Freno por nivel', g['brk'], 'fracción', ''),
    ('gTurV', 'Turbo: punta con turbo por nivel', g['turV'], 'fracción', ''),
    ('gTurD', 'Turbo: duración por nivel', g['turD'], 'fracción', ''),
    ('upRank', 'Puestos por cada estrella extra de coste', 14, 'puestos', 'Coste de un nivel = 1, 1, 2, 2, 3 ★ (niveles 1 a 5) + 1 ★ por cada 14 puestos del vehículo.'),
    ('colRank', 'Puestos por cada estrella extra en COLORES', 20, 'puestos', 'Cada nivel de COLORES abre un diseño: 1 ★ + 1 ★ por cada 20 puestos.'),
])
block('Turbo y toques (RULES)', [
    (None, 'Carga completa conduciendo limpio', RU['chargeTime'], 's', 'Sin racha.'),
    (None, 'Racha limpia para la carga máxima', RU['streakTime'], 's', 'Segundos sin toques.'),
    (None, 'Carga extra con racha completa', RU['streakBoost'], 'fracción', ''),
    (None, 'Carga mínima para activar', RU['turboMin'], 'fracción', ''),
    (None, 'Turbo perdido en un roce lateral', RU['hitSide'], 'fracción', 'Sólo cuentan los toques que da el jugador.'),
    (None, 'Turbo perdido en un alcance', RU['hitRear'], 'fracción', ''),
    (None, 'Pausa de carga tras un toque', RU['hitPause'], 's', ''),
    (None, 'Carga por adelantamiento apurado', RU['nearMiss'], 'fracción', ''),
    (None, 'Monedas por cada 100 m', RU['coinPer100m'], 'monedas', 'Premio por distancia al acabar.'),
    (None, 'Toques máximos para ★★★', D['STARS']['hits3'], 'toques', 'En los países.'),
])
block('Carrera con rivales (RACE): callejera, míticos y especialidades', [
    (None, 'Rivales en parrilla', RA['rivals'], 'vehículos', 'El jugador sale el último (2 columnas × 3 filas).'),
    (None, 'Ritmo de los rivales (mín.)', RA['skill'][0], '× serie', ''),
    (None, 'Ritmo de los rivales (máx.)', RA['skill'][1], '× serie', ''),
    (None, '«Goma» de velocidad', RA['band'], 'fracción', f"Entre {RA['bandFrom']} y {RA['bandTo']} m de distancia al jugador."),
    (None, 'Margen tras el primer rival: callejera', RA['grace'], 's', 'Después se acaba como último.'),
    (None, 'Margen tras el primer rival: míticos y países', RA['mythGrace'], 's', ''),
    (None, 'Monedas por puesto (1.º a 6.º)', ' / '.join(map(str, RA['coins'])), 'monedas', f"× (1 + {RA['cityK']} × nivel). En míticos, × {RA['mythK']}."),
    (None, 'Estrellas por puesto en míticos (1.º a 6.º)', ' / '.join(map(str, RA['mythStars'])), '★', ''),
    (None, 'Estrellas por podio en callejera', RA['podiumStars'], '★', f"Entre los {RA['podium']} primeros."),
    (None, 'Apuestas (monedas del juego)', ' / '.join(map(str, RA['bets'])), 'monedas', 'Pago: ×2 al 1.º, se devuelve al 2.º, se pierde del 3.º en adelante. Sólo en callejera; nunca dinero real.'),
    (None, 'Toques que hacen salir a la patrulla', RA['heatHits'], 'toques', 'Sólo en callejera.'),
    (None, 'Velocidad de la patrulla', RA['copSpeed'], '× punta del jugador', ''),
    (None, 'Detención', RA['bustTime'], 's', f"Con la patrulla a menos de {RA['copNear']} m y el jugador por debajo del {int(RA['bustV'] * 100)} % de su punta."),
    (None, 'Premio por despistarla', RA['escape'], 'monedas', f"{RA['escapeDist']} m de ventaja durante {RA['escapeTime']} s."),
])
block('Modo PRO: gasolina, neumáticos y boxes (PRO)', [
    (None, 'Vueltas a elegir', ' / '.join('de serie' if v == 0 else str(v) for v in PR['laps']), 'vueltas', f"Tope de {PR['maxKm']} km por carrera."),
    (None, 'Boxes desde', PR['pitLaps'], 'vueltas', f"O desde {PR['pitKm']} km de carrera. Sólo en PRO, carrera única o torneo, circuitos cerrados de asfalto."),
    (None, 'Gasolina de salida', ' / '.join(f'{int(v * 100)} %' for v in PR['fuel']), 'del depósito', f"El depósito lleno da para la carrera con un {int((PR['fuelMargin'] - 1) * 100)} % de margen."),
    (None, 'Gasto con turbo', PR['fuelTurbo'], '× normal', ''),
    (None, 'Potencia sin gasolina', PR['dry'], 'fracción', ''),
    (None, 'Velocidad en la calle de boxes', PR['pitV'], 'm/s', '≈ 80 km/h.'),
    (None, 'Parada: tiempo base', PR['pitBase'], 's', 'Más lo que más tarde: ruedas o repostaje (se hacen a la vez).'),
    (None, 'Parada: cambio de ruedas', PR['pitTyres'], 's', ''),
    (None, 'Parada: repostaje', PR['pitFuel'], 's', 'Por cada 10 % de la distancia de carrera.'),
    (None, 'Sanción por exceso de velocidad en boxes', PR['pitPen'], 's', f"Al pasar la línea del limitador a más de {PR['pitV'] + PR['pitOver']} m/s (entrada manual)."),
    (None, 'Premio en PRO', PR['prizeK'], '× monedas', ''),
    (None, 'Ritmo de los rivales en FÁCIL', PR['easyPace'], '× ritmo', ''),
    (None, 'Equilibrio de prestaciones', PR['bop'], 'fracción', 'Cada rival corre con las prestaciones del jugador en esta parte y con las suyas en el resto.'),
])
rr_ty = rr
R.cell(rr, 1, 'Neumáticos (PRO.tyres)').font = FS
rr = table(R, rr + 1, ['Compuesto', 'Agarre de nuevos', 'Duración (parte de la carrera)', 'Uso'],
           [[t['name'], t['grip'], t['life'], 'Sólo rinden con la pista mojada; en seco se deshacen.' if t.get('wet') else ''] for t in PR['tyres']],
           fonts={2: FIN, 3: FIN}, fmts={3: '0%'}, filt=False, zebra=False) + 2
block('Torneos (TOUR)', [
    ('pts1', 'Puntos del 1.º', TO['points'][0], 'puntos', 'Puntos por puesto: ' + ' / '.join(map(str, TO['points'])) + '.'),
    (None, 'Monedas por carrera (podio)', ' / '.join(map(str, TO['coins'])), 'monedas', ''),
    (None, 'Estrellas por carrera (podio)', ' / '.join(map(str, TO['stars'])), '★', ''),
])
dn = D['DAYNIGHT']
block('Carretera y ciclo del día', [
    (None, 'Carriles', K['LANES'], 'carriles', f"De {K['LANE_W']} m, con arcén de {K['SHOULDER']} m a cada lado."),
    (None, 'Longitud de una etapa', K['STAGE_LEN'], 'm', f"Un país son {K['MIS_STAGES']} etapas (ciudades)."),
    (None, 'Ciclo día-noche', dn['cycle'], 's', f"Día {dn['day']} s · atardecer {dn['dusk']} s · noche {dn['night']} s · amanecer {dn['dawn']} s. Avanza durante la partida en los países."),
    (None, 'Radio mínimo de curva para la física', K['R_PHYS'], 'm', 'Las curvas más cerradas del trazado se conducen como si tuvieran este radio.'),
])
for j, w in enumerate([46, 22, 18, 95], 1):
    R.column_dimensions[col(j)].width = w
R.freeze_panes = 'A4'

# ───────────────────────── Vehículos ─────────────────────────
V = wb.create_sheet('Vehículos', 0)
V.sheet_view.showGridLines = False
title(V, 'Vehículos', 'Una fila por vehículo, ordenados por puesto (prestaciones). Negro = dato del juego · fórmulas = se recalculan con la hoja Reglas.')
sound = {}
for m in re.finditer(r'^\| ([^|]+?) \| ([^|]+?) \| [^|]+ \| [^|]+ \| [^|]+ \| [^|]+ \| ([^|]+?) \|$', README, re.M):
    sound[m.group(2).split(' · ')[0].strip().replace('**', '')] = m.group(3).strip()
VH = ['Puesto', 'ID', 'Vehículo', 'Descripción', 'Sección', 'Tipo', 'Punta (km/h)', 'Punta con turbo (km/h)', 'Duración del turbo (s)', 'Potencia (W/kg)',
      'Agarre lateral (m/s)', 'Freno (m/s²)', 'Tracción con mal tiempo (0-1)', 'Aguante a los golpes (0-1)', 'Eléctrico', 'Motor', 'Ralentí (rpm)', 'Corte (rpm)',
      'Sonido del motor', 'Diseños', 'Puntuación de prestaciones', 'Precio (★)', 'Precio (€)', 'Potencia con mejoras (W/kg)', 'Agarre con mejoras (m/s)',
      'Freno con mejoras (m/s²)', 'Punta con turbo y mejoras (km/h)', 'Turbo con mejoras (s)', 'Coste de las 4 mejoras al máximo (★)', 'Coste por diseño nuevo (★)']
cars = sorted(D['cars'], key=lambda c: c['rank'])
r0 = 4
rows = []
for i, c in enumerate(cars):
    r = r0 + 1 + i
    rows.append([
        c['rank'], c['id'], c['name'], c['tag'], c['cat'], c['type'], c['vmax'], c['turboVmax'], c['turboDur'], c['power'], c['lat'], c['brake'], c['awd'], c['ram'],
        SI(c['ev']), c['cfg'], c['idle'], c['red'], sound.get(c['name'], ''), c['ncol'],
        f"=G{r}+H{r}*{REF['wTurbo']}+J{r}*{REF['wPower']}+K{r}*{REF['wLat']}+L{r}*{REF['wBrake']}+N{r}*{REF['wRam']}+M{r}*{REF['wAwd']}",
        f"=IF(A{r}=0,0,{REF['stars0']}+(A{r}-1)*{REF['starStep']})",
        f"=IF(A{r}=0,0,{REF['eur0']}+(A{r}-1)*{REF['eurStep']})",
        f"=J{r}*(1+{REF['gAcc']}*{REF['upMax']})", f"=K{r}*(1+{REF['gHan']}*{REF['upMax']})", f"=L{r}*(1+{REF['gBrk']}*{REF['upMax']})",
        f"=H{r}*(1+{REF['gTurV']}*{REF['upMax']})", f"=I{r}*(1+{REF['gTurD']}*{REF['upMax']})",
        f"=4*(9+{REF['upMax']}*INT(A{r}/{REF['upRank']}))", f"=1+INT(A{r}/{REF['colRank']})",
    ])
    # comprobación contra el juego: puntuación y precio
    sc = c['vmax'] + c['turboVmax'] * W['turbo'] + c['power'] * W['power'] + c['lat'] * W['lat'] + c['brake'] * W['brake'] + c['ram'] * W['ram'] + c['awd'] * W['awd']
    assert abs(sc - c['score']) < 0.06, ('puntuación distinta de la del juego', c['id'], sc, c['score'])
    st = 0 if c['rank'] == 0 else P['stars0'] + (c['rank'] - 1) * P['starStep']
    eu = 0 if c['rank'] == 0 else P['eur0'] + (c['rank'] - 1) * P['eurStep']
    assert st == c['stars'] and abs(eu - c['eur']) < 0.006, ('precio distinto del juego', c['id'], st, c['stars'], eu, c['eur'])
vend = table(V, r0, VH, rows, widths=[8, 14, 26, 34, 13, 16, 9, 11, 10, 10, 10, 9, 11, 11, 9, 16, 9, 9, 46, 8, 12, 8, 9, 11, 10, 10, 12, 10, 13, 10],
             fmts={21: '0.0', 23: '#,##0.00', 24: '0.0', 25: '0.00', 26: '0.00', 27: '0.0', 28: '0.00'}, wrap=(4, 19))
V.freeze_panes = V.cell(r0 + 1, 4)
V.cell(r0, 22).comment = Comment('El vehículo de salida (puesto 0) es gratis. Cada puesto suma lo que diga la hoja Reglas.', 'Vía Rápida')
V.cell(r0, 29).comment = Comment('Aceleración, manejo, freno y turbo, 5 niveles cada uno: 1+1+2+2+3 ★ por apartado, más 1 ★ por nivel por cada 14 puestos del vehículo. Fórmula escrita para 5 niveles.', 'Vía Rápida')
V.cell(r0, 19).comment = Comment('Descripción del perfil de sonido, tomada de la tabla de vehículos de via-rapida/README.md.', 'Vía Rápida')
V.cell(r0, 13).comment = Comment('Parte del agarre perdido por lluvia, nieve o polvo que el vehículo recupera (tracción total). 0 = ninguna.', 'Vía Rápida')
V.cell(r0, 14).comment = Comment('Cuánto aguanta un golpe sin perder velocidad ni turbo (vehículos pesados). 1 = nada lo frena.', 'Vía Rápida')

# ───────────────────────── Circuitos (trazados de autor) ─────────────────────────
C = wb.create_sheet('Circuitos', 1)
C.sheet_view.showGridLines = False
title(C, 'Circuitos: míticos y especialidades', 'Trazados de autor. Se corren contra 5 rivales, sin tráfico, en los cuatro modos y en sentido normal o invertido. Los míticos son aproximaciones hechas de memoria; las especialidades son pistas inventadas.')
CH = ['Grupo', 'ID', 'Circuito', 'Dónde', 'Nivel (0-7)', 'Formato', 'Vueltas de serie', 'Longitud (m)', 'Distancia de carrera (km)', 'Firme', 'Protección lateral',
      'Curvas', 'A izquierdas', 'A derechas', 'Curvas lentas (radio < 60 m)', 'Radio mínimo del trazado (m)', 'Peralte máximo (°)', 'Desnivel (m)', 'Pendiente máxima (%)',
      'Pendiente mínima (%)', 'Agarre del firme (1 = seco)', 'Tierra o nieve suelta (0-1)', 'Tiempo de serie', 'Entornos del recorrido', 'Calle de boxes', 'Premio del 1.º (monedas)', 'Torneos']
rows = []
for i, t in enumerate(D['tracks']):
    r = r0 + 1 + i
    rows.append([t['group'], t['id'], t['name'], t['place'], t['lvl'], 'Circuito cerrado' if t['loop'] else 'De punta a punta', t['laps'], t['len'], f'=G{r}*H{r}/1000', t['surf'],
                 {'tyres': 'neumáticos', 'wall': 'muro', 'berm': 'talud de tierra', 'snow': 'talud de nieve'}.get(t['rail'], t['rail']), t['curves'], t['left'], t['right'], t['slow'],
                 max(t['rmin'], K['R_PHYS']), t['bank'], t['drop'], t['slUp'], t['slDown'], t['grip'], t['loose'], t['sky'], t['zones'], SI(t['pits']), t['prize1'], t['cups']])
table(C, r0, CH, rows, widths=[17, 13, 24, 28, 8, 16, 9, 10, 11, 16, 14, 8, 9, 9, 11, 11, 9, 9, 10, 10, 10, 10, 32, 40, 8, 10, 44],
      fmts={9: '0.0', 17: '0.0', 19: '0.0', 20: '0.0', 21: '0.00'}, wrap=(4, 23, 24, 27))
C.freeze_panes = C.cell(r0 + 1, 4)
C.cell(r0, 16).comment = Comment(f"Radio de la curva más cerrada tal como está dibujada. La física no baja de {K['R_PHYS']} m.", 'Vía Rápida')
C.cell(r0, 25).comment = Comment('Circuitos cerrados de asfalto. La parada sólo se usa en conducción PRO, carrera única o torneo, desde 10 vueltas o 60 km.', 'Vía Rápida')
C.cell(r0, 26).comment = Comment('En trayectoria, con las vueltas de serie y conducción fácil. En carrera única escala con las vueltas elegidas y ×1,25 en PRO.', 'Vía Rápida')
C.cell(r0, 7).comment = Comment('En carrera única y torneo se pueden elegir 3, 5, 10, 15 o 20 vueltas (tope de 160 km); los trazados de punta a punta son siempre de una pasada.', 'Vía Rápida')

# ───────────────────────── Países ─────────────────────────
PA = wb.create_sheet('Países', 2)
PA.sheet_view.showGridLines = False
title(PA, 'Países: circuitos de carretera abierta', 'Cada país es un recorrido de tres ciudades (12 km) con tráfico. En trayectoria se corre contra el reloj, con una bifurcación a mitad de la primera etapa: el ramal izquierdo lleva a la ciudad alternativa.')
PH = ['Continente', 'ID', 'País', 'Nivel (0-7)', 'Orden en el continente', 'Etapa 1', 'Etapa 2', 'Etapa 3', 'Alternativa (ramal izquierdo)', 'Tiempo en etapa 1', 'Tiempo en etapa 2',
      'Tiempo en etapa 3', 'Distancia (km)', 'Tiempo de salida (s)', 'Tiempo por control (s)', 'Tiempo total (s)', 'Sobrante para ★★ (s)', 'Sobrante para ★★★ (s)',
      'Premio 1.ª vez (monedas)', 'Premio al repetir (monedas)', 'Monedas por la 1.ª ★★', 'Monedas por la 1.ª ★★★', 'Agarre mínimo del recorrido', 'Callejera: ciudad',
      'Callejera: premio del 1.º (monedas)', 'Callejera: multa si te detienen (monedas)', 'Torneos']
rows = []
for i, p in enumerate(D['countries']):
    r = r0 + 1 + i
    rows.append([p['cont'], p['id'], p['country'], p['lvl'], p['pos'], p['c1'], p['c2'], p['c3'], p['alt'], p['sky1'], p['sky2'], p['sky3'], p['km'], p['start'], p['bonus'],
                 f'=N{r}+2*O{r}', p['s2'], p['s3'], p['rewFirst'], p['rewRep'], p['coin2'], p['coin3'], p['gripMin'], p['c3'], p['street1'], p['fine'], p['cups']])
table(PA, r0, PH, rows, widths=[12, 6, 22, 8, 10, 20, 20, 20, 20, 30, 30, 30, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 20, 12, 12, 30],
      fmts={23: '0.00'}, wrap=(10, 11, 12, 27))
PA.freeze_panes = PA.cell(r0 + 1, 4)
PA.cell(r0, 16).comment = Comment('Salida + 2 controles de paso (uno al final de cada una de las dos primeras etapas).', 'Vía Rápida')
PA.cell(r0, 17).comment = Comment('Segundos que deben quedar en el reloj al cruzar la meta. La ★★★ pide además 5 toques como mucho.', 'Vía Rápida')
PA.cell(r0, 24).comment = Comment('La carrera callejera es un sprint nocturno de 4 km en la ciudad final de cada país.', 'Vía Rápida')

# ───────────────────────── Ciudades ─────────────────────────
CI = wb.create_sheet('Ciudades', 3)
CI.sheet_view.showGridLines = False
title(CI, 'Ciudades (etapas de los países)', 'Parámetros de entorno de cada etapa. Agarre: 1 = asfalto seco. Lluvia, nieve, polvo, mojado, noche, ciudad y montaña: de 0 a 1.')
IH = ['Continente', 'País', 'Papel', 'Ciudad', 'Tiempo que hace', 'Carretera', 'Agarre', 'Lluvia', 'Nieve', 'Polvo', 'Asfalto mojado', 'Niebla: empieza (m)', 'Niebla: tapa (m)',
      'Noche', 'Túneles (frecuencia)', 'Puentes (frecuencia)', 'Puente colgante', 'Farolas', 'Densidad urbana', 'Montaña', 'Relieve (m)', 'Monumentos']
rows = [[x['cont'], x['country'], x['role'], x['name'], x['sky'], x['road'], x['grip'], x['rain'], x['snow'], x['dust'], x['wet'], x['fogNear'], x['fogFar'], x['night'], x['tunnel'],
         x['bridge'], SI(x['susp']), SI(x['lamps']), x['city'], x['mtn'], x['amp'], x['mon']] for x in D['cities']]
table(CI, r0, IH, rows, widths=[12, 20, 24, 22, 34, 34, 8, 8, 8, 8, 9, 10, 10, 8, 11, 11, 10, 8, 9, 9, 9, 11], wrap=(5, 6))
CI.freeze_panes = CI.cell(r0 + 1, 5)

# ───────────────────────── Torneos ─────────────────────────
T = wb.create_sheet('Torneos', 4)
T.sheet_view.showGridLines = False
title(T, 'Torneos', 'Varias carreras seguidas con los mismos 5 rivales y puntos por puesto. El vehículo, las vueltas, la conducción y las condiciones se fijan al empezar.')
rows = [[q['group'], q['id'], q['name'], q['n'], f"=D{r0 + 1 + i}*{REF['pts1']}", q['races']] for i, q in enumerate(D['cups'])]
table(T, r0, ['Grupo', 'ID', 'Torneo', 'Carreras', 'Puntos máximos', 'Carreras (en orden)'], rows, widths=[18, 14, 30, 10, 10, 130], wrap=(6,))
T.freeze_panes = T.cell(r0 + 1, 4)

# ───────────────────────── Modos de juego ─────────────────────────
M = wb.create_sheet('Modos de juego', 1)
M.sheet_view.showGridLines = False
title(M, 'Modos de juego y características', 'El formato se elige en CORRER; los torneos tienen su entrada propia en INICIO. Fuente: via-rapida/README.md y js/config.js.')
M.cell(3, 1, 'Formatos').font = FS
MH = ['Modo', 'Dónde se juega', 'Rivales', 'Tráfico', 'Límite de tiempo', 'Vueltas', 'Premio', 'Estrellas y progreso', 'Particularidades']
mrows = [
    ['TRAYECTORIA · países', '39 países (5 continentes)', 'No', 'Sí', 'Sí: tiempo de salida más un control por etapa (hoja Países)', 'No: 3 etapas, 12 km',
     'Monedas por completar (más la primera vez), por distancia y por cada estrella nueva', '1 a 3 ★ según los segundos sobrantes y los toques. Ganar abre el país siguiente del continente',
     'Bifurcación a mitad de la primera etapa (dos ramales, ciudad alternativa). Ciclo día-noche durante la partida. Señales, vallas publicitarias y monumentos de cada ciudad'],
    ['TRAYECTORIA · carrera callejera', 'Ciudad final de cada país (39)', '5', 'Sí', 'No: 40 s para llegar cuando cruza el primer rival', 'No: sprint de 4 km',
     'Monedas por puesto (250 / 150 / 80 / 40 / 20 / 0, más según el nivel)', '1 ★ al monedero por acabar en el podio',
     'Siempre de noche. Apuestas con monedas del juego. A los 3 toques sale una patrulla: si te detiene, acabas último, pierdes la apuesta y pagas multa'],
    ['TRAYECTORIA · míticos y especialidades', '12 míticos y 8 pistas de especialidad (hoja Circuitos)', '5', 'No', 'No: 60 s para llegar cuando cruza el primer rival', 'Las de serie de cada circuito',
     'Monedas por puesto, el doble que en callejera', '★★★ al 1.º, ★★ al podio, ★ por cruzar la meta. El podio abre el circuito siguiente de su grupo',
     'Trazado de autor con curvas cerradas, carteles de frenada y aviso de curva lenta. Cada especialidad (karting, óvalos, tierra, hielo y nieve) tiene su cadena de desbloqueo'],
    ['CONTRARRELOJ', 'Países, míticos y especialidades', 'No', 'No', 'No', 'Las de serie', 'Sólo las monedas recogidas en pista',
     'No cambia el progreso. Guarda la marca de cada recorrido (mejor vuelta en circuitos de varias vueltas; tiempo total en el resto)', 'Sentido normal e invertido tienen marca aparte. La marca es la misma con cualquier condición (noche, niebla)'],
    ['CARRERA ÚNICA · circuito', 'Míticos y especialidades', '5', 'No', 'No: 60 s tras el primero', 'De serie, 3, 5, 10, 15 o 20 (tope de 160 km)', 'Monedas por puesto, según las vueltas; ×1,25 en PRO',
     'No cambia el progreso de la trayectoria', 'En PRO y carreras largas (10 vueltas o 60 km) en circuitos cerrados de asfalto: gasolina, neumáticos y parada en boxes'],
    ['CARRERA ÚNICA · país', '39 países', '5', 'Sí', 'No: 60 s tras el primero', 'No: 3 etapas, 12 km', 'Monedas y estrellas por puesto, como en los míticos', 'No cambia el progreso de la trayectoria',
     'Sin bifurcación, sin patrulla y sin apuestas. Los controles sólo marcan el tiempo. Sin boxes'],
    ['TORNEO', '19 torneos (hoja Torneos)', '5, los mismos en todas las carreras', 'Sólo en los de países', 'No: 60 s tras el primero', 'Las elegidas al empezar (en circuitos)',
     'Por carrera: 400 / 250 / 120 monedas y 2 / 1 / 1 ★ al podio', 'Puntos 10-6-4-3-2-1 por carrera y clasificación final',
     'Siempre en sentido normal. Vehículo, vueltas, conducción y condiciones se fijan al empezar. Se puede salir y continuar; una carrera abandonada se repite'],
]
e = table(M, 4, MH, mrows, widths=[30, 30, 14, 12, 28, 24, 34, 40, 62], wrap=tuple(range(1, 10)), filt=False)
M.cell(e + 2, 1, 'Reglas de carrera (se eligen bajo las pistas, en CORRER o TORNEOS)').font = FS
rrows = [
    ['SENTIDO', 'NORMAL · INVERTIDO', 'Todos los formatos salvo callejera y torneo', 'Recorre el trazado al revés. En los países la carretera se genera para el nuevo orden de ciudades'],
    ['VUELTAS', 'DE SERIE · 3 · 5 · 10 · 15 · 20', 'Carrera única y torneo, en circuitos cerrados', 'Tope de 160 km por carrera. Los trazados de punta a punta son de una pasada'],
    ['CONDUCCIÓN', 'FÁCIL · PRO', 'Todos (también en AJUSTES)', 'FÁCIL: el coche frena solo para la curva y no hay gasolina ni neumáticos; los rivales corren un 2,5 % más despacio. PRO: frena el jugador y hay estrategia en carreras largas'],
    ['GASOLINA', '35 % · 50 % · 75 % · 100 %', 'PRO, en carreras con boxes', 'Carga de salida. Lleno, el coche acelera y agarra algo menos. Con el turbo se gasta un 50 % más'],
    ['NEUMÁTICOS', 'BLANDOS · MEDIOS · DUROS · LLUVIA', 'PRO, en carreras con boxes', 'Más agarre o más duración (hoja Reglas). Pasado el 70 % de desgaste pierden agarre deprisa'],
    ['BOXES', 'ENTRADA MANUAL · ENTRADA GUIADA', 'PRO, en carreras con boxes (también en AJUSTES)', 'Manual: hay que frenar a 80 km/h y entrar por el lado de boxes; pasarse de velocidad son 3 s de sanción. Guiada: el coche frena y entra solo'],
    ['CONDICIONES', 'DE SERIE · NOCHE · NIEBLA · NOCHE Y NIEBLA', 'Todos los formatos (en callejera, sólo DE SERIE o NIEBLA)', 'Sólo visual: no cambia agarre, rivales, estrellas ni marcas. La niebla acorta la vista a unos 250 m y enciende faros y farolas'],
    ['APUESTA', '0 · 100 · 250 · 500 monedas', 'Carrera callejera', 'Monedas del juego, nunca dinero real. Paga el doble al 1.º y devuelve lo apostado al 2.º'],
]
SP4 = [(1, 1), (2, 2), (3, 5), (6, 9)]
e = spanned(M, e + 3, ['Regla', 'Valores', 'Disponible en', 'Qué cambia'], rrows, SP4)
M.cell(e + 2, 1, 'Disciplinas del menú CORRER').font = FS
cont = {x['name']: x['n'] for x in D['continents']}
lands = sum(x['n'] for x in D['continents'] if not x['myth'])
drows = [
    ['PAÍSES', lands, 'Asfalto, carretera abierta', 'Europa, América, Asia, África y Oceanía. Tres ciudades por país, con su tiempo, su carretera y sus monumentos'],
    ['CALLEJERAS', lands, 'Asfalto, ciudad de noche', 'Una por país: sprint con rivales, tráfico, apuestas y patrulla'],
    ['MÍTICOS', cont['MÍTICOS'], 'Asfalto, trazado de autor', 'Circuitos y carreras legendarias, aproximados de memoria. Once tienen calle de boxes'],
    ['KARTING', cont['KARTING'], 'Asfalto de kartódromo, protección de neumáticos', 'Pistas inventadas, cortas y reviradas'],
    ['ÓVALOS DE TIERRA', cont['ÓVALOS DE TIERRA'], 'Arcilla, muro exterior', 'Óvalos peraltados con menos agarre'],
    ['TIERRA', cont['TIERRA'], 'Grava y tierra, taludes', 'Un circuito y un tramo de punta a punta'],
    ['HIELO Y NIEVE', cont['HIELO Y NIEVE'], 'Hielo y nieve, taludes de nieve', 'El agarre más bajo del juego'],
]
e = spanned(M, e + 3, ['Disciplina', 'Pistas', 'Firme', 'Qué es'], drows, SP4)
M.cell(e + 2, 1, 'Ajustes y otras características').font = FS
arows = [
    ['Control', 'Giro inclinando el móvil como un volante (GIRO: SUAVE / MEDIO / RÁPIDO, INVERTIR GIRO); acelerador automático; botones FRENO y TURBO'],
    ['Turbo', 'Se carga conduciendo sin toques (más deprisa con racha limpia y adelantamientos apurados). Un toque quita carga y detiene la recarga 3 s'],
    ['Vista', 'EXTERIOR o desde el volante (cabina propia por tipo de vehículo)'],
    ['Calidad', 'ALTA (posprocesado «de cine» y sombras reales; baja sola si el móvil no llega), BAJA y AHORRO (30 imágenes por segundo)'],
    ['Vibración', 'TODO / SÓLO GOLPES / NO. Golpes, pianos y arcén, roce con la valla y frenada. Sólo en Android (Safari de iPhone no tiene la API)'],
    ['Sonido y música', 'SONIDO: SÍ / NO. Un perfil de motor por vehículo y música orquestal en el menú, todo sintetizado'],
    ['Idioma', 'ENGLISH (por defecto) y ESPAÑOL'],
    ['Economía', 'Monedas (premios, mejoras) y estrellas (compra de vehículos y mejoras). Compra con dinero real: desactivada'],
    ['Mejoras', 'Aceleración, manejo, freno, turbo y colores: 5 niveles por vehículo (hoja Reglas y columnas de mejoras en Vehículos)'],
    ['Rivales', 'Salen de la misma clase que el vehículo del jugador y sus prestaciones se acercan un 85 % a las suyas'],
    ['Modo pruebas', f"TEST_UNLOCK = {'true' if K['TEST_UNLOCK'] else 'false'} en js/config.js: con true, todos los vehículos y pistas están abiertos. Debe ir en false antes de publicar"],
]
spanned(M, e + 3, ['Característica', 'Detalle'], arows, [(1, 1), (2, 9)])

# ───────────────────────── Resumen ─────────────────────────
S = wb.create_sheet('Resumen', 0)
S.sheet_view.showGridLines = False
title(S, 'Vía Rápida · datos del juego' + (f' · versión {VERSION}' if VERSION else ''),
      'Generado desde el código del juego (js/config.js, js/atlas/, js/layout.js, js/audio.js) con via-rapida-app/tools/datos/. Para actualizarlo, volver a ejecutar esas herramientas.')
S.cell(4, 1, 'Contenido').font = FS
nv, nc, npa, nci, nt = len(cars), len(D['tracks']), len(D['countries']), len(D['cities']), len(D['cups'])
idx = [
    ['Vehículos', f"=COUNTA('Vehículos'!B{r0 + 1}:B{r0 + nv})", 'Prestaciones, motor, precio (fórmula) y valores con las mejoras al máximo (fórmula)'],
    ['Modos de juego', len(mrows), 'Formatos, reglas de carrera, disciplinas y ajustes'],
    ['Circuitos', f"=COUNTA(Circuitos!B{r0 + 1}:B{r0 + nc})", 'Míticos y especialidades: longitud, vueltas, firme, curvas, desnivel, agarre, boxes y torneos'],
    ['Países', f"=COUNTA('Países'!B{r0 + 1}:B{r0 + npa})", 'Ciudades de cada país, tiempos, premios, umbrales de estrellas y carrera callejera'],
    ['Ciudades', f"=COUNTA(Ciudades!D{r0 + 1}:D{r0 + nci})", 'Entorno de cada etapa: tiempo que hace, carretera, agarre, lluvia, nieve, niebla, túneles y puentes'],
    ['Torneos', f"=COUNTA(Torneos!B{r0 + 1}:B{r0 + nt})", 'Carreras de cada torneo y puntos máximos'],
    ['Reglas', '', 'Constantes del juego. Las celdas azules alimentan las fórmulas de las demás hojas'],
]
e = table(S, 5, ['Hoja', 'Filas', 'Qué contiene'], idx, widths=[28, 12, 110], fonts={2: FLINK}, wrap=(3,), filt=False, zebra=False)
S.cell(e + 2, 1, 'Vehículos por sección').font = FS
secs = []
for name in ['COCHES', 'MOTOS', 'ESPECIALES', 'LEYENDAS']:
    rs = e + 4 + len(secs)
    secs.append([name, f"=COUNTIF('Vehículos'!$E${r0 + 1}:$E${r0 + nv},A{rs})", f"=MAXIFS('Vehículos'!$G${r0 + 1}:$G${r0 + nv},'Vehículos'!$E${r0 + 1}:$E${r0 + nv},A{rs})".replace('=MAXIFS', '=_xlfn.MAXIFS')])
e2 = table(S, e + 3, ['Sección', 'Vehículos', 'Punta más alta (km/h)'], secs, fonts={2: FLINK, 3: FLINK}, filt=False, zebra=False)
S.cell(e2 + 2, 1, 'Leyenda y unidades').font = FS
leg = [
    'Texto negro: dato tal como está en el juego. Texto azul (hoja Reglas): constante que alimenta fórmulas. Texto verde: fórmula que lee otra hoja.',
    'Velocidades en km/h · potencia en W/kg · agarre lateral en m/s de desplazamiento lateral máximo · freno en m/s² · distancias en metros salvo indicación.',
    'Las prestaciones son las de serie. Las columnas «con mejoras» aplican los 5 niveles de cada apartado.',
    'Los precios en euros son los previstos: la compra con dinero real está desactivada en el juego.',
    'Los circuitos míticos son aproximaciones escritas de memoria (longitudes y desniveles orientativos); las pistas de especialidad son inventadas.',
    'Tiempos, premios y umbrales están ajustados con piloto automático, no con jugadores reales.',
]
for i, t in enumerate(leg):
    c = S.cell(e2 + 3 + i, 1, t)
    c.font, c.alignment = F, WRAP
    S.merge_cells(start_row=e2 + 3 + i, start_column=1, end_row=e2 + 3 + i, end_column=3)
    S.row_dimensions[e2 + 3 + i].height = 28

wb.move_sheet('Reglas', offset=len(wb.sheetnames))
wb.active = 0
for ws in wb.worksheets:
    ws.sheet_properties.tabColor = '1F2A3A'
    for row in ws.iter_rows():
        for c in row:
            if c.value is not None and c.font.name != FONT:
                c.font = F
wb.save(OUT)
print('guardado', OUT, [ws.title for ws in wb.worksheets], 'sonidos casados', sum(1 for c in cars if c['name'] in sound), 'de', len(cars))
