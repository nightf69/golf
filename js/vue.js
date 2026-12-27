// La caméra : derrière le joueur à l'adresse, sur la balle en vol, près du point de chute à l'arrivée.
import { V, borne, mel, doux, vers } from './outils.js';
import { Terrain, large, GREENS } from './terrain.js';
export class Vue {
  constructor(cam) { this.cam = cam; this.mode = 'jeu'; this.oe = V(0, 1.6, 4); this.but = V(0, 1, -10); this.fov = 42; this.t = 0; this.plan = 0; this.cap = 0; this.net = true; }
  aller(mode, net = false) { this.mode = mode; this.t = 0; this.plan = 0; this.net = net; }
  /** g : 1 pour un gaucher, sinon -1. b : balle. chute : { x, z, t, fx, fz } prévue. */
  maj(dt, { g = -1, cap = 0, b = null, chute = null }) {
    this.t += dt; this.cap = this.net ? cap : vers(this.cap, cap, 5, dt); const c = this.cap, m = this.mode, D = V(Math.sin(c), 0, -Math.cos(c)), L = V(Math.cos(c), 0, Math.sin(c)), oe = V(), but = V(), larg = innerWidth / innerHeight, etroit = larg < 1.1, cote = etroit ? 2.45 : .95; let fov = 40, r = 4.5;
    if (m === 'jeu') { oe.copy(D).multiplyScalar(-4.3).addScaledVector(L, -g * .42); oe.y = 1.62; but.copy(D).multiplyScalar(12).addScaledVector(L, g * cote); but.y = -.75; fov = etroit ? 58 : 40; }
    else if (m === 'calibrage') { oe.copy(D).multiplyScalar(-3.7).addScaledVector(L, -g * 1.5); oe.y = 1.5; but.copy(L).multiplyScalar(etroit ? g * .5 : -.85 + g * .5).addScaledVector(D, .3); but.y = .95; fov = 42; }
    else if (m === 'vol') { // comme à la télé : on reste au départ, on resserre sur la balle
      const p = b.p, k = doux(0, .9, this.t), d = Math.hypot(p[0], p[2]); oe.copy(D).multiplyScalar(mel(-4.3, -5.2, k)).addScaledVector(L, -g * mel(.42, .8, k)); oe.y = mel(1.62, 2.7, k); but.set(p[0], mel(-.75, p[1] * .62 + 1, k), p[2]); if (d < 14) but.lerp(V(D.x * 12, -.75, D.z * 12).addScaledVector(L, g * cote), 1 - d / 14); fov = mel(40, mel(34, 15, doux(20, 190, d)), k); r = 7; }
    else if (m === 'chute') { const q = chute, d = Math.hypot(q.fx, q.fz) || 1, ux = q.fx / d, uz = q.fz / d, rec = mel(9, 17, borne(d / 220)), s = q.fx > 0 ? -1 : 1; oe.set(q.x - ux * rec - uz * s * rec * .45, 0, q.z - uz * rec + ux * s * rec * .45); for (const G of GREENS) { const ex = oe.x - G.x, ez = oe.z - G.z, e = Math.hypot(ex, ez) || 1; if (e < 10) { oe.x += ex / e * (10 - e); oe.z += ez / e * (10 - e); } } const lx = large(-oe.z) - 2; oe.x = borne(oe.x, -lx, lx); oe.y = Math.max(Terrain.hauteur(oe.x, oe.z), Terrain.hauteur(q.fx, q.fz)) + mel(3.2, 5.6, borne(d / 220)); const p = b.p, h = Terrain.hauteur(p[0], p[2]), vu = borne((p[1] - h) / 14); but.set(mel(q.fx, p[0], .55), mel(h + .3, p[1] * .6 + h, vu), mel(q.fz, p[2], .55)); fov = mel(42, 28, borne((Math.hypot(p[0] - oe.x, p[2] - oe.z) - 14) / 26)); r = 5; }
    else if (m === 'titre') { const T = [11, 9, 11][this.plan]; if (this.t > T) { this.t = 0; this.plan = (this.plan + 1) % 3; this.net = true; } const k = this.t / T, w = innerWidth > 900 ? 1 : 0;
      if (this.plan === 0) { oe.set(mel(.9, .5, k), 1.45, mel(4.6, 4.0, k)); but.set(-3.1 * w - .5, .8, -3); fov = 42; } else if (this.plan === 1) { oe.set(mel(3.4, 3.0, k), 1.15, mel(-2.2, -1.2, k)); but.set(-.4, .95, mel(-.1, .3, k) + .85 * w); fov = 40; } else { oe.set(mel(-10, 6, k), mel(8, 12, k), mel(-20, -44, k)); but.set(-22 * w, 2, -150); fov = 46; } }
    else { const a = this.t * .10 + .9; oe.set(Math.sin(a) * 3.8 + g * .6, 1.45, -Math.cos(a) * 3.4); but.set(g * .6, 1.0, 0); if (innerWidth > 900) { const q = V(but.z - oe.z, 0, -(but.x - oe.x)).normalize(); but.addScaledVector(q, .85); } fov = 42; }
    const sol = Terrain.hauteur(oe.x, oe.z) + .35; if (oe.y < sol) oe.y = sol; const k = this.net ? 1 : 1 - Math.exp(-dt * r); if (m === 'vol' && !this.net) { this.oe.lerp(oe, k); this.but.lerp(but, 1 - Math.exp(-dt * 11)); } else { this.oe.lerp(oe, k); this.but.lerp(but, k); } this.fov = this.net ? fov : vers(this.fov, fov, 4, dt); this.net = false;
    const cam = this.cam; cam.position.copy(this.oe); cam.up.set(0, 1, 0); cam.lookAt(this.but); if (Math.abs(cam.fov - this.fov) > .01) { cam.fov = this.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  }
}
