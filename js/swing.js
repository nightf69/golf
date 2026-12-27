// Du squelette filmé au coup de golf. Aucune image ici, seulement des points. Ce module sert aussi au téléphone : il ne dépend de rien d'autre.
// La caméra voit le joueur de face : ses mains tournent autour de ses épaules, dans l'image. C'est cet angle qui est lu.
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), D = 180 / Math.PI;

/** Points envoyés par le téléphone : nez, oreilles, bras, mains, bassin, jambes. */
export const UTILES = [0, 7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28];
const TORSE = 50; // cm entre épaules et hanches : sert à donner la tête en centimètres
/** Vitesse des mains d'un swing plein, en degrés par seconde, avant l'échauffement. */
export const REF0 = 820;

export class Swing {
  /** evt : 'adresse', 'montee', 'haut', 'coup' {…}, 'annule', 'bras' (les deux bras levés), 'club' {sens}. */
  constructor(evt = () => { }) { this.evt = evt; this.gaucher = false; this.ref = REF0; this.reset(); }
  reset() { this.etat = 'cherche'; this.cadre = 'personne'; this.vu = false; this.pieds = false; this.t = null; this.theta = 0; this.u = 0; this.h = []; this.calme = 0; this.max = 0; this.tBras = 0; this.brasDit = false; this.tMain = 0; this.mainDite = false; this.confP = 0; this.repos = 0; this.S = 0; this.dernierCoup = -9; this.jointes = false; this.ouvert = 0; }
  dire(e, d) { this.evt(e, d); }
  lire(wl, lm, asp, t) {
    if (this.t !== null && t <= this.t) return; const dt = borne(this.t === null ? .033 : t - this.t, .005, .25); this.t = t; if (!lm) { this.vu = false; this.cadre = 'personne'; this.perdu(t); return; }
    const v = i => lm[i]?.visibility ?? 1, P = i => ({ x: lm[i].x * asp, y: lm[i].y }), mil = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), eG = P(11), eD = P(12), hG = P(23), hD = P(24), ep = mil(eG, eD), ha = mil(hG, hD), nez = P(0), pG = P(15), pD = P(16), torse = Math.hypot(ep.x - ha.x, ep.y - ha.y), larg = Math.hypot(eG.x - eD.x, eG.y - eD.y), s = Math.max(torse, larg * 1.2);
    const okE = v(11) > .4 && v(12) > .4, okH = v(23) + v(24) > .6 && ha.y < 1.06; this.S = this.S ? this.S + (s - this.S) * (this.etat === 'cherche' || this.etat === 'adresse' ? Math.min(1, dt * 3) : 0) : s; const S = this.S;
    this.confP += ((v(27) + v(28)) / 2 * (Math.max(lm[27].y, lm[28].y) < .99 ? 1 : 0) - this.confP) * Math.min(1, dt * 4); this.pieds = this.confP > .55; this.vu = okE; this.cadre = !okE ? 'personne' : nez.y < .10 ? 'tete' : !okH ? 'hanches' : S > .40 ? 'pres' : S < .085 ? 'loin' : 'bon'; if (!okE) { this.perdu(t); return; }
    // les mains : le milieu des deux poignets, ou le seul bien vu
    const a = v(15), b = v(16), k = a + b < .1 ? .5 : a > b * 3 ? 1 : b > a * 3 ? 0 : .5, m = { x: pG.x * k + pD.x * (1 - k), y: pG.y * k + pD.y * (1 - k) }, ecart = Math.hypot(pG.x - pD.x, pG.y - pD.y) / S, sens = this.gaucher ? 1 : -1; this.jointes = ecart < .62;
    // angle : 0 mains en bas, + pendant la montée, − après l'impact. x de l'image grandit vers la gauche du joueur.
    let th = Math.atan2((m.x - ep.x) * sens, m.y - ep.y) * D; const pr = this.h.length ? this.h[this.h.length - 1].th : 0; if (this.etat !== 'cherche') while (th - pr < -200) th += 360; while (th > 270) th -= 360; if (this.etat === 'descente' && th > pr + 90) th -= 360;
    const q = { t, th, x: nez.x, y: nez.y, hx: ha.x, r: Math.hypot(m.x - ep.x, m.y - ep.y) / S, vu: Math.max(a, b) }; this.h.push(q); while (this.h.length > 90 || t - this.h[0].t > 2.6) this.h.shift(); this.theta = th; const H = this.h, n = H.length, av = H[Math.max(0, n - 3)], w = n > 1 ? (th - av.th) / Math.max(.01, t - av.t) : 0; this.w = w;
    this.lever(lm, v, ep, nez, S, dt, m); const bas = th > -30 && th < 26 && q.r > .62 && q.r < 1.8, immobile = Math.abs(this.pente(t, .36)) < 42; this.ouvert = ecart > 1.15 ? this.ouvert + dt : 0;
    switch (this.etat) {
      case 'cherche': this.u += (0 - this.u) * Math.min(1, dt * 5); if (bas && immobile && this.jointes && t - this.dernierCoup > 1.0) this.calme += dt; else this.calme = Math.max(0, this.calme - dt * 2); if (this.calme > .42) { this.etat = 'adresse'; this.a = { ...q }; this.max = 0; this.dire('adresse'); } break;
      case 'adresse': { const A = this.a; if (bas && immobile) { const e = Math.min(1, dt * 1.5); A.x += (nez.x - A.x) * e; A.y += (nez.y - A.y) * e; A.th += (th - A.th) * e; A.t = t; this.calme = 1; } this.u = Math.max(0, th - A.th); if (this.ouvert > .08) { this.calme = 0; this.etat = 'cherche'; this.dire('annule'); } else if (th - A.th > 24 && !this.ouvert) { this.etat = 'montee'; this.max = th; this.tMax = t; let i = n - 1; while (i > 0 && H[i].th - A.th > 7) i--; this.t0 = H[i].t; this.dire('montee'); } else if (!this.jointes && ecart > .9 || th < -45) { this.calme -= dt * 3; if (this.calme < 0) { this.calme = 0; this.etat = 'cherche'; this.dire('annule'); } } break; }
      case 'montee': { if (th > this.max) { this.max = th; this.tMax = t; } this.u = th; if (th < this.max - 13 && w < -110) { this.etat = 'descente'; let i = n - 1; while (i > 0 && H[i].th < this.max - 5) i--; this.tHaut = H[i].t; this.pic = 0; this.dire('haut'); this.descendre(t, th); }
        else if (th < 14 || t - this.t0 > 6 || this.ouvert > .3) { this.etat = 'cherche'; this.calme = .2; this.dire('annule'); } break; }
      case 'descente': this.u = th; this.descendre(t, th); break;
    }
  }
  /** Vitesse moyenne de l'angle sur les dernières `d` secondes. Le tremblement des points s'y annule. */
  pente(t, d) { const l = this.h.filter(q => q.t > t - d), n = l.length; if (n < 2) return 0; let a = 0, b = 0, x = 0, y = 0; for (const q of l) { a += q.t; b += q.th; } a /= n; b /= n; for (const q of l) { x += (q.t - a) * (q.th - b); y += (q.t - a) ** 2; } return x / Math.max(1e-4, y); }
  /** Du sommet à l'impact. L'instant du passage en bas est calculé entre deux images. */
  descendre(t, th) {
    const H = this.h, n = H.length, z = H[n - 1], y = H[n - 2]; for (let i = Math.max(1, n - 2); i < n; i++) { const a = H[Math.max(0, i - 2)], b = H[i], w = (a.th - b.th) / Math.max(.02, b.t - a.t); if (w > this.pic) this.pic = w; }
    const but = Math.min(4, this.a.th); if (th <= but) { const k = y && y.th > but ? (y.th - but) / Math.max(1, y.th - th) : 1, ti = y ? y.t + (t - y.t) * k : t; return this.impact(ti, z, y, k); }
    const remonte = this.pente(t, .2) > 60 && th > 30; if (remonte && th > this.max - 30) { this.etat = 'montee'; return; } // un tremblement en haut, pas une descente
    if (t - this.tHaut > 1.5 || remonte) { this.etat = 'cherche'; this.calme = 0; this.dire('annule'); }
  }
  impact(ti, z, y, k) {
    const A = this.a, S = this.S, duree = Math.max(.07, ti - this.tHaut), montee = Math.max(.1, this.tHaut - this.t0), ampli = this.max - A.th, moy = ampli / duree, mains = .62 * moy * 1.45 + .38 * this.pic; this.etat = 'cherche'; this.calme = 0; this.dernierCoup = this.t; if (ampli < 28 || mains < 90) { this.dire('annule'); return; }
    const nx = y ? y.x + (z.x - y.x) * k : z.x, ny = y ? y.y + (z.y - y.y) * k : z.y, cible = this.gaucher ? -1 : 1; // la cible est à gauche d'un droitier
    this.dire('coup', { mains, puissance: borne(mains / this.ref, .08, 1.25), ampli, montee, descente: duree, tempo: montee / duree, tete: (nx - A.x) * cible / S * TORSE, monte: (A.y - ny) / S * TORSE });
  }
  perdu(t) { if (this.etat === 'descente' && this.h.length && t - this.h[this.h.length - 1].t < .35) return; if (this.etat !== 'cherche') { this.etat = 'cherche'; this.calme = 0; this.dire('annule'); } this.tBras = 0; this.tMain = 0; }
  /** Bras levés : les deux pour continuer, un seul (l'autre pend) pour changer de club. */
  lever(lm, v, ep, nez, S, dt, m) {
    const haut = (e, c, p) => v(p) > .2 && lm[p].y < nez.y - S * .12 && lm[c].y < lm[e].y + S * .05, bas = (p) => lm[p].y > ep.y + S * .55, g = haut(11, 13, 15), d = haut(12, 14, 16), libre = this.etat === 'cherche' && this.t - this.dernierCoup > 1.3; const ecart = Math.abs(lm[15].x - lm[16].x) > .0;
    this.tBras = g && d && libre && ecart ? this.tBras + dt : Math.max(0, this.tBras - dt * 3); if (this.tBras > .5 && !this.brasDit) { this.brasDit = true; this.dire('bras'); } if (this.tBras < .02) this.brasDit = false;
    const un = libre && (g && bas(16) ? 1 : d && bas(15) ? -1 : 0); this.tMain = un && un === this.cote ? this.tMain + dt : 0; this.cote = un; if (this.tMain > .4) { this.tMain = -.45; this.dire('club', { sens: un }); }
  }
}
/** Ce que le corps dit de la balle. force : exigence, selon la difficulté. Les écarts mesurés deviennent face, chemin et contact. */
export function lireCoup(c, { exigence = 1, gaucher = false, hasard = Math.random } = {}) {
  const passe = (x, mort) => Math.sign(x) * Math.max(0, Math.abs(x) - mort), s = gaucher ? -1 : 1, bruit = () => (hasard() + hasard() + hasard()) / 1.5 - 1;
  const r = passe(Math.log2(borne(c.tempo, .6, 9) / 3), .42), g = passe(c.tete, 6), h = passe(c.monte, 5); // tempo précipité : face ouverte ; tête qui part vers la cible : balle poussée
  const face = borne(-r * 6 + g * .55, -13, 13) * exigence, chemin = borne(g * .35, -7, 7) * exigence, rase = borne(h / 14) * exigence, contact = borne(1 - (Math.abs(g) * .022 + Math.abs(h) * .035 + Math.abs(r) * .16 + Math.max(0, c.puissance - 1.08) * 1.2) * exigence, .12, 1);
  return { puissance: Math.min(1.12, .22 + .78 * c.puissance), face: s * (face + bruit() * 1.5 * exigence), chemin: s * (chemin + bruit() * .9 * exigence), contact: borne(contact - Math.abs(bruit()) * .05 * exigence, .1, 1), rase: rase * .9 };
}
/** Une phrase, une seule, sur ce qui a le plus joué. */
export function conseil(c) {
  const l = [[Math.max(0, Math.abs(c.tete) - 6) / 6, c.tete > 0 ? 'Ta tête a glissé vers la cible. Garde-la derrière la balle.' : 'Ta tête a reculé pendant le swing. Tourne sur place.'], [Math.max(0, c.monte - 5) / 5, 'Tu t’es redressé avant la frappe. Garde la même hauteur.'], [Math.max(0, -c.monte - 7) / 6, 'Tu t’es affaissé sur la balle.'], [Math.max(0, 2.2 - c.tempo) * 1.4, 'Montée trop rapide. Prends ton temps jusqu’en haut.'], [Math.max(0, c.tempo - 4.4) * .6, 'Longue montée, puis coup sec. Enchaîne sans t’arrêter en haut.'], [Math.max(0, c.puissance - 1.1) * 5, 'Trop fort. Un swing à 90 % va plus droit.'], [Math.max(0, 95 - c.ampli) / 60 * (c.puissance > .5 ? 1 : 0), 'Montée courte. Tourne les épaules plus loin.']]; l.sort((a, b) => b[0] - a[0]); return l[0][0] > .12 ? l[0][1] : 'Tempo et posture bien tenus.';
}
