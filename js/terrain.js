// Le practice : relief, zones de tonte, greens, bunkers, mare. Les mêmes formules servent au calcul de la balle et au dessin du sol.
import * as THREE from 'three';
import { V, borne, doux, mel, hasard } from './outils.js';
import { matiere, AMB, GLSL_CIEL, U_CIEL, lumieres, BRUIT } from './rendu.js';

/** Greens : x, z, rayon. d : distance peinte sur le panneau. */
export const GREENS = [[-13, 58, 7.5], [17, 88, 9], [-21, 113, 10], [9, 141, 11], [-14, 168, 12], [22, 196, 12.5], [-5, 226, 14]].map(([x, d, r]) => ({ x, z: -d, r, d: Math.round(Math.hypot(x, d)) }));
export const MARE = { x: 45, z: -124, a: 17, b: 11.5 };
/** Bunkers : x, z, demi-axes, rotation. */
const BUNKERS = [[-1, -57, 4.2, 2.6, .5], [30, -84, 3.2, 5.0, .3], [6, -80, 3.4, 2.2, -.4], [-35, -108, 3.2, 5.6, .1], [-9, -122, 4.6, 2.6, .6], [24, -147, 3.4, 5.8, -.3], [-30, -161, 3.6, 6.0, .2], [3, -181, 5.4, 3.0, .1], [38, -205, 4.0, 5.6, .3], [-24, -222, 3.6, 6.4, 0], [13, -238, 5.0, 3.4, -.3]];
/** Couloir du concours de drive : demi-largeur à la distance d. */
export const COULOIR = 17;
export const large = d => 33 + .085 * d, FOND = 292;

const bunk = (x, z) => { let m = 9; for (const [bx, bz, a, b, r] of BUNKERS) { const c = Math.cos(r), s = Math.sin(r), u = (x - bx) * c + (z - bz) * s, v = -(x - bx) * s + (z - bz) * c, t = Math.atan2(v, u), k = 1 + .16 * Math.sin(t * 3 + bx) + .07 * Math.sin(t * 5 + bz); m = Math.min(m, Math.hypot(u / a, v / b) / k); } return m; };
const mare = (x, z) => { const u = (x - MARE.x) / MARE.a, v = (z - MARE.z) / MARE.b, t = Math.atan2(v, u); return Math.hypot(u, v) / (1 + .12 * Math.sin(t * 2 + 1) + .06 * Math.sin(t * 5)); };
export const Terrain = {
  hauteur(x, z) {
    const d = Math.hypot(x, z), k = doux(9, 60, d) * (z > 0 ? 1 - doux(0, 30, z) * .5 : 1); let h = k * (.62 * Math.sin(x * .041 + 1.3) * Math.sin(z * .033 + .4) + .34 * Math.sin(x * .083 + z * .061) - .5 * doux(20, 110, d) + 1.5 * doux(150, 290, -z)); const L = Math.abs(x) - large(Math.max(0, -z)); h += doux(4, 34, L) * (2.2 + .9 * Math.sin(z * .05)) * k;
    for (const g of GREENS) { const r = Math.hypot(x - g.x, z - g.z); if (r < g.r * 2) { const q = 1 - doux(g.r * .85, g.r * 1.9, r); h += q * (.55 - (z - g.z) / g.r * .20); } }
    const b = bunk(x, z); if (b < 1.4) h -= .62 * (1 - doux(.45, 1.02, b)) - .14 * (1 - doux(.0, .3, Math.abs(b - 1.12))); const m = mare(x, z); if (m < 1.7) h = mel(h, m < 1 ? -1.9 : -1.15, 1 - doux(.9, 1.7, m)); return h;
  },
  normale(x, z) { const e = .3, a = this.hauteur(x - e, z) - this.hauteur(x + e, z), b = this.hauteur(x, z - e) - this.hauteur(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; },
  zone(x, z) { if (z > -3.2 && z < 6 && Math.abs(x) < 14) return 'tapis'; if (mare(x, z) < 1.02) return 'eau'; if (bunk(x, z) < 1) return 'sable'; for (const g of GREENS) if (Math.hypot(x - g.x, z - g.z) < g.r) return 'green'; return Math.abs(x) < large(Math.max(0, -z)) && z > -FOND + 12 ? 'tonte' : 'rough'; }
};
export const EAU = -1.42;

/** Carte du sol, calculée une fois : hauteur, puis ombre cuite des arbres, green, sable. */
export const EMPRISE = { x0: -130, z0: -330, lx: 260, lz: 380 };
function cartes(arbres, sol) {
  const n = 512, m = 768, H = new Float32Array(n * m), E = EMPRISE; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) H[j * n + i] = Terrain.hauteur(E.x0 + (i + .5) / n * E.lx, E.z0 + (j + .5) / m * E.lz); const h = new THREE.DataTexture(H, n, m, THREE.RedFormat, THREE.FloatType); h.minFilter = h.magFilter = THREE.NearestFilter; h.needsUpdate = true;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1536; const x = c.getContext('2d', { willReadFrequently: true }), px = X => (X - E.x0) / E.lx * c.width, pz = Z => (Z - E.z0) / E.lz * c.height, ex = c.width / E.lx; x.fillStyle = '#f00'; x.fillRect(0, 0, c.width, c.height);
  // ombres portées : le houppier couché dans le sens du soleil
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const y = o.getContext('2d'); const l = Math.hypot(sol.x, sol.z), dx = -sol.x / l, dz = -sol.z / l, al = l / Math.max(.12, sol.y), A = Math.atan2(dz, dx), r = hasard(5);
  for (const a of arbres) { const L = a.h * al; y.save(); y.translate(px(a.x), pz(a.z)); y.rotate(A); y.fillStyle = '#000'; y.globalAlpha = .9; y.fillRect(0, -.16 * a.h * .06 * ex, L * .5 * ex, .3 * ex + .02 * a.h * ex); for (let i = 0; i < 16; i++) { const u = r(), v = r() * 2 - 1, q = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); y.globalAlpha = .55; y.beginPath(); y.ellipse((a.bas + (1 - a.bas) * (.1 + u * .85)) * L * ex, v * a.r * .72 * q * ex, a.r * (.34 + .2 * r()) * al * .62 * ex, a.r * (.30 + .16 * r()) * ex, 0, 0, 7); y.fill(); } y.restore(); }
  x.filter = 'blur(1.4px)'; x.globalCompositeOperation = 'source-over'; x.drawImage(o, 0, 0); x.filter = 'none'; const d = x.getImageData(0, 0, c.width, c.height), D = d.data;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const X = E.x0 + (i + .5) / ex, Z = E.z0 + (j + .5) / c.height * E.lz, k = (j * c.width + i) * 4; let g = -9; for (const q of GREENS) { const e = q.r - Math.hypot(X - q.x, Z - q.z); if (e > g) g = e; } D[k + 1] = 128 + borne(g, -4, 4) * 31; D[k + 2] = 128 + borne(1 - bunk(X, Z), -.5, .5) * 254; D[k + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return { h, t };
}
const COMMUN = `uniform sampler2D tSol; const vec4 EMP = vec4( ${EMPRISE.x0}., ${EMPRISE.z0}., ${EMPRISE.lx}., ${EMPRISE.lz}. );
  vec4 solCarte( vec2 p ) { return texture2D( tSol, ( p - EMP.xy ) / EMP.zw ); } float larg( float z ) { return 33. + .085 * max( 0., -z ); }
  float couvert( vec2 p ) { vec2 u = ( p - EMP.xy ) / EMP.zw; return u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1. ? 1. : 0.; }`;
/** Couleur de l'herbe : bandes de tonte, semis, zones sèches. b : bruit fin, dist : recul. */
const HERBE = `
vec3 herbe( vec2 p, vec4 s, float dist, out float gr ) { float g = smoothstep( -.25, .25, ( s.g - .5 ) * 8.2 ), col = smoothstep( -1.5, -.9, ( s.g - .5 ) * 8.2 ) * ( 1. - g ), ton = smoothstep( .6, -.6, abs( p.x ) - larg( p.y ) + br( p * .3 ) * 2. - 1. ) * smoothstep( -282., -279., p.y );
  float n1 = br( p * .021 ), n2 = br( p * .09 + 4. ), n3 = br( p * .5 ), sec = smoothstep( .50, .85, n1 * .6 + n2 * .4 );
  float w = 4.6, q = p.x / w, ba = smoothstep( -.04, .04, sin( 3.14159 * q ) ) * 2. - 1., bz = smoothstep( -.04, .04, sin( 3.14159 * p.y / w ) ) * 2. - 1.; vec2 pg = p * mat2( .8, .6, -.6, .8 ); float bg = smoothstep( -.1, .1, sin( 3.14159 * pg.x / 1.3 ) ) * 2. - 1.;
  vec3 ro = mix( vec3( .060, .112, .020 ), vec3( .150, .165, .042 ), sec * .8 + n3 * .22 ), fa = mix( vec3( .085, .185, .026 ), vec3( .140, .205, .040 ), sec * .7 ) * ( 1. + .115 * ba + .05 * bz ), gn = vec3( .110, .262, .050 ) * ( 1. + .07 * bg );
  vec3 c = mix( ro * ( .80 + .4 * n3 ), fa, ton ); c = mix( c, vec3( .095, .215, .034 ), col * .8 ); c = mix( c, gn, g ); gr = max( g, col * .5 ); return c * ( .90 + .2 * n2 ); }`;

export class Sol {
  constructor(R, arbres) {
    this.R = R; const soleil = AMB.uSol.value, K = this.cartes = cartes(arbres, soleil), u = this.u = { tSol: { value: K.t }, tH: { value: K.h } }; this.g = new THREE.Group(); R.scene.add(this.g);
    // maillage serré là où l'œil regarde, lâche au loin
    const xs = [], zs = []; for (let i = -110; i <= 110; i++) { const a = Math.abs(i); xs.push(Math.sign(i) * (a <= 80 ? a * .8 : 64 + (a - 80) * 1.6 + Math.max(0, a - 95) ** 2.75 * .9)); } for (let j = 0; j <= 330; j++) { const v = j; zs.push(v < 20 ? 60 + (20 - v) ** 2.3 * .55 : v < 290 ? 60 - (v - 20) * 1.3 : 60 - 351 - (v - 290) * 1.3 - Math.max(0, v - 300) ** 2.1 * .75); }
    const P = [], N = [], I = [], w = xs.length; for (const z of zs) for (const x of xs) { P.push(x, Terrain.hauteur(x, z), z); N.push(...Terrain.normale(x, z)); } for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + w; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const m = matiere(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), { cle: 'sol', u, sommet: v => v.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;'),
      point: f => f.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform vec3 uSolC;\n${BRUIT}\n${COMMUN}\n${HERBE}\nfloat gCuit;`).replace('#include <color_fragment>', `if ( abs( vW.x ) < 14.45 && vW.z > -1.55 && vW.z < 4.75 ) discard; vec4 s = couvert( vW.xz ) > .5 ? solCarte( vW.xz ) : vec4( 1., 0., 0., 1. ); gCuit = s.r; float dist = length( vViewPosition ), gr; vec3 c = herbe( vW.xz, s, dist, gr ); float pres = exp( -dist * .05 );
        float f1 = br( vW.xz * 23. ), f2 = br( vW.xz * vec2( 71., 63. ) ); c *= 1. + ( ( f1 - .5 ) * .5 + ( f2 - .5 ) * .7 ) * pres * ( 1. - gr * .6 ); float sab = smoothstep( .47, .50, s.b + ( br( vW.xz * 1.7 ) - .5 ) * .03 ); vec3 sable = vec3( .72, .60, .42 ) * ( .86 + .16 * br( vW.xz * 5. ) + .14 * sin( vW.x * 14. + br( vW.xz * .8 ) * 9. ) * pres ); c = mix( c, sable, sab ); c *= 1. - .35 * smoothstep( .455, .475, s.b ) * ( 1. - sab );
        float ber = smoothstep( .35, -.35, vW.y - ${EAU.toFixed(2)} ) * step( 30., vW.x ); c = mix( c, vec3( .06, .055, .035 ), ber ); diffuseColor.rgb = c;`)
        .replace('#include <normal_fragment_maps>', `{ float e = pres * ( 1. - gr * .7 ); normal = normalize( normal + ( vec3( br( vW.xz * 31. ), br( vW.zx * 29. + 7. ), 0. ) - vec3( .5, .5, 0. ) ) * .55 * e ); }`)
        .replace('#include <lights_fragment_begin>', lumieres('gCuit'))
        .replace('#include <aomap_fragment>', `{ vec3 V0 = normalize( vViewPosition ), L0 = normalize( ( viewMatrix * vec4( uSol, 0. ) ).xyz ); float contre = pow( max( dot( -V0, L0 ), 0. ), 3. ); reflectedLight.directDiffuse += diffuseColor.rgb * uSolC * vec3( 1.1, 1.2, .5 ) * contre * gCuit * ( 1. - sab ) * .9; reflectedLight.indirectDiffuse *= mix( .72, 1., gCuit ); }`) }); m.fog = true;
    const o = this.sol = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; this.g.add(o); this.eau(); this.brins();
  }
  eau() {
    const m = matiere(new THREE.ShaderMaterial({ transparent: true, fog: false, uniforms: { ...AMB }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT; uniform vec3 uSolC; varying vec3 vW; ${U_CIEL}\n${GLSL_CIEL}\n${BRUIT}
        void main() { vec3 v = normalize( vW - cameraPosition ); vec2 p = vW.xz; float a = br( p * 1.3 + uT * .35 ), b = br( p.yx * 1.9 - uT * .28 ), c = br( p * 5. + uT * .9 ); vec3 n = normalize( vec3( ( a - .5 ) * .09 + ( c - .5 ) * .05, 1., ( b - .5 ) * .09 + ( c - .5 ) * .05 ) ), r = reflect( v, n ); r.y = abs( r.y ); float F = .04 + .96 * pow( 1. - max( dot( -v, n ), 0. ), 4. );
          vec3 ciel = cielBase( r ); float arb = smoothstep( .16, .05, r.y + ( br( vec2( atan( r.x, r.z ) * 40., 1. ) ) - .5 ) * .06 ); ciel = mix( ciel, vec3( .035, .06, .022 ), arb * .85 ); vec3 col = mix( vec3( .022, .045, .035 ), ciel, F ) + uSolC * pow( max( dot( r, uSol ), 0. ), 500. ) * 14.; gl_FragColor = vec4( col, .97 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n } ` }), { cle: 'eau' });
    m.onBeforeCompile = () => { }; const o = new THREE.Mesh(new THREE.PlaneGeometry(MARE.a * 2.7, MARE.b * 2.9).rotateX(-Math.PI / 2), m); o.position.set(MARE.x, EAU, MARE.z); o.renderOrder = 6; this.g.add(o);
  }
  /** Des brins autour de la caméra : un carré qui se répète et la suit, haut dans le rough, ras sur les greens. */
  brins() {
    const n = this.R.q.brins; if (!n) return; const T = 26, r = hasard(9), A = [], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.6, .55, 0, .6, .55, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); for (let i = 0; i < n; i++) A.push(r() * T, r() * T, r() * 6.283, r()); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = n;
    const u = { ...this.u, uCam: this.uCam = { value: V() } };
    const m = matiere(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { cle: 'brins', u, sommet: v => v.replace('#include <common>', `#include <common>\nattribute vec4 aB; uniform vec3 uCam; uniform float uT; uniform sampler2D tH; varying vec3 vC; varying float vCu;\n${BRUIT}\n${COMMUN}\n${HERBE}
        float haut( vec2 p ) { vec2 u = ( p - EMP.xy ) / EMP.zw * vec2( 512., 768. ) - .5, i = floor( u ), f = u - i; vec4 h = vec4( texelFetch( tH, ivec2( i ), 0 ).r, texelFetch( tH, ivec2( i ) + ivec2( 1, 0 ), 0 ).r, texelFetch( tH, ivec2( i ) + ivec2( 0, 1 ), 0 ).r, texelFetch( tH, ivec2( i ) + ivec2( 1, 1 ), 0 ).r ); return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y ); }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0., 1., 0. );').replace('#include <begin_vertex>', `const float T = ${T}.; vec2 o = mod( aB.xy - uCam.xz, T ) - T * .5, P = uCam.xz + o; float D = length( o ), gr; vec4 s = couvert( P ) > .5 ? solCarte( P ) : vec4( 1., 0., 0., 1. ); vec3 c = herbe( P, s, D, gr ); float ton = smoothstep( .6, -.6, abs( P.x ) - larg( P.y ) ), H = mix( mix( .115, .036, ton ), .0, max( gr, smoothstep( .44, .48, s.b ) ) ) * ( .55 + .9 * aB.w ) * smoothstep( T * .5, T * .28, D );
        if ( P.y > -3.4 && P.y < 9. && abs( P.x ) < 15. ) H = 0.; float w = .0032 + D * .0011, a = aB.z; vec2 di = vec2( cos( a ), sin( a ) ); float pl = position.y * position.y * H * ( .35 + .5 * sin( uT * 1.7 + P.x * .5 + P.y * .3 + a ) ); vec3 transformed = H < .008 ? vec3( 0., -50., 0. ) : vec3( P.x + di.x * position.x * w + di.y * pl, haut( P ) + position.y * H - .004, P.y + di.y * position.x * w - di.x * pl ); vC = c * mix( .95, 1.5, position.y ) * ( .8 + .4 * fract( aB.w * 7. ) ); vCu = s.r;`),
      point: f => f.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying float vCu; uniform vec3 uSolC;').replace('#include <color_fragment>', 'diffuseColor.rgb = vC;').replace('#include <lights_fragment_begin>', 'vec3 geometryNormalF = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ); normal = geometryNormalF;\n' + lumieres('vCu')).replace('#include <aomap_fragment>', `{ vec3 V0 = normalize( vViewPosition ), L0 = normalize( ( viewMatrix * vec4( uSol, 0. ) ).xyz ); reflectedLight.directDiffuse += diffuseColor.rgb * uSolC * vec3( 1.1, 1.2, .5 ) * pow( max( dot( -V0, L0 ), 0. ), 3. ) * vCu * .9; }`) }); m.fog = true;
    const o = this.herbes = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; this.g.add(o);
  }
  maj(cam, f) { if (this.uCam) this.uCam.value.copy(cam.position).addScaledVector(f, 9); }
}
