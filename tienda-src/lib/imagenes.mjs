// Medidas de las fotos (WebP) para escribir width/height en el HTML y evitar saltos de maquetación.

import fs from 'node:fs';
import path from 'node:path';

function medidasWebp(buf) {
  const tipo = buf.toString('latin1', 12, 16);
  if (tipo === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') {
    const n = buf.readUInt32LE(21);
    return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
  }
  if (tipo === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  throw new Error('WebP no reconocido');
}

/** { 'archivo.webp': { w, h } } de todas las fotos de una carpeta. */
export function leerFotos(dir) {
  const fotos = {};
  for (const archivo of fs.readdirSync(dir)) {
    if (archivo.endsWith('.webp')) fotos[archivo] = medidasWebp(fs.readFileSync(path.join(dir, archivo)));
  }
  return fotos;
}
