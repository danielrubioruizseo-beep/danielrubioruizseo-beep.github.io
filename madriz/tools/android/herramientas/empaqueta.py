#!/usr/bin/env python3
"""Junta el APK final (recursos de aapt2 + classes.dex) y lo deja alineado, como haría zipalign.
Uso: empaqueta.py base.apk classes.dex salida.apk   |   empaqueta.py --comprueba archivo.apk
Android exige que resources.arsc vaya sin comprimir y alineado a 4 bytes (apps con targetSdk 30 o más)."""
import struct, sys, zipfile

SIN_COMPRIMIR = ('.arsc', '.png', '.jpg', '.jpeg', '.woff2', '.webp', '.mp3', '.ogg')
FECHA = (2020, 1, 1, 0, 0, 0)


def orden(n):
    return (0 if n == 'AndroidManifest.xml' else 1 if n.endswith('.dex') else 2 if n == 'resources.arsc' else 3, n)


def junta(base, dex, salida):
    with zipfile.ZipFile(base) as z:
        datos = {i.filename: z.read(i) for i in z.infolist() if not i.is_dir()}
    datos['classes.dex'] = open(dex, 'rb').read()
    with zipfile.ZipFile(salida, 'w') as z:
        for n in sorted(datos, key=orden):
            zi = zipfile.ZipInfo(n, FECHA)
            zi.create_system = 0
            zi.external_attr = 0
            if n.lower().endswith(SIN_COMPRIMIR):
                zi.compress_type = zipfile.ZIP_STORED
                # Campo extra 0xD935 (el de zipalign): 2 bytes con la alineación y el relleno que haga falta.
                ini = z.fp.tell() + 30 + len(n.encode('utf8')) + 6
                zi.extra = struct.pack('<HHH', 0xD935, 2 + (-ini) % 4, 4) + b'\0' * ((-ini) % 4)
                z.writestr(zi, datos[n])
            else:
                zi.compress_type = zipfile.ZIP_DEFLATED
                z.writestr(zi, datos[n], zipfile.ZIP_DEFLATED, 9)


def comprueba(apk):
    mal = 0
    with open(apk, 'rb') as f, zipfile.ZipFile(apk) as z:
        for i in z.infolist():
            if i.compress_type != zipfile.ZIP_STORED:
                if i.filename == 'resources.arsc':
                    mal += 1
                    print('  ERROR resources.arsc comprimido')
                continue
            f.seek(i.header_offset + 26)
            n, m = struct.unpack('<HH', f.read(4))
            if (i.header_offset + 30 + n + m) % 4:
                mal += 1
                print('  ERROR sin alinear:', i.filename)
        print('alineación: %s (%d entradas)' % ('correcta' if not mal else 'MAL', len(z.infolist())))
    sys.exit(1 if mal else 0)


if sys.argv[1] == '--comprueba':
    comprueba(sys.argv[2])
else:
    junta(*sys.argv[1:4])
