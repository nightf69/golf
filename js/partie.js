// Les règles : le seau libre, les drapeaux, le concours de drive. Et les golfeurs qui jouent seuls à côté.
import * as THREE from 'three';
import { V, borne, mel, doux, hasard } from './outils.js';
import { Balle, CLUBS, frappe, prevoir } from './balle.js';
import { Terrain, GREENS, COULOIR } from './terrain.js';

export const NIVEAUX = { facile: { exigence: .45, aide: .6, large: 1.45 }, normal: { exigence: .8, aide: .3, large: 1.15 }, difficile: { exigence: 1.2, aide: 0, large: .9 } };
export const MODES = { seau: { nom: 'Seau libre', balles: 30 }, drapeaux: { nom: 'Drapeaux', balles: 10 }, drive: { nom: 'Concours de drive', balles: 6 } };
const PAS = 1 / 240;
export const clubPour = d => { let c = CLUBS[0]; for (const q of CLUBS) if (q.portee * 1.02 >= d) c = q; return c; };

export class Partie {
  /** evt(nom, données) : 'balle', 'pret', 'impact', 'sol', 'objet', 'fin-balle', 'fin'. */
  constructor(mode, niveau, evt) {
    this.mode = mode; this.niveau = niveau; this.N = NIVEAUX[niveau]; this.evt = evt; this.total = MODES[mode].balles; this.restantes = this.total; this.coups = []; this.score = 0; this.b = new Balle(); this.club = CLUBS[mode === 'drive' ? 0 : 5]; this.cap = 0; this.etat = 'attente'; this.t = 0; this.reste = 0; this.cible = null;
    const r = hasard(Date.now() % 1e6), o = []; while (o.length < this.total) { const l = GREENS.map((_, i) => i).sort(() => r() - .5); if (l[0] === o[o.length - 1]) l.push(l.shift()); o.push(...l); } this.ordre = o; this.suivante();
  }
  suivante() {
    if (!this.restantes) { this.etat = 'fini'; this.evt('fin'); return; } this.etat = 'pret'; this.t = 0; this.touches = []; if (this.mode === 'drapeaux') { this.cible = GREENS[this.ordre[this.total - this.restantes]]; this.cap = Math.atan2(this.cible.x, -this.cible.z); this.club = clubPour(this.cible.d - 3); }
    this.placer(); this.evt('balle', { cible: this.cible });
  }
  placer() { this.b.poser(0, this.club.tee, 0); this.b.noyee = this.b.bois = false; }
  changer(s) { if (this.etat !== 'pret' || this.mode === 'drive') return false; const i = borne(CLUBS.indexOf(this.club) + s, 0, CLUBS.length - 1); if (CLUBS[i] === this.club) return false; this.club = CLUBS[i]; this.placer(); return true; }
  /** Puissance qui amène la balle au drapeau avec ce club, roule comprise. */
  ideale() { let a = .2, z = 1.12; const d = this.cible.d; for (let i = 0; i < 12; i++) { const m = (a + z) / 2; prevoir(this.club, { puissance: m }).total < d ? a = m : z = m; } return (a + z) / 2; }
  /** Le coup part. c : { puissance, face, chemin, contact, rase }. */
  taper(c, infos = {}) {
    if (this.etat !== 'pret') return null; const k = { ...c }; if (this.cible) { const q = this.ideale(); if (Math.abs(k.puissance - q) < .35) k.puissance = mel(k.puissance, q, this.N.aide); }
    const d = frappe(this.club, k); d.cap += this.cap * 180 / Math.PI; this.b.lancer(d); this.coup = { club: this.club, depart: d, infos, k }; this.restantes--; this.etat = 'vol'; this.t = 0; this.reste = 0; this.chute = this.prevue(d); this.evt('impact', { d, k }); return d;
  }
  /** La même balle, simulée d'avance : la caméra sait où l'attendre. */
  prevue(d) { const b = new Balle(); b.poser(0, this.club.tee, 0); b.lancer(d); let n = 0; while (b.etat !== 'pose' && n++ < 9000) b.avancer(PAS, Terrain); return { x: b.vol?.x || 0, z: b.vol?.z || -1, t: b.vol?.t || .1, fx: b.p[0], fz: b.p[2], d: Math.hypot(b.p[0], b.p[2]) }; }
  /** practice : pour les chocs avec les objets. */
  avancer(dt, practice) {
    this.t += dt; if (this.etat !== 'vol') return; this.reste += dt; while (this.reste >= PAS && this.etat === 'vol') { this.reste -= PAS; const a = [...this.b.p]; this.b.avancer(PAS, Terrain, (e, q) => { if (e === 'arret') this.arreter(); else this.evt(e, q); }); if (this.b.etat === 'pose') break; const o = practice.heurter(this.b, a); if (o) { if (!this.touches.includes(o.quoi)) this.touches.push(o.quoi); this.evt('objet', o); } }
  }
  arreter() {
    const b = this.b, C = this.coup, p = b.p, ca = this.cap, vol = b.vol?.d ?? Math.hypot(p[0], p[2]), total = Math.hypot(p[0], p[2]), ecart = p[0] * Math.cos(ca) + p[2] * Math.sin(ca), r = Object.assign(C, { vol, total, ecart, haut: b.haut, x: p[0], z: p[2], noyee: b.noyee, touches: this.touches, pts: 0 });
    if (this.mode === 'drapeaux') { const g = this.cible, d = Math.hypot(p[0] - g.x, p[2] - g.z), R = (8 + .09 * g.d) * this.N.large; r.reste = d; r.cible = g; r.pts = b.noyee ? 0 : Math.round(100 * Math.pow(Math.max(0, 1 - Math.max(0, d - .6) / R), .85)); if (this.touches.includes('drapeau')) r.pts += 50; if (this.touches.includes('ramasseur')) r.pts += 50; this.score += r.pts; }
    else if (this.mode === 'drive') { r.dedans = Math.abs(p[0]) <= COULOIR && !b.noyee; r.pts = r.dedans ? total : 0; r.mieux = r.pts > this.score; this.score = Math.max(this.score, r.pts); }
    this.coups.push(r); this.etat = 'bilan'; this.t = 0; this.evt('fin-balle', r);
  }
}

/** Joue tout seul : la démonstration de l'accueil et les voisins de tapis. */
export class Automate {
  constructor(golfeur, balle, { x = 0, clubs = [CLUBS[5]], rythme = 1, evt = () => { }, graine = 1 } = {}) { Object.assign(this, { G: golfeur, m: balle, x, clubs, rythme, evt }); this.r = hasard(graine); this.b = new Balle(); this.nouveau(this.r() * 3); }
  nouveau(attente = 0) { this.club = this.clubs[Math.floor(this.r() * this.clubs.length)]; this.G.position(this.x, 0); this.G.prendre(this.club, this.club.tee); this.t = -mel(1.4, 3.6, this.r()) * this.rythme - attente; this.partie = false; this.reste = 0; this.G.vise = 0; this.de = this.G.der; this.tr = 0; this.b.poser(this.x, this.club.tee, 0); }
  maj(dt) {
    const G = this.G, a = this.t; this.t += dt; const t = this.t, M = .95, D = 1.23; this.tr += dt * 1.1; G.balance = t < -.3 ? Math.sin(t * 5) : 0; G.phase = t < 0 ? 0 : t < M ? 3 * doux(0, M, t) : t < D ? 3 + 3 * ((t - M) / (D - M)) ** 1.7 : 6 + 3 * (1 - Math.exp(-(t - D) * 7)); if (t > D) G.vise = Math.min(1, G.vise + dt * 2.2);
    if (a < D && t >= D) { this.partie = true; const d = frappe(this.club, { puissance: mel(.82, 1.02, this.r()), face: (this.r() - .5) * 5, chemin: (this.r() - .5) * 4, contact: mel(.8, 1, this.r()) }); this.b.lancer(d); this.evt(this); } G.poser(dt, this.de, this.tr);
    if (this.partie) { this.reste += dt; while (this.reste >= 1 / 120) { this.reste -= 1 / 120; this.b.avancer(1 / 120, Terrain); } } const p = this.b.p; this.m.position.set(...p); if (t > D + mel(3.6, 6, .5) * this.rythme + 1.5 && (this.b.etat === 'pose' || t > 14)) this.nouveau();
  }
}
