// Le golfeur : des habits et un visage sculptés au chargement, un squelette posé à la main, un club.
import * as THREE from 'three';
import { V, borne, mel, doux, Bruit } from './outils.js';
import { matiere, lumieres } from './rendu.js';

// Repère du corps au repos : x vers sa gauche, y vers le haut, z devant lui. Debout, bras écartés vers le bas.
const J = { P: [0, .95, 0], S: [0, 1.10, -.005], C: [0, 1.25, -.012], N: [0, 1.49, -.018], T: [0, 1.80, .0], E: s => [s * .185, 1.42, -.018], K: s => [s * .366, 1.200, -.022], M: s => [s * .528, 1.004, -.002], D: s => [s * .600, .918, .010], H: s => [s * .095, .925, 0], G: s => [s * .155, .505, .015], A: s => [s * .200, .085, -.010], O: s => [s * .200, .040, .150] };
/** Os : [début, fin]. 0 à 3 : bassin, ventre, torse, tête ; puis gauche et droite : bras, avant-bras, main, cuisse, jambe, pied. */
const OS = [[J.P, J.S], [J.S, J.C], [J.C, J.N], [J.N, J.T], ...[1, -1].flatMap(s => [[J.E(s), J.K(s)], [J.K(s), J.M(s)], [J.M(s), J.D(s)], [J.H(s), J.G(s)], [J.G(s), J.A(s)], [J.A(s), J.O(s)]])];
const NB_OS = 16;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, L3 = Math.hypot;
/** Fuseau : segment épais, de rayon r0 à r1, aplati de ez dans la profondeur. */
const fus = (x, y, z, a, b, r0, r1, ez = 1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / ez, px = x - a[0], py = y - a[1], pz = (z - a[2]) / ez, t = borne((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return L3(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t); };
const oeuf = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = L3(a, b, d); return (k - 1) * Math.min(r[0], r[1], r[2]); };
const pave = (x, y, z, c, d, r) => { const a = Math.abs(x - c[0]) - d[0] + r, b = Math.abs(y - c[1]) - d[1] + r, e = Math.abs(z - c[2]) - d[2] + r; return L3(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0) - r; };
const PLI = new Bruit(31), pli = (x, y, z, f, a) => a * PLI.fbm(x * f + z * f * .8 + 5, y * f * 1.7 + z * f * .5, 2);


/** Pièces : [matière, os permis, boîte, fonction distance, finesse]. */
const PIECES = [
  [0, [0, 1, 2, 4, 10, 7, 13], [-.44, .80, -.24, .44, 1.56, .22], (x, y, z) => { // polo
    const s = x < 0 ? -1 : 1, ax = Math.abs(x); let d = fus(x, y, z, [0, .92, -.002], [0, 1.12, -.004], .158, .150, .72); d = smin(d, fus(x, y, z, [0, 1.15, -.010], [0, 1.35, -.018], .158, .142, .72), .08); d = smin(d, fus(ax, y, z, [.04, 1.420, -.02], [.180, 1.408, -.018], .062, .070), .08);
    let m = fus(ax, y, z, J.E(1), [.318, 1.258, -.020], .072, .071); const c = (ax - .300) * .637 - (y - 1.280) * .771; m = Math.max(m, c - .010); d = smin(d, m, .05); d = Math.max(d, .984 + .004 * Math.sin(x * 20) - y); d = smin(d, Math.max(fus(x, y, z, [0, 1.44, -.020], [0, 1.535, -.006], .078, .074, .98), y - 1.524 - z * .10), .025); // col
    return d + pli(ax + s * 3, y, z, 8, .0085); }, 1],
  [1, [0, 7, 8, 13, 14], [-.34, .055, -.2, .34, 1.04, .20], (x, y, z) => { // pantalon
    const s = x < 0 ? -1 : 1, ax = Math.abs(x); let d = fus(x, y, z, [0, .96, -.004], [0, .90, -.008], .140, .150, .80); d = smin(d, oeuf(ax, y, z, [.072, .89, -.062], [.085, .095, .080]), .05); let j = fus(ax, y, z, J.H(1), J.G(1), .092, .068); j = smin(j, fus(ax, y, z, J.G(1), [.198, .10, -.012], .066, .060), .04); d = smin(d, j, .045); d = Math.max(d, .070 - y, y - 1.005); return d + pli(ax + s * 3, y, z, 8, .009) + .003 * Math.sin(y * 80 + PLI.n(x * 11, z * 11) * 3) * doux(.26, .10, y); }, 1],
  [2, [4, 5, 6, 10, 11, 12], [-.60, .95, -.1, .60, 1.33, .09], (x, y, z) => { const ax = Math.abs(x); let d = fus(ax, y, z, [.27, 1.317, -.02], J.K(1), .050, .043); d = smin(d, fus(ax, y, z, J.K(1), [.430, 1.123, -.012], .043, .041), .03); return smin(d, fus(ax, y, z, [.430, 1.123, -.012], [.545, .985, 0], .040, .027), .03); }, .62], // bras nus
  [6, [6], [.50, .87, -.07, .66, 1.03, .09], (x, y, z) => MAIN(x, y, z), .5], [2, [12], [-.66, .87, -.07, -.50, 1.03, .09], (x, y, z) => MAIN(-x, y, z), .5],
  [3, [9, 15], [-.30, -.01, -.13, .30, .15, .22], (x, y, z) => { const ax = Math.abs(x) - .2; let d = fus(ax, y, z, [0, .052, -.055], [0, .040, .125], .046, .042); d = smin(d, fus(ax, y, z, [0, .10, -.035], [0, .055, .02], .045, .048), .04); d = Math.min(d, pave(ax, y, z, [0, .012, .035], [.050, .013, .142], .012)); return Math.max(d, .001 - y); }, .55],
  [2, [2, 3], [-.12, 1.44, -.13, .12, 1.81, .16], (x, y, z) => { // tête
    const ax = Math.abs(x); let d = oeuf(x, y, z, [0, 1.700, -.012], [.079, .100, .098]); d = smin(d, oeuf(x, y, z, [0, 1.640, .022], [.060, .078, .070]), .035); d = smin(d, oeuf(x, y, z, [0, 1.583, .058], [.026, .020, .022]), .03); d = smin(d, fus(x, y, z, [0, 1.46, -.030], [0, 1.60, -.018], .056, .052), .03);
    d = smin(d, fus(x, y, z, [0, 1.690, .086], [0, 1.655, .108], .009, .014), .018); d = smin(d, fus(ax, y, z, [.012, 1.702, .080], [.046, 1.698, .066], .010, .009), .014); d = smin(d, oeuf(x, y, z, [0, 1.622, .082], [.024, .009, .012]), .012); d = Math.max(d, -(oeuf(ax, y, z, [.031, 1.680, .094], [.019, .011, .014])) * .6 - .001); d = smin(d, oeuf(ax, y, z, [.082, 1.660, -.012], [.010, .030, .018]), .010); return d; }, .42],
  [5, [3], [-.11, 1.58, -.14, .11, 1.80, .07], (x, y, z) => { const ax = Math.abs(x); let d = oeuf(x, y, z, [0, 1.700, -.018], [.087, .107, .104]); d = Math.max(d, -(y - 1.602 - Math.max(0, z + .06) * .9), z - .028 + Math.max(0, 1.72 - y) * .5); return d + .003 * PLI.n(x * 60, y * 22 + z * 30); }, .5],
  [4, [3], [-.12, 1.68, -.14, .12, 1.83, .22], (x, y, z) => { let d = oeuf(x, y, z, [0, 1.722, -.014], [.093, .100, .110]); d = Math.max(d, 1.722 - y + Math.max(0, -z - .05) * .12); const v = Math.max(Math.abs(y - 1.732 + (z - .08) * .20 + x * x * 3.2) - .0075, Math.hypot(x * 1.02, z - .075) - .108, -z + .05); d = smin(d, v, .010); return Math.min(d, oeuf(x, y, z, [0, 1.822, -.014], [.009, .006, .009])); }, .42]];
/** Un poing refermé sur le manche. Le manche passe selon z, au creux de la paume. */
function MAIN(x, y, z) { const u = (x - .5725) * .643 - (y - .952) * .766, w = (x - .5725) * .766 + (y - .952) * .643; let d = pave(w, u, z, [0, .012, .002], [.031, .040, .043], .024); d = smin(d, fus(w, u, z, [0, -.045, 0], [0, 0, 0], .027, .030), .025); for (let i = 0; i < 4; i++) d = smin(d, fus(w, u, z, [-.024, .050, -.030 + i * .021], [.020, .052, -.030 + i * .021], .0115, .0105), .006); return smin(d, fus(w, u, z, [.022, .000, .034], [.014, .040, .052], .013, .011), .010); }

/** Surface d'une fonction distance, par « surface nets » : un sommet par case traversée. */
function polir(f, [x0, y0, z0, x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const S = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [], A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map(q => D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); let n = 0, X = 0, Y = 0, Z = 0; for (const [a, b] of A) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } if (!n) continue; S[at(i, j, k)] = P.length / 3; const x = x0 + (i + X / n) * h, y = y0 + (j + Y / n) * h, z = z0 + (k + Z / n) * h, e = .0035; P.push(x, y, z); const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = L3(...g) || 1; N.push(g[0] / l, g[1] / l, g[2] / l); }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inv ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[at(i, j, k)] < 0; if (o !== D[at(i + 1, j, k)] < 0) quad(S[at(i, j - 1, k - 1)], S[at(i, j, k - 1)], S[at(i, j, k)], S[at(i, j - 1, k)], !o); if (o !== D[at(i, j + 1, k)] < 0) quad(S[at(i - 1, j, k - 1)], S[at(i - 1, j, k)], S[at(i, j, k)], S[at(i, j, k - 1)], !o); if (o !== D[at(i, j, k + 1)] < 0) quad(S[at(i - 1, j - 1, k)], S[at(i, j - 1, k)], S[at(i, j, k)], S[at(i - 1, j, k)], !o); }
  return { P, N, I };
}

const MODELES = {};
function modele(h) {
  if (MODELES[h]) return MODELES[h]; const P = [], N = [], M = [], BI = [], BW = [], I = [], seg = (p, a, b) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = borne((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return L3(px - bx * t, py - by * t, pz - bz * t); };
  for (const [mat, os, boite, f, fin] of PIECES) { const g = polir(f, boite, h * fin), o = P.length / 3; for (let i = 0; i < g.P.length; i += 3) { const p = [g.P[i], g.P[i + 1], g.P[i + 2]]; P.push(...p); N.push(g.N[i], g.N[i + 1], g.N[i + 2]); M.push(mat); if (os.length === 1) { BI.push(os[0], 0, 0, 0); BW.push(1, 0, 0, 0); continue; }
    if (mat === 2 && os.includes(3)) { const k = doux(1.49, 1.60, p[1]); BI.push(3, 2, 0, 0); BW.push(k, 1 - k, 0, 0); continue; }
    const c = os.filter(b => b < 4 || (b < 10 ? p[0] >= -.02 : p[0] <= .02)).map(b => [b, seg(p, ...OS[b]) + (b === 7 || b === 13 ? (mat === 0 ? .06 : Math.max(0, p[1] - .87) * 1.6) : 0) + (mat === 0 && (b === 4 || b === 10) ? .03 : 0)]), m = Math.min(...c.map(q => q[1])), w = c.map(q => [q[0], Math.max(0, 1 - (q[1] - m) / (mat === 0 ? .085 : .05)) ** 2]).sort((a, b) => b[1] - a[1]).slice(0, 4); while (w.length < 4) w.push([0, 0]); const s = w.reduce((a, q) => a + q[1], 0); w.forEach(q => { BI.push(q[0]); BW.push(q[1] / s); }); } for (const i of g.I) I.push(o + i); }
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', P, 3); F('normal', N, 3); F('aM', M, 1); F('aO', BI, 4); F('aW', BW, 4); g.setIndex(I); return MODELES[h] = g;
}
const SOMMET = v => v.replace('#include <common>', `#include <common>\nattribute float aM; attribute vec4 aO, aW; uniform mat4 uOs[ ${NB_OS} ]; varying vec3 vR, vRn; varying float vM; mat4 mOs() { return uOs[ int( aO.x + .5 ) ] * aW.x + uOs[ int( aO.y + .5 ) ] * aW.y + uOs[ int( aO.z + .5 ) ] * aW.z + uOs[ int( aO.w + .5 ) ] * aW.w; }`).replace('#include <beginnormal_vertex>', 'mat4 mO = mOs(); vec3 objectNormal = mat3( mO ) * normal; vR = position; vRn = normal; vM = aM;').replace('#include <begin_vertex>', 'vec3 transformed = ( mO * vec4( position, 1. ) ).xyz;');
const SOMMET_OMBRE = v => v.replace('#include <common>', `#include <common>\nattribute vec4 aO, aW; uniform mat4 uOs[ ${NB_OS} ];`).replace('#include <begin_vertex>', 'mat4 mO = uOs[ int( aO.x + .5 ) ] * aW.x + uOs[ int( aO.y + .5 ) ] * aW.y + uOs[ int( aO.z + .5 ) ] * aW.z + uOs[ int( aO.w + .5 ) ] * aW.w; vec3 transformed = ( mO * vec4( position, 1. ) ).xyz;');
const COULEURS = `
  int id = int( vM + .5 ); vec3 cu = vec3( .5 ), q = vR; float rug = .86, bos = 1., ax = abs( q.x ); float t1 = nT( q.xy * 24. + q.z * 17. ), t2 = nT( q.xy * 430. + q.z * 260. );
  if ( id == 0 ) { float ba = smoothstep( .003, -.003, abs( q.y - 1.225 ) - .030 ), li = smoothstep( .003, -.003, abs( abs( q.y - 1.225 ) - .040 ) - .0035 ); cu = uC1; if ( ax < .24 ) { cu = mix( cu, uC2, ba * uMotif ); cu = mix( cu, uC3, li * uMotif ); } float man = ( ax - .300 ) * .637 - ( q.y - 1.280 ) * .771; cu = mix( cu, uC2, smoothstep( -.016, -.013, man ) * step( .2, ax ) ); if ( q.y > 1.492 + q.z * .10 && ax < .105 ) cu = uC2;
    float pat = step( 0., q.z ) * smoothstep( .016, .014, ax ) * step( 1.36, q.y ); cu = mix( cu, uC1 * 1.08, pat * .6 ); cu *= 1. - .35 * step( 0., q.z ) * smoothstep( .0018, .0006, abs( ax - .015 ) ) * step( 1.36, q.y ); float bo = q.z < 0. ? 1. : min( length( q.xy - vec2( 0., 1.385 ) ), min( length( q.xy - vec2( 0., 1.425 ) ), length( q.xy - vec2( 0., 1.462 ) ) ) ); cu = mix( cu, vec3( .85 ), smoothstep( .0052, .0042, bo ) ); }
  else if ( id == 1 ) { cu = uC4; float ce = smoothstep( .002, -.002, abs( q.y - .978 ) - .017 ); cu *= 1. - .3 * smoothstep( .0022, .0008, abs( q.z - .012 ) ) * step( .12, ax ) * step( q.y, .955 ); float po = abs( q.y - .905 + ( ax - .06 ) * .12 ); cu *= 1. - .4 * smoothstep( .003, .001, po ) * step( q.z, -.06 ) * smoothstep( .012, .010, abs( ax - .075 ) - .05 ); cu = mix( cu, vec3( .80, .79, .75 ), ce ); if ( ce > .5 && q.z > .06 && ax < .024 ) cu = vec3( .55, .54, .50 ); rug = .9; }
  else if ( id == 2 ) { cu = uPeau * ( .93 + .10 * t1 ); rug = .55; bos = 0.; if ( q.y > 1.55 ) { float jo = smoothstep( .035, .0, length( vec3( ax - .045, q.y - 1.645, q.z - .070 ) ) ); cu = mix( cu, cu * vec3( 1.08, .80, .74 ), jo * .5 );
      vec2 e = vec2( ax - .031, q.y - 1.6805 ); float oe = length( e * vec2( 1., 1.9 ) ); if ( q.z > .055 ) { cu = mix( cu, vec3( .80, .78, .74 ), smoothstep( .0165, .0145, oe ) ); cu = mix( cu, vec3( .10, .06, .035 ), smoothstep( .0085, .0070, length( e ) ) * step( oe, .016 ) ); cu = mix( cu, uCh * .8, smoothstep( .0022, .0008, abs( oe - .0165 ) ) * step( 0., e.y ) ); float so = abs( q.y - 1.7015 + ( ax - .033 ) * ( ax - .033 ) * 9. ) - .0034; cu = mix( cu, uCh, smoothstep( .0012, -.0012, so ) * smoothstep( .020, .016, abs( ax - .033 ) ) ); float le = abs( q.y - 1.6215 - ax * ax * 3. ); cu = mix( cu, vec3( .40, .12, .09 ), smoothstep( .0065, .003, le ) * smoothstep( .026, .020, ax ) * .75 ); cu *= 1. - .5 * smoothstep( .0014, .0005, le ) * step( ax, .024 ); } } }
  else if ( id == 3 ) { cu = mix( vec3( .82, .81, .78 ), uC2, smoothstep( .004, -.004, abs( q.z - .035 - ( q.y - .05 ) * .5 ) - .014 ) * step( .024, q.y ) ); if ( q.y < .022 ) cu = vec3( .06 ); rug = .5; }
  else if ( id == 4 ) { cu = uC5; float se = min( abs( ax ), abs( ax - .055 - ( 1.80 - q.y ) * .25 ) ); if ( q.z < .06 ) cu *= 1. - .25 * smoothstep( .0016, .0005, se ); if ( vRn.y < -.4 && q.z > .07 ) cu *= .5; float ro = length( q.xy - vec2( 0., 1.775 ) ); if ( q.z > 0. ) cu = mix( cu, uC3, smoothstep( .0175, .0165, ro ) ); }
  else if ( id == 5 ) { cu = uCh * ( .7 + .6 * nT( vec2( q.x * 160., q.y * 26. + q.z * 40. ) ) ); rug = .6; bos = 0.; }
  else if ( id == 6 ) { cu = vec3( .86, .86, .84 ); rug = .6; }
  if ( bos > .5 ) { cu *= .92 + .10 * t1 + .06 * t2; }
  diffuseColor.rgb = cu;`;
/** Les tenues. c1 polo, c2 bande et col, c3 liseré, c4 pantalon, c5 casquette. */
export const TENUES = [
  { c1: '#f4f2ea', c2: '#d8322a', c3: '#ffd531', c4: '#22344f', c5: '#d8322a', peau: '#c98d68', ch: '#2a1a10', motif: 1 },
  { c1: '#2f7fd0', c2: '#17426f', c3: '#ffffff', c4: '#cfc3a4', c5: '#f4f2ea', peau: '#8a5a3c', ch: '#120c08', motif: 0 },
  { c1: '#ffb52e', c2: '#7a2f12', c3: '#ffffff', c4: '#4a5043', c5: '#4a5043', peau: '#dba583', ch: '#8a5a2a', motif: 1 }];

// ------------------------------------------------------------------ les clubs
const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
/** Un club : le manche descend le long de -y depuis les mains, la face regarde -z, la pointe +x. */
function fabriquerClub(c, R) {
  const g = new THREE.Group(), L = c.long - .09, acier = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: .24, envMapIntensity: 2.4 }), noir = new THREE.MeshStandardMaterial({ color: '#151515', roughness: .85 }), gra = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: .3, metalness: .2 }), rouge = new THREE.MeshStandardMaterial({ color: '#d8322a', roughness: .35 });
  const add = (geo, m, f) => { matiere(m, { cle: 'club' }); m.fog = true; const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; f?.(o); g.add(o); return o; };
  add(lathe([[0, .13], [.0135, .13], [.0135, .11], [.010, -.13], [0, -.13]], 10), noir); add(lathe([[0, -.10], [.0072, -.10], [.0046, -(L - .03)], [0, -(L - .03)]], 8), c.sorte === 'fer' ? acier : gra);
  const s = new THREE.Shape(); if (c.sorte === 'fer') { s.moveTo(-.004, .000); s.lineTo(.066, .000); s.quadraticCurveTo(.082, .004, .078, .030); s.quadraticCurveTo(.074, .054, .062, .056); s.lineTo(-.004, .030); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: .011, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }); e.translate(0, 0, -.0055); e.rotateX(c.loft * Math.PI / 180); add(e, acier, o => o.position.y = -L); add(lathe([[0, .055], [.0075, .055], [.0078, 0], [0, 0]], 10), acier, o => o.position.y = -L + .012); }
  else { const k = c.id === 'D' ? 1 : c.sorte === 'bois' ? .82 : .66, e = new THREE.SphereGeometry(1, 28, 18), p = e.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); z = z < 0 ? Math.max(z * 1.25, -.62) : z * (1.25 - .15 * x * x); y = y < 0 ? Math.max(y, -.55) * .8 : y; p.setXYZ(i, x * .060 * k + .046 * k, (y + .44) * .038 * k, z * .058 * k + .020); } e.computeVertexNormals(); add(e, gra, o => o.position.y = -L); add(new THREE.BoxGeometry(.074 * k, .030 * k, .003).translate(.046 * k, .021 * k, -.0175 * (k > .9 ? 1 : .95) + (1 - k) * .012), acier, o => o.position.y = -L); add(new THREE.BoxGeometry(.006, .003, .03).translate(.046 * k, .054 * k, .0), rouge, o => o.position.y = -L); add(lathe([[0, .06], [.0068, .06], [.0085, 0], [0, 0]], 10), gra, o => o.position.y = -L + .015); }
  g.userData.L = L; return g;
}

const T0 = new THREE.Matrix4(), T1 = new THREE.Matrix4(), va = V(), vb = V(), vc = V(), vd = V();
/** Repère d'un os : axe y du début vers la fin, z au plus près de l'avant donné. */
function repere(m, a, b, av) { const y = va.subVectors(b, a).normalize(), x = vb.crossVectors(y, av).normalize(), z = vc.crossVectors(x, y); m.makeBasis(x, y, z); return m.setPosition(a); }
const INV = OS.map(([a, b], i) => repere(new THREE.Matrix4(), V(...a), V(...b), i === 9 || i === 15 ? V(0, 1, 0) : V(0, 0, 1)).invert());

/* Les dix positions du swing, de l'adresse à la fin. Repère : f vers la balle, h vers le haut, c vers la cible (droitier : sa gauche).
   bas : rotation du bassin, tor : du torse (degrés, + = s'éloigne de la cible) ; av : tronc vers la balle ; lat : tronc vers la cible ; dp : glissement du bassin ;
   m : mains (f, h, c) ; k : direction du club, des mains vers la tête ; tal : talon arrière levé ; reg : le regard, 0 = la balle, 1 = la cible. */
const POSES = [
  { bas: 0, tor: 3, av: 33, lat: -4, dp: 0, m: [.44, .76, .03], k: null, tal: 0, reg: 0 },
  { bas: 14, tor: 38, av: 33, lat: -5, dp: -.01, m: [.42, .86, -.40], k: [.06, .02, -1], tal: 0, reg: 0 },
  { bas: 32, tor: 70, av: 32, lat: -6, dp: -.02, m: [.28, 1.22, -.56], k: [-.30, .95, -.05], tal: 0, reg: 0 },
  { bas: 44, tor: 92, av: 31, lat: -6, dp: -.02, m: [.02, 1.60, -.40], k: [.12, .02, .99], tal: 0, reg: 0 },
  { bas: 14, tor: 58, av: 33, lat: -8, dp: .05, m: [.22, 1.24, -.46], k: [-.48, .84, .10], tal: .05, reg: 0 },
  { bas: -16, tor: 24, av: 34, lat: -11, dp: .09, m: [.42, .86, -.20], k: [.02, .16, -1], tal: .15, reg: 0 },
  { bas: -38, tor: -12, av: 33, lat: -14, dp: .11, m: [.44, .77, .10], k: null, tal: .35, reg: 0 },
  { bas: -58, tor: -46, av: 30, lat: -14, dp: .13, m: [.46, .92, .44], k: [.16, .02, 1], tal: .55, reg: .15 },
  { bas: -78, tor: -84, av: 20, lat: -10, dp: .15, m: [.24, 1.32, .54], k: [-.30, .93, .15], tal: .8, reg: .7 },
  { bas: -92, tor: -112, av: 4, lat: -4, dp: .17, m: [-.10, 1.55, .26], k: [-.55, -.32, -.77], tal: 1, reg: 1 }];
const CLES = ['bas', 'tor', 'av', 'lat', 'dp', 'tal', 'reg'], cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const H = V(0, 1, 0), F = V(1, 0, 0), CI = V(0, 0, -1), RAD = Math.PI / 180;

export class Golfeur {
  constructor(R, { tenue = 0, gaucher = false } = {}) {
    this.R = R; const h = R.q.detail > 1 ? .0150 : R.q.detail ? .018 : .022; this.g = new THREE.Group(); this.mats = Array.from({ length: NB_OS }, () => new THREE.Matrix4());
    const c = () => ({ value: new THREE.Color() }), u = this.u = { uOs: { value: this.mats }, uC1: c(), uC2: c(), uC3: c(), uC4: c(), uC5: c(), uPeau: c(), uCh: c(), uMotif: { value: 1 } };
    const m = matiere(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), { cle: 'golfeur', u, sommet: SOMMET, point: f => f.replace('#include <common>', '#include <common>\nvarying vec3 vR, vRn; varying float vM; uniform vec3 uC1, uC2, uC3, uC4, uC5, uPeau, uCh, uSolC; uniform float uMotif; float hT( vec2 p ) { p = fract( p * vec2( .1031, .1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); } float nT( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hT( i ), hT( i + vec2( 1, 0 ) ), f.x ), mix( hT( i + vec2( 0, 1 ) ), hT( i + vec2( 1, 1 ) ), f.x ), f.y ); }')
      .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .8;').replace('#include <normal_fragment_maps>', `${COULEURS} roughnessFactor = rug; if ( bos > .5 ) { vec3 gx = dFdx( -vViewPosition ), gy = dFdy( -vViewPosition ); float hb = t1 * .004 + t2 * .0005, hx = dFdx( hb ), hy = dFdy( hb ); vec3 r1 = cross( gy, normal ), r2 = cross( normal, gx ); float dt = dot( gx, r1 ); normal = normalize( abs( dt ) * normal - sign( dt ) * ( hx * r1 + hy * r2 ) ); }`)
      .replace('#include <lights_fragment_begin>', lumieres('1.')).replace('#include <aomap_fragment>', '{ float bord = pow( 1. - max( dot( normalize( vViewPosition ), normal ), 0. ), 3. ); reflectedLight.indirectDiffuse += diffuseColor.rgb * bord * .4; if ( id == 2 ) reflectedLight.directDiffuse += diffuseColor.rgb * vec3( .5, .14, .06 ) * uSolC * .22; }') }); m.fog = true;
    const o = this.maille = new THREE.Mesh(modele(h), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.customDepthMaterial = matiere(new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }), { cle: 'golfeur-ombre', u: { uOs: u.uOs }, sommet: SOMMET_OMBRE }); this.g.add(o); R.scene.add(this.g); this.habiller(tenue);
    this.pos = Array.from({ length: 24 }, () => V()); this.clubs = {}; this.phase = 0; this.t = 0; this.tete = V(); this.tete0 = V(); this.balance = 0; this.position(0, 0, gaucher);
  }
  habiller(t) { const T = TENUES[t % TENUES.length], u = this.u; for (const [k, n] of [['c1', 'uC1'], ['c2', 'uC2'], ['c3', 'uC3'], ['c4', 'uC4'], ['c5', 'uC5'], ['peau', 'uPeau'], ['ch', 'uCh']]) u[n].value.set(T[k]); u.uMotif.value = T.motif; }
  /** x, z : la balle. Le golfeur se place à sa distance de club. */
  position(x, z, gaucher = this.gaucher) { this.bx = x; this.bz = z; this.gaucher = !!gaucher; if (this.club) this.prendre(this.club, this.tee); }
  /** Prend un club et règle ses mains pour que la tête arrive juste derrière la balle. tee : hauteur de la balle. */
  prendre(c, tee = 0) {
    this.club = c; this.tee = tee; for (const k in this.clubs) this.clubs[k].visible = false; const o = this.clubs[c.id] ||= (() => { const q = fabriquerClub(c, this.R); this.g.add(q); return q; })(); o.visible = true; this.canne = o; const L = this.L = o.userData.L, k = borne((c.long - .89) / .25); this.k = k;
    this.baisse = mel(-.045, .035, k); this.plus = mel(5, -3, k); const m0 = POSES[0].m, h0 = m0[1] + this.baisse; this.fb = m0[0] + Math.sqrt(Math.max(.05, L * L - (h0 - .012) ** 2)); this.cb = mel(.0, .13, k); // le driver se joue balle vers l'avant
    const m6 = POSES[6].m; this.m6 = [m6[0], 0, m6[2] + this.cb * .5]; this.h6 = Math.sqrt(Math.max(.1, L * L - (this.fb - m6[0]) ** 2 - (this.m6[2] - this.cb) ** 2)) + .012 + Math.max(0, tee) * .5; this.g.scale.set(this.gaucher ? -1 : 1, 1, 1); this.g.position.set(this.bx + (this.gaucher ? 1 : -1) * (this.fb - .012), 0, this.bz + this.cb); this.poser(0);
  }
  mains(i) { const p = POSES[i]; if (i === 6) return [this.m6[0], this.h6, this.m6[2]]; const s = i < 1 || i === 5 ? 1 : i === 1 ? .6 : 0; return [p.m[0], p.m[1] + this.baisse * s, p.m[2]]; }
  cap(i) { const p = POSES[i]; if (p.k) return p.k; const m = this.mains(i), b = i ? [this.fb, .012 + Math.max(0, this.tee) * .5, this.cb] : [this.fb, .012, this.cb - .03], d = [b[0] - m[0], b[1] - m[1], b[2] - m[2]], l = L3(...d); return d.map(x => x / l); }
  /** Attitude à la phase u (0 à 9), interpolée entre les positions. */
  attitude(u) {
    u = borne(u, 0, 9); const i = Math.min(8, Math.floor(u)), t = u - i, q = [Math.max(0, i - 1), i, i + 1, Math.min(9, i + 2)], o = {}; for (const c of CLES) o[c] = cat(...q.map(j => POSES[j][c]), t); const M = q.map(j => this.mains(j)), K = q.map(j => this.cap(j)); o.m = [0, 1, 2].map(a => cat(M[0][a], M[1][a], M[2][a], M[3][a], t)); o.k = [0, 1, 2].map(a => cat(K[0][a], K[1][a], K[2][a], K[3][a], t)); const l = L3(...o.k); o.k = o.k.map(x => x / l); o.av += this.plus; return o;
  }
  /** Deux segments de a vers le but c, le coude ou le genou tiré vers `pole`. Écrit l'articulation dans out et ramène c à portée. */
  plier(a, c, l1, l2, pole, out) { const d = va.subVectors(c, a); let D = d.length(); const M = (l1 + l2) * .998; if (D > M) { c.copy(a).addScaledVector(d, M / D); D = M; } d.subVectors(c, a).normalize(); const k = borne((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), h = l1 * Math.sqrt(1 - k * k), p = vb.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 1, 0); p.normalize(); return out.copy(a).addScaledVector(d, l1 * k).addScaledVector(p, h); }
  /** Calcule le squelette à la phase demandée. fondu : attitude de départ, k : part déjà quittée. */
  poser(dt, fondu = null, k = 1) {
    let A = this.attitude(this.phase); if (fondu && k < 1) { const B = fondu, e = k * k * (3 - 2 * k), o = {}; for (const c of CLES) o[c] = mel(B[c], A[c], e); o.m = A.m.map((x, i) => mel(B.m[i], x, e)); o.k = A.k.map((x, i) => mel(B.k[i], x, e)); const l = L3(...o.k) || 1; o.k = o.k.map(x => x / l); A = o; } this.der = A;
    this.t += dt; const X = this.pos, t = this.t, vie = Math.sin(t * 1.6) * .003, bal = this.balance, at = this.phase < .05 ? 1 : 0; const fr = (v, a) => V().addScaledVector(F, a[0]).addScaledVector(H, a[1]).addScaledVector(CI, a[2]);
    const sp = Math.sin(A.av * RAD), P0 = X[0].set(0, .90 - .10 * sp * sp + this.baisse * .7 * doux(20, 30, A.av), 0).addScaledVector(F, -.17 * sp).addScaledVector(CI, A.dp + bal * .012); const U = H.clone().addScaledVector(F, Math.tan(A.av * RAD)).addScaledVector(CI, Math.tan(A.lat * RAD)).normalize();
    const tourner = (axe, a) => { const f = F.clone().addScaledVector(axe, -F.dot(axe)).normalize(), g = V().crossVectors(axe, f); return f.multiplyScalar(Math.cos(a)).addScaledVector(g, -Math.sin(a)).normalize(); }, Ub = H.clone().multiplyScalar(1.1).add(U).normalize(), Fb = tourner(Ub, A.bas * RAD), Fc = tourner(U, A.tor * RAD);
    X[1].copy(P0).addScaledVector(Ub, .150); X[2].copy(X[1]).addScaledVector(U, .150); const Uh = U.clone().addScaledVector(Fc, .10).normalize(); X[3].copy(X[2]).addScaledVector(Uh, .240 + vie); const G = V().crossVectors(Uh, Fc).normalize();
    // la tête reste sur la balle, puis suit le vol
    const balle = V(this.fb, 0, -this.cb).sub(X[3]).normalize(), loin = V(.10, .16, -1).normalize(), reg = this.vise ? Math.max(A.reg, this.vise) : A.reg, vue = balle.clone().lerp(loin, reg).addScaledVector(F, .25 * Math.sin(reg * Math.PI)).normalize(); const Ut = mel(.35, 1, reg) > .99 ? H.clone() : H.clone().multiplyScalar(mel(.75, 1.2, reg)).addScaledVector(U, .8).normalize(); const rv = V().crossVectors(Ut, vue).normalize(); const Ut2 = Ut.clone().addScaledVector(vue, -.0).normalize(); X[4].copy(X[3]).addScaledVector(Ut2, .31); if (rv.lengthSq() < .1) vue.copy(F);
    // le visage plonge un peu vers la balle
    if (reg < .95) { const pl = (1 - reg) * .34; Ut2.addScaledVector(V(vue.x, 0, vue.z).normalize(), pl).normalize(); X[4].copy(X[3]).addScaledVector(Ut2, .31); }
    const R0 = (i, a, b, av) => this.mats[i].multiplyMatrices(repere(T1, a, b, av), INV[i]); R0(0, P0, X[1], Fb); R0(1, X[1], X[2], Fb.clone().lerp(Fc, .5)); R0(2, X[2], X[3], Fc); R0(3, X[3], X[4], vue);
    // mains : ramenées à portée des deux épaules, le club suit
    const ep = c => V().copy(X[2]).addScaledVector(Uh, .170).addScaledVector(G, c * .180), eG = ep(1), eD = ep(-1), tend = c => X[14].subVectors(M, c > 0 ? eG : eD).normalize(); const M = fr(0, A.m).addScaledVector(H, Math.abs(bal) * .004 * at); for (let n = 0; n < 6; n++) for (const e of [eG, eD]) { const d = X[15].subVectors(M, e), l = d.length(), max = .605; if (l > max) M.addScaledVector(d, (max - l) / l); }
    const Kd = fr(0, A.k); if (this.phase < .9 || (this.phase > 5.3 && this.phase < 6.7)) { const z = M.y + Kd.y * this.L; if (z < .010) { const d = borne((.010 - M.y) / this.L, -1, 1), r = Math.sqrt(1 - d * d), h0 = Math.hypot(Kd.x, Kd.z) || 1; Kd.set(Kd.x / h0 * r, d, Kd.z / h0 * r); } }
    for (const c of [1, -1]) {
      const o = c > 0 ? 4 : 10, e = c > 0 ? eG : eD, gr = X[16].copy(M).addScaledVector(Kd, c > 0 ? -.045 : .045), bras = X[17].subVectors(e, gr).normalize(), po = X[6].copy(gr).addScaledVector(bras, .085), haut = doux(1.05, 1.45, M.y), pole = V().copy(U).multiplyScalar(-1).addScaledVector(G, c * mel(.15, .55, haut)).addScaledVector(Fc, mel(-.25, .0, haut)).addScaledVector(H, -.4 * haut);
      const q = this.plier(e, po, .285, .262, pole, X[7]); R0(o, e, q, Fc); R0(o + 1, q, po, Fc); const f = X[8].copy(gr); if (f.distanceTo(po) < .02) f.addScaledVector(Kd, .05); this.mats[o + 2].multiplyMatrices(repere(T1, X[18].copy(gr).addScaledVector(X[19].subVectors(po, gr).normalize(), .055), gr, Kd), INV[o + 2]);
      // jambes : pieds plantés, le talon arrière décolle après l'impact
      const h = X[10].copy(P0).addScaledVector(X[9].crossVectors(Ub, Fb).normalize(), c * .095).addScaledVector(Ub, -.025), ecartP = mel(.17, .25, this.k), ouv = c > 0 ? -.35 : .10, tl = c < 0 ? borne(A.tal) : 0, pv = c < 0 ? tl * 1.15 : 0, dk = V(Math.cos(ouv - pv), 0, 0).addScaledVector(CI, -Math.sin(ouv - pv)), ck = V(-.02, .085 + tl * .115, 0).addScaledVector(CI, c * ecartP).addScaledVector(dk, tl * .07); if (c < 0 && tl) ck.addScaledVector(CI, tl * .06);
      const ge = V().copy(dk).multiplyScalar(1).addScaledVector(Fb, .5).addScaledVector(CI, c > 0 ? .05 : tl * .5), n = this.plier(h, X[11].copy(ck), .432, .424, ge, X[12]); R0(o + 3, h, n, dk); R0(o + 4, n, X[11], dk); const pt = X[13].copy(X[11]).addScaledVector(dk, .16 * Math.cos(tl * .9)).addScaledVector(H, -.045 - tl * .115), hp = V(0, 1, 0).addScaledVector(dk, tl * 1.1).normalize(); this.mats[o + 5].multiplyMatrices(repere(T1, X[11], pt, hp), INV[o + 5]);
    }
    // le club : manche selon Kd, face vers l'avant du swing
    const y = V().copy(Kd).negate(), face = this.face(A, Kd), zc = V().copy(face).negate().addScaledVector(y, face.dot(y)).normalize(), xc = V().crossVectors(y, zc); T0.makeBasis(xc, y, zc).setPosition(M); this.canne.matrixAutoUpdate = false; this.canne.matrix.copy(T0); this.tete0.copy(this.tete); this.tete.copy(M).addScaledVector(Kd, this.L); this.g.updateMatrixWorld(true);
  }
  /** Sens de la face : perpendiculaire au manche, dans le plan du swing, vers la cible à l'impact. */
  face(A, Kd) { const a = A.tor * RAD * .9, r = V().copy(CI).multiplyScalar(Math.cos(a)).addScaledVector(F, Math.sin(a) * (a > 0 ? 1 : 1)); r.addScaledVector(Kd, -r.dot(Kd)); if (r.lengthSq() < .05) r.copy(H).addScaledVector(Kd, -H.dot(Kd)); return r.normalize(); }
  teteMonde(o = V()) { return o.copy(this.tete).applyMatrix4(this.g.matrixWorld); }
}
