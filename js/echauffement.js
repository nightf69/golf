// Avant la première balle : cadrage, adresse, montée, puis deux vrais swings qui étalonnent la force du joueur.
const $ = id => document.getElementById(id);
const CADRE = { personne: ['Place-toi devant la caméra', 'Je dois te voir de la tête aux pieds, ou au moins jusqu’aux hanches.'], tete: ['Recule un peu', 'Il faut de la place au-dessus de ta tête : tes mains vont y monter.'], pres: ['Recule d’un pas', 'Tu es trop près.'], loin: ['Avance', 'Tu es trop loin pour que je lise bien ton swing.'], hanches: ['Recule encore', 'Tes hanches doivent entrer dans l’image.'], bon: ['Parfait, ne bouge plus', ''] };
export const PAS = [
  { court: 'Cadrage' },
  { court: 'Adresse', titre: 'Mets-toi à l’adresse', aide: 'Face à la caméra, les mains jointes devant toi, comme sur un club. Reste immobile un instant.', secours: 'Rapproche les deux mains, bras tendus vers le sol, et ne bouge plus.' },
  { court: 'Montée', titre: g => `Monte les mains vers ta ${g ? 'gauche' : 'droite'}`, aide: 'Tourne les épaules, les mains passent au-dessus de l’épaule arrière. Tiens en haut.', secours: 'Garde les mains jointes et monte-les plus haut que l’épaule.' },
  { court: 'Swing', titre: 'Fais un swing complet', aide: 'Adresse, montée, frappe, et finis le geste. Les mains vides suffisent.', secours: 'Commence immobile, mains en bas, puis enchaîne la montée et la frappe.' },
  { court: 'Encore', titre: 'Encore un, à fond', aide: 'Ce swing donne ta force : il vaudra 100 %.', secours: 'Commence immobile, mains en bas, puis enchaîne la montée et la frappe.' }];
export class Echauffement {
  constructor(C, io) { Object.assign(this, { C, io, n: 0, k: 0, depuis: 0, fini: false, pret: false, mains: [], t: performance.now() }); $('cal-pas').replaceChildren(...PAS.map(p => { const d = document.createElement('span'); d.textContent = p.court; return d; })); $('cal-passer').hidden = true; this.barre(0); }
  dire(e, t, a = '') { const d = e + t + a; if (d === this._d) return; this._d = d; $('cal-etape').textContent = e; $('cal-titre').textContent = t; $('cal-aide').textContent = a; }
  marquer() { [...$('cal-pas').children].forEach((d, i) => { d.className = i < this.n ? 'fait' : i === this.n ? 'ici' : ''; }); }
  afficher() { this._d = ''; this.pret = true; this.dire('Cadrage', ...CADRE.personne); this.marquer(); }
  barre(k) { $('cal-barre').style.transform = `scaleX(${Math.min(1, k)})`; }
  suite() { this.n++; this.k = 0; this.depuis = 0; this.io.valider(); this.barre(0); if (this.n > 1) $('cal-passer').hidden = false; this.marquer(); if (this.n < PAS.length) return this.expliquer(); this.fini = true; this.barre(1); this.dire('Prêt', 'À toi de jouer', ''); setTimeout(() => this.io.pret(), 1300); }
  expliquer() { const p = PAS[this.n]; this.dire(`Étape ${this.n} sur ${PAS.length - 1}`, typeof p.titre === 'function' ? p.titre(this.C.gaucher) : p.titre, this.depuis > 9 ? p.secours : p.aide); }
  suivre() {
    if (!this.pret || this.fini) return; const C = this.C, t = performance.now(), dt = Math.min(.1, (t - this.t) / 1000); this.t = t;
    if (this.n === 0) { this.dire('Cadrage', ...(CADRE[C.cadre] || CADRE.personne)); if (C.cadre === 'bon' && !C.pieds) $('cal-aide').textContent = 'Si tu peux, recule jusqu’à ce que tes pieds soient visibles : la lecture sera plus précise.'; this.k = C.cadre === 'bon' ? this.k + dt / 1.4 : Math.max(0, this.k - dt * 2); }
    else { this.depuis += dt; this.expliquer(); if (this.n === 1) this.k = C.etat === 'adresse' ? this.k + dt / .5 : C.calme / .42 * .5; else if (this.n === 2) this.k = C.theta > 100 && C.etat === 'montee' ? this.k + dt / .5 : Math.min(.55, Math.max(0, C.theta) / 180); else this.k = C.etat === 'montee' ? Math.min(.7, C.theta / 200) : C.etat === 'descente' ? .85 : 0; }
    this.barre(this.k); if (this.k >= 1 && this.n < 3) this.suite();
  }
  /** Un swing a été lu. */
  coup(c) { if (this.n === 2 && c.ampli > 95) return this.suite(); if (this.n < 3 || this.fini) return; if (c.ampli < 70) { this.depuis = 99; $('cal-aide').textContent = 'Monte plus haut : les mains au-dessus de l’épaule.'; return; } this.mains.push(c.mains); this.C.ref = Math.min(2200, Math.max(330, Math.max(...this.mains))); this.suite(); }
}
