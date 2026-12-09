#!/usr/bin/env python3
"""Mete las tipografías del juego dentro del APK para que funcione sin conexión.
Uso: fuentes.py <carpeta caché> <carpeta assets/madriz>
Descarga (una vez) los subconjuntos latinos de Bungee y Rubik, los copia a assets/madriz/fuentes y cambia en el
index.html empaquetado el enlace a Google Fonts por la hoja local. Sin red y sin caché deja el HTML como está."""
import os, re, shutil, sys, urllib.request

CSS = 'https://fonts.googleapis.com/css2?family=Bungee&family=Rubik:wght@400;500;700;800&display=swap'
UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'


def baja(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
        return r.read()


def prepara(cache):
    hoja = os.path.join(cache, 'fuentes.css')
    if os.path.isfile(hoja):
        return True
    os.makedirs(cache, exist_ok=True)
    try:
        css = baja(CSS).decode('utf8')
        fuera, vistos = [], {}
        for sub, bloque in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', css, re.S):
            if sub not in ('latin', 'latin-ext'):
                continue
            url = re.search(r'url\((https://[^)]+\.woff2)\)', bloque).group(1)
            if url not in vistos:
                vistos[url] = 'f%d.woff2' % len(vistos)
                with open(os.path.join(cache, vistos[url]), 'wb') as f:
                    f.write(baja(url))
            fuera.append(bloque.replace(url, vistos[url]))
        if not fuera:
            raise ValueError('hoja de fuentes vacía')
        with open(hoja, 'w', encoding='utf8') as f:
            f.write('\n'.join(fuera) + '\n')
        return True
    except Exception as e:  # sin red: el juego usará las tipografías del sistema
        print('AVISO: no se han podido bajar las tipografías (%s)' % e)
        return False


def main():
    cache, destino = sys.argv[1], sys.argv[2]
    if not prepara(cache):
        return
    dst = os.path.join(destino, 'fuentes')
    os.makedirs(dst, exist_ok=True)
    for n in os.listdir(cache):
        shutil.copy(os.path.join(cache, n), os.path.join(dst, n))
    p = os.path.join(destino, 'index.html')
    s = open(p, encoding='utf8').read()
    s, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">', '<link rel="stylesheet" href="fuentes/fuentes.css">', s)
    s = re.sub(r'<link rel="preconnect"[^>]*>\n?', '', s)
    if n != 1:
        sys.exit('ERROR: no encuentro el enlace a Google Fonts en index.html')
    open(p, 'w', encoding='utf8').write(s)
    print('tipografías: %d archivos dentro del APK' % (len(os.listdir(dst)) - 1))


main()
