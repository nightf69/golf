// Les arbres : un tronc et des touffes de feuilles, en quelques modèles recopiés partout.
import * as THREE from 'three';
import { V, hasard, mel, doux, Bruit } from './outils.js';
import { matiere, lumieres, AMB } from './rendu.js';
import { Terrain, large, FOND } from './terrain.js';

/** Où poussent les arbres. sorte 0 : chêne, 1 : tilleul, 2 : peuplier. */
export function semer() {
  const r = hasard(23), l = [], mettre = (x, z, s, h) => l.push({ x, z, sorte: s, h, r: h * [.44, .36, .13][s], bas: [.17, .16, .04][s], a: r() * 6.28, t: r() });
  for (const c of [-1, 1]) for (let rang = 0; rang < 4; rang++) for (let d = rang ? -34 : 12; d < FOND + 14; d += mel(6.5, 11.5, r()) * (rang ? 1 : 1.5)) { const x = c * (large(Math.max(0, d)) + 8 + rang * 8.5 + r() * 5); if (rang === 0 && r() < .30) continue; mettre(x, -d, r() < .55 ? 0 : 1, mel(9, 15, r()) + rang * 1.3); }
  for (let rang = 0; rang < 4; rang++) for (let x = -96; x < 96; x += mel(6, 10, r())) mettre(x, -FOND - 6 - rang * 9 - r() * 5, r() < .6 ? 0 : 1, mel(11, 17, r()) + rang * 1.2);
  for (let i = 0; i < 9; i++) mettre(-large(150) - 1.5 + r(), -118 - i * 7.2, 2, mel(17, 22, r())); return l;
}
/** Dessin des feuilles d'une touffe : une image faite au chargement. */
function feuilles() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = hasard(3); for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, g = 150 + r() * 105; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(r() * 6.28); x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath(); const l = 11 + r() * 9; x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .62, l, 0); x.quadraticCurveTo(0, l * .62, -l, 0); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function modele(sorte, dens, graine) {
  const r = hasard(graine), P = [], N = [], U = [], C = [], I = [], B = new Bruit(graine), tri = (...a) => I.push(...a);
  // tronc et quelques branches
  const bois = (a, b, r0, r1, n = 6) => { const o = P.length / 3, d = V().subVectors(b, a).normalize(), x = V(d.y, -d.x, .01).normalize(), y = V().crossVectors(d, x); for (const [p, q] of [[a, r0], [b, r1]]) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, e = V().addScaledVector(x, Math.cos(t)).addScaledVector(y, Math.sin(t)); P.push(p.x + e.x * q, p.y + e.y * q, p.z + e.z * q); N.push(e.x, e.y, e.z); U.push(-1, i / n); C.push(.6, 0); } for (let i = 0; i < n; i++) tri(o + i, o + i + n + 1, o + i + 1, o + i + 1, o + i + n + 1, o + i + n + 2); };
  const R = [.44, .36, .13][sorte], bas = [.17, .16, .04][sorte]; bois(V(0, -.03, 0), V(.01, .45, 0), .026, .014, 7); for (let i = 0; i < 6; i++) { const a = i * 2.4 + r(); bois(V(0, bas + .04 + i * .04, 0), V(Math.cos(a) * R * .6, bas + .26 + i * .06, Math.sin(a) * R * .6), .010, .003, 4); }
  const cy = (1 + bas) / 2, ry = (1 - bas) / 2, n = Math.round([230, 210, 190][sorte] * dens), T = [.105, .095, .058][sorte] / Math.sqrt(dens) ** .8;
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, h = Math.sqrt(1 - y * y), bos = 1 + .34 * B.n(Math.cos(a) * h * 1.9 + 3, y * 1.9 + Math.sin(a) * h * 1.9), k = (.62 + .38 * Math.sqrt(r())) * bos, form = sorte === 2 ? mel(1.1, .55, doux(-.4, 1, y)) : sorte === 1 ? mel(1.08, .72, doux(-.2, 1, y)) : 1;
    const p = V(Math.cos(a) * h * R * k * form, cy + y * ry * Math.min(1.02, k + .12), Math.sin(a) * h * R * k * form), nn = V(Math.cos(a) * h, y * .9 + .25, Math.sin(a) * h).normalize(), t = T * (.75 + r() * .6), q = V(r() - .5, r() - .5, r() - .5).normalize(), e1 = V().crossVectors(nn.clone().lerp(q, .75).normalize(), q).normalize(), e2 = V().crossVectors(e1, nn.clone().lerp(q, .6)).normalize(), o = P.length / 3, creux = Math.min(1, Math.max(.22, (k - .55) * 1.7)) * mel(.62, 1, (y + 1) / 2);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const s = V().copy(p).addScaledVector(e1, u * t).addScaledVector(e2, v * t); P.push(s.x, s.y, s.z); const m = V(s.x / R, (s.y - cy) / ry, s.z / R).normalize().lerp(nn, .4).normalize(); N.push(m.x, m.y, m.z); U.push(u * .5 + .5, v * .5 + .5); C.push(creux, r()); } tri(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setIndex(I); return g;
}
export class Arbres {
  constructor(R, liste) {
    this.g = new THREE.Group(); R.scene.add(this.g); const t = { value: feuilles() }, cache = R.q.direct ? .42 : .38;
    const m = matiere(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: !!R.q.msaa }), { cle: 'arbre' + cache, u: { tF: t }, sommet: v => v.replace('#include <common>', '#include <common>\nattribute vec2 aC; attribute float aT; uniform float uT; varying vec2 vU, vC2; varying float vT; varying vec3 vNo;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vU = uv; vC2 = aC; vT = aT; vNo = normalize( mat3( instanceMatrix ) * normal ); if ( uv.x >= 0. ) { float w = sin( uT * 1.3 + aT * 20. + position.y * 5. ) * .006 + sin( uT * 3.7 + aC.y * 20. ) * .0025; transformed.xz += w * position.y; }`),
      point: f => f.replace('#include <common>', '#include <common>\nuniform sampler2D tF; uniform vec3 uSolC; varying vec2 vU, vC2; varying float vT; varying vec3 vNo;').replace('#include <color_fragment>', `float feu = step( 0., vU.x ), cre = vC2.x; if ( feu > .5 ) { vec4 q = texture2D( tF, vU ); if ( q.a < ${cache} ) discard; diffuseColor.rgb = mix( vec3( .050, .108, .018 ), vec3( .150, .190, .030 ), vT * .55 + vC2.y * .4 ) * ( .55 + .6 * q.r ); } else diffuseColor.rgb = vec3( .10, .075, .05 );`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( vNo, 0. ) ).xyz ); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_begin>', lumieres('1.').replace('if ( loin < 1. && receiveShadow )', 'if ( false )'))
        .replace('#include <aomap_fragment>', `{ vec3 V0 = normalize( vViewPosition ), L0 = normalize( ( viewMatrix * vec4( uSol, 0. ) ).xyz ); float c0 = pow( max( dot( -V0, L0 ), 0. ), 2.5 ); reflectedLight.directDiffuse *= mix( .25, 1., cre ); reflectedLight.indirectDiffuse *= mix( .35, 1.05, cre ); reflectedLight.directDiffuse += feu * diffuseColor.rgb * uSolC * vec3( 1.3, 1.25, .4 ) * ( .16 + c0 * 1.3 ) * cre; }`) }); m.fog = true;
    // les arbres proches ont plus de feuilles que ceux du fond
    for (let s = 0; s < 3; s++) for (const loin of [0, 1]) { const l = liste.filter(a => a.sorte === s && (a.z < -120 ? 1 : 0) === loin); if (!l.length) continue; const g = modele(s, R.q.feuilles * (loin ? .6 : 1.25), 7 + s * 3 + loin), o = new THREE.InstancedMesh(g, m, l.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new Float32Array(l.length); l.forEach((a, i) => { M.compose(V(a.x, Terrain.hauteur(a.x, a.z) - .1, a.z), Q.setFromAxisAngle(V(0, 1, 0), a.a), V(a.h, a.h, a.h)); o.setMatrixAt(i, M); T[i] = a.t; }); g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 1)); o.frustumCulled = false; this.g.add(o); }
  }
}
