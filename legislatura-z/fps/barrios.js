'use strict';
/* LEGISLATURA Z 3D · barrios de entrada: cada ciudad empieza ahora en un barrio nuevo, al oeste del mapa original,
   con su recorrido, una encerrona y un punto de control antes de llegar a la misión histórica.
   El mapa original se desplaza OX celdas al este y el barrio ocupa las columnas 0…OX−1. */

const OX = 26;
function barrio(id, o) {
  const D = LV3.find(q => q.id === id), old = D.build;
  D.w += OX; D.start = o.start; if (D.orbit) D.orbit.x += OX;
  Object.assign(D.tex, o.tex || {}); Object.assign(D.zones, o.zones || {}); Object.assign(D.walls, o.walls || {}); Object.assign(D.rep, o.rep || {});
  D.build = b => { b.at(OX, 0); old(b); b.at(0, 0); o.build(b); };
}
const foesAt = (b, k, list, o) => { for (const [x, z] of list) b.t('foe', x, z, Object.assign({ k }, o)); };
const many = (b, kind, list, o) => { for (const [x, z] of list) b.t(kind, x, z, o); };

/* MADRID · La Latina: calle, plaza de la Paja (encerrona), mercado de abastos (el acta) y callejón hasta la calle del Congreso */
barrio('madrid', {
  start: { x: 3.5, z: 2.5, a: S_ },
  tex: { mkt: ['shop', { c: '#b89a6a', sign: 'MERCADO DE ABASTOS', aw: '#2f5a48', glow: '#ffd27a' }], mtile: ['checker', { a: '#ddd6c2', b: '#3f6a58' }], mwall: ['plaster', { c: '#d9cfb4', w: '#2f5a48' }], mwallup: ['plaster', { c: '#d9cfb4', up: true }] },
  rep: { mtile: 2 },
  walls: { M: { t: 'mkt', up: 'facC', h: 3.9 } },
  zones: { market: { f: 'mtile', c: 'ceilp', h: 2.6, wall: 'mwall', up: 'mwallup', amb: [.26, .23, .18] } },
  build(b) {
    b.box(13, 1, 25, 12, 'M').box(0, 20, 20, 31, 'C').box(5, 0, 12, 10, 'B');
    b.room(2, 1, 4, 10, 'out').room(2, 12, 12, 19, 'plaza').room(14, 13, 23, 16, 'out').room(15, 3, 23, 11, 'market').room(21, 17, 23, 29, 'out').room(14, 24, 20, 26, 'out').room(24, 27, 26, 27, 'out');
    b.box(21, 21, 23, 21, 'D');
    b.door(3, 11, '/', { tag: 'lock:a' }).door(13, 15, ':', { tag: 'amb:a' }).door(19, 12, '/').door(22, 21, '=').door(27, 27, '/');
    many(b, 'lamp', [[2, 3], [4, 8], [2, 12], [12, 12], [2, 19], [12, 19], [7, 19], [16, 13], [22, 16], [21, 19], [23, 25], [21, 29], [15, 24], [20, 26]]);
    many(b, 'ceil', [[17, 5], [21, 5], [19, 9], [16, 10], [22, 9]]);
    b.t('pillar', 17, 7, { s: .22 }).t('pillar', 21, 7, { s: .22 }).t('crate', 16, 4).t('crate', 16, 5).t('crate', 23, 8).t('crate', 20, 10, { h: .5 }).t('desk', 18, 4).t('desk', 22, 10).t('barrel', 15, 11);
    b.t('amb', 7, 15, { id: 'a', r: 2.6, waves: [{ k: ['walker', 'runner'], n: 5 }, { k: ['walker', 'runner', 'shooter'], n: 6 }], msg: 'Plaza de la Paja: han cerrado las salidas', label: 'PLAZA' });
    many(b, 'aspawn', [[3, 13], [11, 13], [3, 18], [11, 18], [7, 12]], { id: 'a' });
    b.t('cp', 15, 15).t('cp', 22, 23).t('cp', 29, 26);
    foesAt(b, 'walker', [[2, 5], [4, 7], [5, 14], [9, 13], [16, 14], [20, 15], [16, 7], [20, 4], [17, 9], [21, 9], [22, 18], [22, 24], [15, 25], [19, 26]]);
    foesAt(b, 'runner', [[3, 9], [10, 17], [23, 13], [22, 6], [18, 10], [23, 26], [18, 24]]);
    foesAt(b, 'shooter', [[4, 17], [23, 10], [22, 28]]); foesAt(b, 'tank', [[19, 6]]);
    b.t('key', 22, 4).t('wp', 15, 3, { wi: 1 }).t('life', 23, 3).t('ammo', 15, 10).t('ammo', 14, 24).t('life', 14, 26).t('ammo', 4, 10);
    b.t('tree', 4, 13).t('tree', 10, 18).t('bench', 5, 19).t('barrel', 11, 16).t('barrel', 23, 17).t('tree', 21, 27);
    // segunda encerrona, ya en la calle Mayor
    b.at(OX, 0).t('amb', 14, 23, { id: 'b', r: 2.3, waves: [{ k: ['walker', 'runner'], n: 5 }, { k: ['walker', 'shooter', 'runner'], n: 6 }], msg: 'Calle Mayor: salen de todos los portales', label: 'CALLE MAYOR' });
    many(b, 'aspawn', [[7, 22], [33, 23], [18, 27], [3, 18], [26, 24]], { id: 'b' }); b.at(0, 0);
  }
});

/* PARÍS · los muelles, la plaza y el metro: se sale al bulevar por el andén (encerrona) */
barrio('paris', {
  start: { x: 2.5, z: 26.5, a: E_ },
  tex: { mtile: ['plaster', { c: '#dedacb', w: '#27466a', stripe: '#27466a' }], mtileup: ['plaster', { c: '#dedacb', up: true }], msign: ['poster', { base: 'plaster', bo: { c: '#dedacb', w: '#27466a' }, txt: 'MÉTRO · PALAIS' }], mfloor: ['slabs', { c: '#6f6e6a', n: 4 }] },
  rep: { mfloor: 2 },
  walls: { M: { t: 'msign', up: 'mtileup', force: true } },
  zones: { metro: { f: 'mfloor', c: 'vault', h: 1.3, wall: 'mtile', up: 'mtileup', amb: [.19, .19, .22] }, mhall: { f: 'mfloor', c: 'coffer', h: 2.6, wall: 'mtile', up: 'mtileup', amb: [.24, .23, .22] } },
  build(b) {
    b.box(0, 0, 13, 12, 'B').box(13, 0, 25, 29, 'C').box(0, 13, 8, 24, 'C');
    b.room(1, 25, 11, 28, 'plaza').room(9, 13, 11, 24, 'out').room(2, 3, 12, 11, 'plaza').room(14, 2, 23, 10, 'mhall').room(18, 11, 20, 16, 'metro').room(14, 18, 24, 26, 'metro').room(25, 24, 25, 24, 'metro');
    b.box(17, 5, 17, 7, 'M').box(20, 5, 20, 7, 'M');
    b.door(10, 12, '/').door(13, 7, '/').door(19, 17, '/', { tag: 'lock:a' }).door(26, 24, ':', { tag: 'amb:a' });
    many(b, 'lamp', [[2, 25], [6, 28], [10, 25], [9, 15], [11, 20], [9, 23], [2, 3], [12, 3], [2, 11], [12, 11], [7, 3]]);
    many(b, 'ceil', [[16, 3], [21, 3], [15, 8], [22, 8], [19, 9], [15, 19], [23, 19], [19, 22], [15, 25], [23, 25], [19, 25]]); b.t('ceil', 19, 13, { c: [.7, .85, 1] });
    many(b, 'pillar', [[16, 20], [22, 20], [16, 24], [22, 24]], { s: .24 });
    b.t('amb', 19, 22, { id: 'a', r: 2.6, waves: [{ k: ['runner', 'walker'], n: 5 }, { k: ['runner', 'walker', 'shooter'], n: 6 }], msg: 'Andén cerrado: aguanta hasta que abran', done: 'Sale al bulevar: empieza la cuenta atrás', label: 'METRO' });
    many(b, 'aspawn', [[14, 18], [24, 18], [14, 26], [24, 26], [19, 26]], { id: 'a' });
    b.t('cp', 15, 6).t('mstart', 28, 24);
    foesAt(b, 'walker', [[5, 26], [8, 27], [10, 21], [9, 18], [4, 5], [9, 4], [3, 10], [15, 4], [22, 4], [18, 8], [15, 22], [23, 22], [19, 25]]);
    foesAt(b, 'runner', [[10, 26], [11, 15], [11, 9], [16, 9], [21, 9], [19, 12], [19, 15]]);
    foesAt(b, 'shooter', [[6, 8], [19, 3]]); foesAt(b, 'tank', [[8, 6]]);
    b.t('life', 2, 28).t('ammo', 2, 7).t('life', 23, 10).t('ammo', 14, 10).t('ammo', 11, 28).t('tree', 5, 10).t('tree', 10, 5).t('bench', 7, 10).t('barrel', 12, 5).t('barrel', 20, 3).t('bench', 4, 25);
    b.at(OX, 0).t('amb', 12, 24, { id: 'b', r: 2.4, waves: [{ k: ['walker', 'runner'], n: 5 }, { k: ['runner', 'walker', 'shooter'], n: 6 }], msg: 'Barricada en el bulevar: no pasa nadie', label: 'BULEVAR' });
    many(b, 'aspawn', [[5, 23], [20, 26], [12, 26], [17, 22], [28, 25]], { id: 'b' }); b.at(0, 0);
  }
});

/* LONDRES · los muelles: calle del puerto, almacén (el acta), callejón y patio de carga (encerrona) */
barrio('londres', {
  start: { x: 22.5, z: 2.5, a: W_ },
  tex: { wsign: ['shop', { c: '#4e4038', sign: 'EAST DOCK Co.', shut: true, sb: '#3a2f28' }] },
  walls: { W: { t: 'wsign', up: 'facB', h: 5.2 } },
  zones: { ware: { f: 'earth', c: 'beams', h: 2.6, wall: 'cbrick', up: 'cbrick', amb: [.18, .16, .13] }, pub: { f: 'checker', c: 'beams', h: 1.3, wall: 'panel', up: 'panelup', amb: [.22, .18, .13] } },
  build(b) {
    b.box(5, 4, 25, 18, 'W').box(0, 18, 25, 29, 'B');
    b.room(2, 1, 23, 3, 'yard').room(2, 4, 4, 17, 'yard').room(6, 6, 17, 16, 'ware').room(2, 19, 4, 27, 'out').room(5, 22, 6, 24, 'out').room(8, 20, 18, 27, 'yard').room(20, 25, 25, 27, 'out').room(20, 19, 24, 23, 'pub');
    b.box(2, 18, 4, 18, 'D');
    b.door(5, 9, '/').door(5, 14, '/').door(3, 18, '=').door(7, 23, '/', { tag: 'lock:a' }).door(19, 26, ':', { tag: 'amb:a' }).door(22, 24, '/').door(26, 26, '/');
    many(b, 'lamp', [[4, 1], [10, 3], [16, 1], [22, 3], [2, 7], [4, 12], [2, 16], [2, 21], [4, 26], [8, 20], [18, 20], [8, 27], [18, 27], [13, 20], [21, 27], [24, 25]]);
    many(b, 'ceil', [[8, 8], [15, 8], [11, 10], [8, 14], [15, 14], [12, 15], [22, 21]]);
    many(b, 'pillar', [[9, 9], [14, 9], [9, 13], [14, 13]], { s: .26 });
    many(b, 'crate', [[7, 7], [8, 7], [11, 11], [12, 11], [11, 12], [16, 15], [16, 14], [7, 15], [13, 7], [15, 11]]);
    b.t('amb', 13, 23, { id: 'a', r: 2.6, waves: [{ k: ['walker', 'runner'], n: 5 }, { k: ['walker', 'runner', 'shooter', 'runner'], n: 7 }], msg: 'Patio de carga: cerrado a cal y canto', label: 'PATIO' });
    many(b, 'aspawn', [[8, 21], [18, 21], [8, 26], [18, 26], [13, 27]], { id: 'a' });
    b.t('cp', 3, 20).t('cp', 21, 26);
    foesAt(b, 'walker', [[18, 2], [14, 1], [6, 3], [3, 6], [2, 10], [3, 16], [8, 10], [10, 7], [16, 8], [10, 14], [3, 21], [3, 26], [10, 22], [16, 25], [23, 26], [21, 20]]);
    foesAt(b, 'runner', [[10, 2], [4, 13], [13, 10], [14, 15], [2, 24], [21, 25]]);
    foesAt(b, 'shooter', [[3, 2], [16, 12], [24, 22]]); foesAt(b, 'tank', [[12, 13]]);
    b.t('key', 17, 6).t('life', 6, 16).t('ammo', 17, 16).t('ammo', 2, 4).t('life', 20, 19).t('ammo', 24, 19).t('desk', 23, 20).t('barrel', 23, 1).t('barrel', 12, 3).t('barrel', 4, 9).t('bench', 15, 20);
    b.at(OX, 0).t('amb', 20, 26, { id: 'b', r: 2.3, waves: [{ k: ['walker', 'runner'], n: 5 }, { k: ['walker', 'runner', 'shooter'], n: 6 }], msg: 'Niebla en la calle: vienen por los dos lados', label: 'CALLE' });
    many(b, 'aspawn', [[6, 24], [27, 24], [14, 27], [30, 25], [3, 26]], { id: 'b' }); b.at(0, 0);
  }
});

/* WASHINGTON · la avenida de los museos: jardines, el museo (encerrona en la rotonda) y la calle hasta la avenida */
barrio('washington', {
  start: { x: 12.5, z: 1.5, a: S_ },
  tex: { mchk: ['checker', { a: '#d9d5c9', b: '#3b3b42' }] },
  rep: { mchk: 2 },
  zones: { museum: { f: 'mchk', c: 'lamps', h: 2.6, wall: 'plaster', up: 'plasterup', amb: [.22, .21, .22] } },
  build(b) {
    b.box(0, 0, 25, 11, 'O').box(1, 12, 24, 23, 'G').box(0, 24, 25, 29, 'B');
    b.room(11, 1, 14, 11, 'out').room(5, 2, 10, 10, 'lawn').room(15, 2, 20, 10, 'lawn').room(3, 13, 22, 22, 'museum').room(2, 24, 25, 27, 'out');
    b.box(7, 4, 8, 8, 'H').box(17, 4, 18, 8, 'H').box(8, 16, 9, 19, 'P').box(16, 16, 17, 19, 'P');
    b.door(12, 12, '/', { tag: 'lock:a' }).door(12, 23, ':', { tag: 'amb:a' }).door(26, 24, '/');
    many(b, 'lamp', [[11, 2], [14, 6], [11, 10], [4, 24], [10, 27], [16, 24], [22, 27]]);
    many(b, 'ceil', [[6, 14], [12, 14], [19, 14], [6, 21], [12, 21], [19, 21], [12, 17], [4, 18], [21, 18]]);
    many(b, 'pillar', [[5, 15], [5, 20], [20, 15], [20, 20]]);
    b.t('crate', 4, 17).t('crate', 21, 17).t('desk', 3, 13).t('desk', 22, 22).t('crate', 13, 13, { h: .5 });
    b.t('amb', 12, 17, { id: 'a', r: 2.8, waves: [{ k: ['lobby', 'aide'], n: 6 }, { k: ['lobby', 'aide', 'agent'], n: 7 }], msg: 'El museo ha echado el cierre', label: 'MUSEO' });
    many(b, 'aspawn', [[4, 14], [21, 14], [4, 21], [21, 21], [12, 21]], { id: 'a' });
    b.t('cp', 13, 11).t('cp', 13, 25);
    foesAt(b, 'lobby', [[12, 5], [13, 8], [6, 6], [16, 3], [5, 17], [19, 18], [5, 25], [14, 25], [18, 26]]);
    foesAt(b, 'aide', [[12, 10], [9, 9], [19, 9], [11, 15], [9, 26], [22, 25]]);
    foesAt(b, 'agent', [[14, 20], [24, 26]]);
    b.t('ammo', 5, 3).t('life', 20, 10).t('ammo', 3, 22).t('life', 22, 13).t('tree', 5, 9).t('tree', 20, 3).t('bench', 10, 5).t('bench', 15, 7).t('barrel', 20, 24).t('barrel', 21, 24).t('tree', 7, 27);
    b.at(OX, 0).t('amb', 20, 24, { id: 'b', r: 2.4, waves: [{ k: ['lobby', 'aide'], n: 6 }, { k: ['lobby', 'aide', 'agent'], n: 6 }], msg: 'Control en la avenida: os cierran el paso', label: 'AVENIDA' });
    many(b, 'aspawn', [[5, 25], [35, 24], [13, 22], [27, 22], [28, 26]], { id: 'b' }); b.at(0, 0);
  }
});

/* TOKIO · callejones, la taberna y el santuario (encerrona). Los de este barrio no cuentan entre los 47 */
barrio('tokio', {
  start: { x: 2.5, z: 2.5, a: E_ },
  build(b) {
    const pre = { tag: 'pre' };
    b.box(0, 0, 25, 12, 'B').box(0, 13, 22, 23, 'D').box(13, 4, 23, 12, 'D').box(0, 24, 25, 29, 'C');
    b.room(1, 1, 12, 3, 'alley').room(10, 4, 12, 12, 'alley').room(2, 14, 21, 22, 'garden').room(23, 14, 24, 27, 'alley').room(14, 5, 22, 11, 'dojo').room(25, 25, 25, 25, 'alley');
    b.box(6, 16, 7, 17, 'H').box(16, 19, 17, 20, 'H');
    b.door(11, 13, '/', { tag: 'lock:a' }).door(22, 18, ':', { tag: 'amb:a' }).door(13, 8, '/').door(26, 25, '/');
    many(b, 'lamp', [[3, 1], [8, 3], [12, 1], [10, 6], [12, 10], [2, 14], [21, 14], [2, 22], [21, 22], [11, 22], [6, 14], [16, 14], [23, 15], [24, 21], [23, 27]]);
    many(b, 'ceil', [[16, 6], [20, 6], [18, 10], [15, 10], [21, 10]]);
    b.t('pillar', 10, 15, { s: .18, h: 1.5 }).t('pillar', 12, 15, { s: .18, h: 1.5 });
    b.t('amb', 11, 18, { id: 'a', r: 2.8, waves: [{ k: ['ninja', 'walker'], n: 5 }, { k: ['ninja', 'runner', 'walker'], n: 6 }], msg: 'El santuario ha cerrado sus puertas', label: 'SANTUARIO' });
    many(b, 'aspawn', [[3, 15], [20, 15], [3, 21], [20, 21], [11, 21]], { id: 'a' });
    b.t('cp', 11, 11).t('mstart', 28, 25);
    foesAt(b, 'walker', [[5, 2], [11, 6], [18, 5], [5, 17], [8, 20], [23, 17], [24, 26]], pre);
    foesAt(b, 'runner', [[8, 1], [12, 11], [17, 10], [23, 23]], pre);
    foesAt(b, 'ninja', [[11, 2], [10, 9], [15, 6], [21, 7], [15, 16], [18, 21], [24, 20]], pre); foesAt(b, 'tank', [[20, 10]], pre);
    b.t('life', 22, 5).t('life', 1, 3).t('crate', 14, 11).t('crate', 22, 11).t('bench', 19, 22).t('tree', 4, 16).t('tree', 18, 16).t('tree', 4, 20).t('tree', 14, 21).t('life', 24, 14);
    b.at(OX, 0).t('amb', 18, 25, { id: 'b', r: 2.4, waves: [{ k: ['ninja', 'walker'], n: 5 }, { k: ['ninja', 'runner', 'walker'], n: 6 }], msg: 'Emboscada bajo los neones', label: 'AVENIDA' });
    many(b, 'aspawn', [[4, 26], [34, 26], [21, 23], [10, 27], [27, 24]], { id: 'b' }); b.at(0, 0);
  }
});
