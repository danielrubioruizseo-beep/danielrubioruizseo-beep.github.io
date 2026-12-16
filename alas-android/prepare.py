#!/usr/bin/env python3
"""Prepara la copia del juego que va dentro del APK.

uso: prepare.py <index.html del juego> <carpeta www de salida>

- quita el bloque de la PWA (manifest, iconos): dentro del APK no hay nada que instalar;
- cambia las fuentes de Google por copias locales (latin y latin-ext), para jugar sin conexión;
- marca <html class="app">, que oculta el botón de pantalla completa (la app ya lo está).
"""
import os, re, sys, urllib.request

FONTS = ('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900'
         '&family=Cormorant+Garamond:ital,wght@0,500;1,500;1,600&family=UnifrakturCook:wght@700&display=swap')
UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def main(src, out):
    html = open(src, encoding='utf-8').read()
    html, n1 = re.subn(r'<!-- pwa:start.*?<!-- pwa:end -->\n?', '', html, flags=re.S)
    html, n2 = re.subn(r'<!-- fonts:start.*?<!-- fonts:end -->', '<link rel="stylesheet" href="fonts/fonts.css">', html, flags=re.S)
    html, n3 = re.subn(r'<html lang="es">', '<html lang="es" class="app">', html)
    if (n1, n2, n3) != (1, 1, 1):
        sys.exit('index.html no tiene los bloques esperados (pwa, fonts, <html lang="es">): %s' % ((n1, n2, n3),))

    os.makedirs(os.path.join(out, 'fonts'), exist_ok=True)
    css, keep, names = get(FONTS).decode('utf-8'), [], {}
    for subset, block in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', css, flags=re.S):
        if subset not in ('latin', 'latin-ext'):
            continue
        url = re.search(r'url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)', block).group(1)
        if url not in names:
            family = re.search(r"font-family: '([^']+)'", block).group(1).replace(' ', '')
            style = re.search(r'font-style: (\w+)', block).group(1)
            names[url] = '%s-%s-%s.woff2' % (family, style, subset)
            with open(os.path.join(out, 'fonts', names[url]), 'wb') as f:
                f.write(get(url))
        keep.append(block.replace(url, names[url]).replace('font-display: swap', 'font-display: block'))
    if not keep:
        sys.exit('no se han podido leer las fuentes')
    with open(os.path.join(out, 'fonts', 'fonts.css'), 'w', encoding='utf-8') as f:
        f.write('/* Cinzel, Cormorant Garamond y UnifrakturCook: SIL Open Font License 1.1 */\n' + '\n'.join(keep) + '\n')
    with open(os.path.join(out, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print('www listo: index.html + %d fuentes' % len(names))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
