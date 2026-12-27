// Le vol de la balle : traînée, portance due à l'effet, rebonds, roule. Aucune image ici.
// Repère du jeu : la cible est vers -z, la droite vers +x, le haut vers +y. Mètres et secondes.
import { borne, mel } from './outils.js';
export const RAYON = .02135; const MASSE = .04593, AIR = 1.225, G = 9.81, K = .5 * AIR * Math.PI * RAYON ** 2 / MASSE, MPH = .44704, RPM = Math.PI / 30;

/** Les clubs. tete : vitesse de tête, balle : vitesse de balle (mph), monte : angle de départ, effet : tours par minute,
 *  d'après les moyennes du PGA Tour publiées par TrackMan (table historique) ; le sandwedge prolonge la série. long : longueur du club en mètres. */
export const CLUBS = [
  { id: 'D', nom: 'Driver', tete: 113, balle: 167, monte: 10.9, effet: 2686, vol: 275, long: 1.14, sorte: 'bois', tee: .045, loft: 11 },
  { id: 'B3', nom: 'Bois 3', tete: 107, balle: 158, monte: 9.2, effet: 3655, vol: 243, long: 1.08, sorte: 'bois', tee: .012, loft: 15 },
  { id: 'H', nom: 'Hybride', tete: 100, balle: 146, monte: 10.2, effet: 4437, vol: 225, long: 1.02, sorte: 'hybride', tee: 0, loft: 19 },
  { id: '5', nom: 'Fer 5', tete: 94, balle: 132, monte: 12.1, effet: 5361, vol: 194, long: .97, sorte: 'fer', tee: 0, loft: 26 },
  { id: '6', nom: 'Fer 6', tete: 92, balle: 127, monte: 14.1, effet: 6231, vol: 183, long: .955, sorte: 'fer', tee: 0, loft: 30 },
  { id: '7', nom: 'Fer 7', tete: 90, balle: 120, monte: 16.3, effet: 7097, vol: 172, long: .94, sorte: 'fer', tee: 0, loft: 34 },
  { id: '8', nom: 'Fer 8', tete: 87, balle: 115, monte: 18.1, effet: 7998, vol: 160, long: .925, sorte: 'fer', tee: 0, loft: 38 },
  { id: '9', nom: 'Fer 9', tete: 85, balle: 109, monte: 20.4, effet: 8647, vol: 148, long: .91, sorte: 'fer', tee: 0, loft: 42 },
  { id: 'PW', nom: 'Pitch', tete: 83, balle: 102, monte: 24.2, effet: 9304, vol: 136, long: .90, sorte: 'fer', tee: 0, loft: 46 },
  { id: 'SW', nom: 'Sandwedge', tete: 78, balle: 84, monte: 31, effet: 9900, vol: 0, long: .89, sorte: 'fer', tee: 0, loft: 56 }];
/** Un swing plein du joueur vaut cette part de la vitesse d'un professionnel. */
export const AMATEUR = .92;

/** Conditions de départ. puissance : 1 = swing plein du joueur ; face et chemin en degrés, + = à droite ; contact : 1 = plein centre, 0 = raté ; rase : balle prise trop haut. */
export function frappe(club, { puissance = 1, face = 0, chemin = 0, contact = 1, rase = 0 } = {}) {
  const k = puissance * AMATEUR, c = borne(contact, .1, 1), v = club.balle * MPH * k * mel(.55, 1, c), monte = Math.max(1.2, club.monte * mel(1, 1.14, borne(1 - k)) * (1 - .78 * rase)), effet = club.effet * k * mel(.6, 1, c) * (1 - .55 * rase), diff = face - chemin;
  return { v, tete: club.tete * MPH * k, monte, effet, cap: face * .8 + chemin * .2, axe: borne(diff * (club.loft < 20 ? 3.0 : 2.0), -45, 45) };
}
/** Coefficients de traînée et de portance selon l'effet réduit S = r.w / v. */
export const COEF = { d0: .232, d1: .200, l0: .0272, l1: 1.613, l2: -1.477, lMax: .266, frein: 1 / 26 };
export class Balle {
  constructor() { this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.etat = 'pose'; }
  poser(x, y, z) { this.p = [x, y + RAYON, z]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.etat = 'pose'; this.t = 0; this.haut = 0; this.rebonds = 0; this.vol = null; this.touche = null; this.arret = 0; return this; }
  lancer(d) { const a = d.cap * Math.PI / 180, m = d.monte * Math.PI / 180, x = d.axe * Math.PI / 180, w = d.effet * RPM, c = Math.cos(m); this.v = [Math.sin(a) * c * d.v, Math.sin(m) * d.v, -Math.cos(a) * c * d.v];
    // effet arrière : axe horizontal, à droite de la direction de vol ; incliné, il fait tourner la balle
    const r = [Math.cos(a), 0, Math.sin(a)]; this.w = [r[0] * Math.cos(x) * w, -Math.sin(x) * w, r[2] * Math.cos(x) * w]; this.depart = [...this.p]; this.etat = 'vol'; this.t = 0; this.haut = 0; this.rebonds = 0; this.vol = null; this.arret = 0; }
  /** Un pas de temps. T : terrain, avec hauteur(x, z), normale(x, z) et zone(x, z). evt(nom, données). */
  avancer(dt, T, evt = () => { }) {
    if (this.etat === 'pose') return; this.t += dt; const { p, v, w } = this;
    if (this.etat === 'vol') {
      const V = Math.hypot(...v), W = Math.hypot(...w), S = RAYON * W / Math.max(V, 1), cd = COEF.d0 + COEF.d1 * S, cl = Math.min(COEF.lMax, S > .002 ? COEF.l0 + COEF.l1 * S + COEF.l2 * S * S : 0), D = K * cd * V, L = W > 1 ? K * Math.max(0, cl) * V / W : 0;
      v[0] += dt * (-D * v[0] + L * (w[1] * v[2] - w[2] * v[1])); v[1] += dt * (-G - D * v[1] + L * (w[2] * v[0] - w[0] * v[2])); v[2] += dt * (-D * v[2] + L * (w[0] * v[1] - w[1] * v[0])); const f = Math.exp(-dt * COEF.frein); w[0] *= f; w[1] *= f; w[2] *= f;
      for (let i = 0; i < 3; i++) p[i] += v[i] * dt; if (!this.rebonds) this.haut = Math.max(this.haut, p[1] - RAYON - this.depart[1]);
      const h = T.hauteur(p[0], p[2]) + RAYON; if (p[1] <= h && v[1] < 2) this.rebond(T, h, evt); return;
    }
    // roule : la pente pousse, l'herbe freine
    const z = T.zone(p[0], p[2]), n = T.normale(p[0], p[2]), R = { green: .75, tonte: 2.3, tapis: 1.2, rough: 5.2, sable: 14, eau: 30 }[z] || 2, V = Math.hypot(v[0], v[2]); if (z === 'eau') return this.couler(evt);
    v[0] += dt * G * n[0]; v[2] += dt * G * n[2]; const V2 = Math.hypot(v[0], v[2]), q = Math.max(0, V2 - R * dt) / (V2 || 1); v[0] *= q; v[2] *= q; p[0] += v[0] * dt; p[2] += v[2] * dt; p[1] = T.hauteur(p[0], p[2]) + RAYON; this.arret = V < .12 ? this.arret + dt : 0; if (this.arret > .15 || this.t > 30) { this.etat = 'pose'; this.v = [0, 0, 0]; evt('arret', this); }
  }
  couler(evt) { this.etat = 'pose'; this.noyee = true; this.v = [0, 0, 0]; evt('eau', this); evt('arret', this); }
  rebond(T, h, evt) {
    const { p, v, w } = this, zone = T.zone(p[0], p[2]); p[1] = h; if (!this.vol) this.vol = { x: p[0], z: p[2], d: Math.hypot(p[0] - this.depart[0], p[2] - this.depart[2]), t: this.t, zone }; if (zone === 'eau') return this.couler(evt);
    const n = T.normale(p[0], p[2]), vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], sol = { green: [.40, .36], tonte: [.36, .42], tapis: [.45, .5], rough: [.22, .55], sable: [.05, .85] }[zone] || [.34, .42], choc = Math.abs(vn);
    evt('sol', { choc, zone, n: this.rebonds, x: p[0], y: p[1], z: p[2] }); this.rebonds++; const e = sol[0] * borne(1.15 - choc / 45, .45, 1), tg = [v[0] - vn * n[0], v[1] - vn * n[1], v[2] - vn * n[2]];
    // l'effet arrière mord le sol : il retient la balle, et la ramène si elle tombe raide
    const vs = [w[1] * n[2] - w[2] * n[1], w[2] * n[0] - w[0] * n[2], w[0] * n[1] - w[1] * n[0]].map(q => q * RAYON), raide = choc / (choc + Math.hypot(...tg) + .1), mord = Math.min(1, sol[1] * mel(.55, 2.3, raide));
    for (let i = 0; i < 3; i++) v[i] = tg[i] * (1 - mord) + vs[i] * .20 * mord - n[i] * vn * e; for (let i = 0; i < 3; i++) w[i] *= .45; if (-vn * e < .55 || this.rebonds > 14) { this.etat = 'roule'; v[1] = 0; }
  }
}
const PLAT = { hauteur: () => 0, normale: () => [0, 1, 0], zone: () => 'tonte' };
/** Vol simulé d'avance sur terrain plat : portée, flèche, longueur totale. */
export function prevoir(club, coup = {}, T = PLAT) { const b = new Balle().poser(0, club.tee, 0), d = frappe(club, coup); b.lancer(d); let n = 0; while (b.etat !== 'pose' && n++ < 9000) b.avancer(1 / 240, T); return { vol: b.vol?.d || 0, haut: b.haut, total: Math.hypot(b.p[0], b.p[2]), x: b.p[0], xVol: b.vol?.x || 0, t: b.vol?.t || 0, depart: d }; }
/** Portée de chaque club pour un swing plein du joueur. */
export function portees() { for (const c of CLUBS) c.portee = Math.round(prevoir(c).vol); return CLUBS; }
