'use strict';
/* Madriz Gamberro — utilidades compartidas */
var M = window.M = {};
M.T = 32; // tamaño de casilla en unidades de mundo (3 unidades = 1 metro)
M.TAU = Math.PI * 2;
M.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
M.lerp = function (a, b, t) { return a + (b - a) * t; };
M.angDiff = function (a, b) {
  var d = (b - a) % M.TAU;
  if (d > Math.PI) d -= M.TAU;
  if (d < -Math.PI) d += M.TAU;
  return d;
};
M.hash2 = function (x, y, s) {
  var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
M.rng = function (seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
M.pick = function (arr, r) { return arr[((r ? r() : Math.random()) * arr.length) | 0]; };
M.rand = function (a, b) { return a + Math.random() * (b - a); };
M.dist = function (ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); };
