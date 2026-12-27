// Chef d'orchestre : chargement, menus, entrées (caméra, téléphone, clavier), boucle de jeu, affichage.
import * as THREE from 'three';
import { V, borne, mel, doux, vers, attendre } from './outils.js';
import { Rendu, QUALITE, ORDRE } from './rendu.js';
import { Terrain, Sol, GREENS, MARE, COULOIR, large } from './terrain.js';
import { Arbres, semer } from './arbres.js';
import { Practice, PAS_TAPIS } from './practice.js';
import { Golfeur } from './golfeur.js';
import { CLUBS, portees, frappe } from './balle.js';
import { Partie, Automate, MODES } from './partie.js';
import { Vue } from './vue.js';
import { Son } from './son.js';
import { Swing, lireCoup, conseil, REF0 } from './swing.js';
import { Camera, dessiner } from './pose.js';
import { Hote } from './lien.js';
import { Echauffement } from './echauffement.js';
import { essai, deviner, Reglage } from './reglage.js';

const $ = id => document.getElementById(id), page = document.body, params = new URLSearchParams(location.search);
const coffre = (S, d) => ({ lire: k => { try { return S().getItem('seau-golf-' + k); } catch { return d; } }, ecrire: (k, v) => { try { S().setItem('seau-golf-' + k, v); } catch { } } }), memo = coffre(() => localStorage, null), session = coffre(() => sessionStorage, '9');
const son = new Son(), C = new Swing(geste); let R, sol, practice, joueur, pivot, vue, J = null, demo = null, voisins = [], mode = 'clavier', cam, hote, ech, points = null, enPause = false, verrou = null, dernierPoint = 0;
const ou = () => page.dataset.ecran, ecran = n => { if (ou() === n) return; page.dataset.ecran = n; const f = document.querySelector(`#${n} button.grand, #${n} button`); if (f && n !== 'calibrage' && n !== 'jeu') f.focus({ preventScroll: true }); else document.activeElement?.blur?.(); };
const fr = t => t.replace(/ ([:!?»;%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (m|km|cm|s|fois)\b/g, '$1\u00a0$2'), choix = n => document.querySelector(`input[name=${n}]:checked`).value, filme = () => mode !== 'clavier', gaucher = () => choix('main') === 'gaucher', virg = (x, n = 1) => x.toFixed(n).replace('.', ',');
const ecrire = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = fr(t); } };
const ecartTexte = (x, court) => Math.abs(x) < 1 ? court ? '0 m' : 'dans l’axe' : `${Math.round(Math.abs(x))} m ${x > 0 ? 'à droite' : 'à gauche'}`;

// ------------------------------------------------------------------ chargement
const avance = (k, t) => { $('ch-barre').style.transform = `scaleX(${k})`; if (t) $('ch-texte').textContent = t; }; let qualite = 'moyenne', carte = null, reglage = null, calcul = 0, t0 = 0;
async function charger() {
  if (!document.createElement('canvas').getContext('webgl2')) { $('ch-texte').textContent = 'Ce navigateur ne sait pas afficher de 3D (WebGL 2). Essaie avec une version récente de Chrome, Edge ou Firefox.'; return; }
  try {
    avance(.05, 'On tond le terrain'); await Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('700 20px Rethink'), document.fonts.load('500 20px Rethink')]).catch(() => { });
    carte = essai(); const force = params.get('qualite') || memo.lire('image'), auto = !QUALITE[force], su = memo.lire('auto'); qualite = auto ? QUALITE[su] ? su : deviner(carte) : force; R = new Rendu($('scene'), { ...QUALITE[qualite] }); R.taille(innerWidth, innerHeight); portees(); avance(.15); await attendre(10);
    const foret = semer(); sol = new Sol(R, foret); avance(.4, 'Les arbres poussent'); await attendre(10); new Arbres(R, foret); avance(.55, 'On remplit les seaux'); await attendre(10); practice = new Practice(R, sol); avance(.7, 'Le golfeur lace ses chaussures'); await attendre(10);
    joueur = new Golfeur(R, { tenue: 0, gaucher: gaucher() }); pivot = new THREE.Group(); R.scene.add(pivot); pivot.add(joueur.g); joueur.prendre(CLUBS[5]); vue = new Vue(R.camera);
    for (let i = 0; i < R.q.voisins; i++) { const x = PAS_TAPIS * (i ? -2 : 2), G = new Golfeur(R, { tenue: i + 1, gaucher: i === 1 }), b = practice.maBalle.clone(); R.scene.add(b); voisins.push(new Automate(G, b, { x, clubs: [CLUBS[0], CLUBS[3], CLUBS[5], CLUBS[8]], rythme: 1.7, graine: 5 + i * 7, evt: a => { if (ou() === 'jeu' && son.ok()) { const f = son.g.gain; son.frapper(a.club.sorte, .12, .9); } } })); }
    accueillir(); avance(.85, 'Réglage de l’image pour ta carte graphique'); await attendre(20); reglage = new Reglage(R, qualite, image); tour(.016); try { await R.renderer.compileAsync(R.scene, R.camera); } catch { } image(.016);
    if (!carte.logiciel) { const ok = reglage.eprouver(), i = ORDRE.indexOf(qualite), autre = !ok ? ORDRE[i - 1] : reglage.mesure.plein < 3.2 && !su ? ORDRE[i + 1] : null, essais = +(session.lire('essais') || 0); if (auto) { if (autre && essais < 3) { memo.ecrire('auto', autre); session.ecrire('essais', essais + 1); location.reload(); return; } memo.ecrire('auto', qualite); } session.ecrire('essais', 0); } else reglage.taille(params.get('net') ? 1 : .6);
    $('carte').hidden = !carte.logiciel; avance(1); await attendre(60); reglerImage(); ecran('titre'); requestAnimationFrame(t => { t0 = t; boucle(t); });
  } catch (e) { console.error(e); $('ch-texte').textContent = 'Le chargement a échoué (' + (e.message || e) + '). Recharge la page.'; }
}
/** Derrière l'accueil, le golfeur tape des balles tout seul. */
function accueillir() { J = null; pivot.rotation.y = 0; joueur.gaucher = gaucher(); practice.ranger(gaucher()); demo = new Automate(joueur, practice.maBalle, { clubs: [CLUBS[0], CLUBS[5], CLUBS[7]], rythme: .9, evt: a => { practice.effacer(); practice.tee(0); if (ou() === 'titre') son.frapper(a.club.sorte, .5, .95); } }); vue.aller('titre', true); practice.viser(null); practice.piquets.visible = false; practice.nettoyer(); practice.remplir(1); practice.effacer(); }

// ------------------------------------------------------------------ boucle
let ralenti = 1; const _d = V();
function tour(dt) {
  if (enPause) return; const e = ou(); practice.maj(dt); for (const v of voisins) v.maj(dt); if (demo) { demo.maj(dt); practice.tee(demo.partie ? 0 : demo.club.tee); if (demo.partie && demo.b.etat === 'vol') practice.tracer(demo.b.p); vue.maj(dt, { g: joueur.gaucher ? 1 : -1 }); return; }
  if (J) { if (e === 'jeu') commandes(dt); J.avancer(dt, practice); if (J.etat === 'vol') { practice.tracer(J.b.p); suivreVol(); } practice.maBalle.position.set(...J.b.p); practice.maBalle.visible = !J.b.noyee; const loin = J.b.etat === 'pose' && J.etat === 'pret' ? 1 : borne(V(...J.b.p).distanceTo(R.camera.position) * .045 * R.camera.fov / 40, 1, 7); practice.maBalle.scale.setScalar(loin); if (J.etat === 'vol') { practice.maBalle.rotation.x -= dt * 18; } if (J.etat === 'bilan') enchainer(); }
  animer(dt); vue.maj(dt, { g: joueur.gaucher ? 1 : -1, cap: J ? J.cap + viseeX : 0, b: J?.b, chute: J?.chute });
}
function image(dt) { const c = R.camera; c.getWorldDirection(_d); _d.y = 0; _d.normalize(); R.suivre(V(0, 0, 0).addScaledVector(_d, 1.4)); sol.maj(c, _d); practice.traceU.asp.value = c.aspect; R.maj(dt); R.dessiner(dt); }
function boucle(t) {
  requestAnimationFrame(boucle); const brut = (t - t0) / 1000; t0 = t; if (brut <= 0) return; const d0 = performance.now(), dt = Math.min(brut, .1); tour(dt); image(enPause ? 0 : dt); if (ou() === 'jeu') tableau(dt); vues(t); calcul += (performance.now() - d0 - calcul) * .05; if (!document.hidden && brut < .5 && !carte?.logiciel) adapter(brut * 1000, t); if (ou() === 'pause' && !(Math.floor(t / 500) % 2)) ecrire($('mesures'), mesures());
}
function adapter(ms, t) { reglage.suivre(ms, t); if (reglage.lent > 6 && qualite !== ORDRE[0]) { reglage.lent = 0; if (QUALITE[memo.lire('image')]) return; memo.ecrire('auto', ORDRE[ORDRE.indexOf(qualite) - 1]); alerte('Ton PC peine. L’image sera plus légère au prochain lancement.'); } }
const NOMS = { legere: 'légère', basse: 'simple', moyenne: 'belle', haute: 'maximale' };
function mesures() { const d = R.renderer.domElement; return `Image ${NOMS[qualite]}, ${d.width} × ${d.height}, ${Math.round(reglage.fps)} par seconde. ` + (mode === 'pc' && cam?.ips ? `Caméra lue ${Math.round(cam.ips)} fois par seconde (${cam.sorte}).` : ''); }
function reglerImage() { const v = memo.lire('image') || 'auto'; for (const x of document.querySelectorAll('input[name=image]')) { x.checked = x.value === v; x.onchange = () => { memo.ecrire('image', x.value); if (x.value === 'auto') memo.ecrire('auto', ''); session.ecrire('essais', 0); const u = new URL(location.href); u.searchParams.delete('qualite'); location.href = u.href; }; } }

// ------------------------------------------------------------------ le swing à l'écran
/** a : l'animation en cours. Avant l'impact elle suit le joueur, après elle finit seule. */
let a = { q: 'repos', t: 0, fin: 9 }, fondu = null, fk = 1, coupEnAttente = null, viseeX = 0, uVoulu = 0;
const phaseDe = th => th <= 0 ? 0 : th < 36 ? th / 36 : th < 88 ? 1 + (th - 36) / 52 : Math.min(3.05, 2 + (th - 88) / 60);
const quitter = () => { fondu = joueur.der; fk = 0; };
function animer(dt) {
  a.t += dt; const G = joueur; fk = Math.min(1, fk + dt * (a.q === 'descente' ? 11 : a.q === 'impact' ? 16 : 1.6)); G.balance = 0;
  if (a.q === 'repos') { G.phase = vers(G.phase, uVoulu, 18, dt); if (uVoulu < .03 && fk >= 1) G.balance = Math.sin(R.temps * 2.2) * .7; G.vise = vers(G.vise || 0, 0, 5, dt); }
  else if (a.q === 'descente') G.phase = vers(G.phase, Math.min(5.75, 6 - Math.min(3, uVoulu)), 30, dt); // le joueur redescend, l'écran aussi
  else if (a.q === 'impact') { const k = Math.min(1, a.t / a.d); G.phase = mel(a.de, 6, k ** (a.d > .2 ? 1.9 : 1)); if (k >= 1) { a = { q: 'fin', t: 0, fin: a.fin, f: a.f }; const c = coupEnAttente; coupEnAttente = null; c?.(); } }
  else { G.phase = 6 + (a.fin - 6) * (1 - Math.exp(-a.t * mel(4, 9, a.f || .7))); G.vise = Math.min(1, (G.vise || 0) + dt * 2.4); }
  if (J) pivot.rotation.y = vers(pivot.rotation.y, -(J.cap + viseeX), 6, dt); pivot.updateMatrixWorld(); G.poser(dt, fondu, fk);
}
/** Lance la frappe à l'écran ; la balle part quand la tête du club l'atteint. */
function frapper(c, infos, duree) { const de = Math.min(joueur.phase, 5.7), b = de < 3.1 ? de : 6 - de; if (de < 3.1) quitter(); const dep = de < 3.1 ? Math.max(3, 6 - Math.max(.9, de) * 1) : de; joueur.phase = dep; a = { q: 'impact', t: 0, d: duree, de: dep, fin: 6 + borne(Math.max(b, infos.haut || 0), .8, 3), f: borne(c.puissance) }; son.siffler(borne(c.puissance)); coupEnAttente = () => partirBalle(c, infos); }
function partirBalle(c, infos) {
  if (!J || J.etat !== 'pret') return; J.cap += viseeX; viseeX = 0; const d = J.taper(c, infos); if (!d) return; const f = borne(c.puissance); son.frapper(J.club.sorte, f, c.contact); practice.tee(0); practice.effacer(); practice.traceU.coul.value.set(J.coups.length % 2 ? '#ffffff' : '#ffd21f'); if (J.club.sorte === 'fer') practice.jaillir(0, .01, -.05, 'tapis', .5 + f, 7, .010); R.secousse = Math.max(R.secousse, f * .5); hote?.dire('bip'); vue.aller('vol'); $('h-bande').classList.remove('va'); $('h-etat').textContent = ''; $('h-cible').classList.remove('va'); compte(true); practice.remplir(J.restantes / J.total);
}
let coupe = false; function suivreVol() { const q = J.chute; if (vue.mode === 'vol' && q.d > 45 && J.t > Math.max(1.5, q.t - 1.35) && !J.b.noyee) vue.aller('chute', true); }

// ------------------------------------------------------------------ événements de la partie
let fini = 0;
function evenement(e, q) {
  switch (e) {
    case 'balle': { fini = 0; if (!J) break; }
    case 'poser': preparer(q); break;
    case 'sol': son.sol(q.zone, q.choc, Math.hypot(q.x, q.z)); if (q.choc > 4) practice.jaillir(q.x, q.y, q.z, q.zone, borne(q.choc / 9, .5, 2.4), q.zone === 'sable' ? 26 : 9, vue.mode === 'chute' ? .035 : .02); break;
    case 'eau': son.sol('eau', 20, 120); practice.jaillir(q.p[0], Terrain.hauteur(q.p[0], q.p[2]) + .7, q.p[2], 'eau', 3.2, 34, .10); lancerMot('Plouf'); break;
    case 'objet': if (q.quoi === 'ramasseur') { son.tole(); lancerMot('En plein sur le ramasseur', J.mode === 'drapeaux' ? '+50 points' : ''); son.public(1); compteur('ramasseur'); } else if (q.quoi === 'drapeau') { son.drapeau(); lancerMot('Dans le drapeau', J.mode === 'drapeaux' ? '+50 points' : ''); son.public(1); } else if (q.quoi === 'panneau') { son.planche(); lancerMot(`Panneau des ${q.d} m`); } else if (q.quoi === 'arbre') son.feuilles(); else if (q.quoi === 'filet') { son.filet(); lancerMot('Dans le filet du fond'); } break;
    case 'fin-balle': bilan(q); break;
    case 'fin': finir(); break;
  }
}
const compteur = k => memo.ecrire(k, +(memo.lire(k) || 0) + 1);
/** Nouvelle balle sur le tapis. */
function preparer(q) {
  joueur.gaucher = gaucher(); practice.ranger(gaucher()); quitter(); joueur.phase = 0; uVoulu = 0; a = { q: 'repos', t: 0 }; joueur.prendre(J.club, J.club.tee); fondu = fondu || joueur.der; practice.tee(J.club.tee); practice.maBalle.rotation.set(.5, .3, 0); vue.aller('jeu', vue.mode !== 'jeu'); viseeX = 0; charge.q = 'attente'; son.balle(); compte(false); practice.viser(J.cible, J.cible ? (8 + .09 * J.cible.d) * J.N.large : 0); $('h-cible').classList.toggle('va', !!J.cible); if (J.cible) { ecrire($('q-d'), String(J.cible.d)); ecrire($('q-t'), 'mètres, green éclairé'); } radar(); C.calme = 0;
}
function bilan(r) {
  const p = [r.x, Terrain.hauteur(r.x, r.z) + .017, r.z]; if (!r.noyee) practice.laisser(p); const l = [['Vol', `${Math.round(r.vol)} m`], ['Total', `${Math.round(r.total)} m`]]; if (r.cible) l.push(['Du drapeau', r.noyee ? 'dans l’eau' : `${virg(r.reste)} m`]); else l.push(['Écart', ecartTexte(r.ecart, true)]); l.push(['Balle', `${Math.round(r.depart.v * 3.6)} km/h`], ['Hauteur', `${Math.round(r.haut)} m`]); const s = r.infos.swing; if (s) l.push(['Tempo', `${virg(s.tempo)} pour 1`], ['Tête', `${Math.round(Math.abs(s.tete))} cm`]);
  $('h-bande').firstElementChild.replaceChildren(...l.map(([t, d]) => { const x = document.createElement('div'), y = document.createElement('dt'), z = document.createElement('dd'); y.textContent = t; z.textContent = fr(d); x.append(y, z); return x; })); ecrire($('h-conseil'), r.infos.conseil || ''); $('h-bande').classList.add('va');
  if (J.mode === 'drapeaux') { const k = r.pts / 100; lancerMot(r.noyee ? 'À l’eau' : r.reste < 1.2 ? 'Donnée' : r.reste < 4 ? 'Collée au drapeau' : r.pts > 55 ? 'Bien placée' : r.pts > 0 ? 'Sur la zone' : 'Trop loin du drapeau', `${r.pts} points`); son.points(k); if (r.reste < 3 && !r.noyee) son.public(r.reste < 1.2 ? 1 : .7); }
  else if (J.mode === 'drive') { lancerMot(`${Math.round(r.total)} m`, r.dedans ? r.mieux ? 'ta plus longue du concours' : 'dans le couloir' : 'hors du couloir, elle ne compte pas'); son.points(r.dedans ? r.mieux ? 1 : .6 : 0); if (r.mieux && r.total > 215) son.public(1); }
  else { const cle = 'record-' + r.club.id, m = +(memo.lire(cle) || 0), rec = r.total > m && !r.noyee; if (rec) memo.ecrire(cle, r.total.toFixed(1)); lancerMot(`${Math.round(r.total)} m`, rec && m ? `record au ${r.club.nom.toLowerCase()}, avant ${Math.round(m)} m` : ecartTexte(r.ecart)); son.points(rec && m ? 1 : .3); }
  radar();
}
function enchainer(force) { if (J?.etat === 'bilan' && (force || J.t > (J.restantes ? 2.7 : 3.2))) J.suivante(); }
const mot = $('mot'); function lancerMot(t, s = '', d = 2.4) { mot.textContent = fr(t).replace(/\u00a0/g, ' '); if (s) { const x = document.createElement('small'); x.textContent = fr(s); mot.append(x); } mot.style.setProperty('--d', d + 's'); mot.classList.remove('va'); void mot.offsetWidth; mot.classList.add('va'); }
let alT = 0; function alerte(m, d = 5000) { $('h-alerte').textContent = fr(m); $('h-alerte')._t = null; clearTimeout(alT); alT = setTimeout(() => { $('h-alerte').textContent = ''; }, d); }

// ------------------------------------------------------------------ affichage
const compte = oui => $('h-compte').classList.toggle('va', oui);
function tableau(dt) {
  if (!J) return; ecrire($('h-n'), String(J.restantes)); ecrire($('h-mode'), MODES[J.mode].nom); ecrire($('h-score'), J.mode === 'drapeaux' ? `${J.score} points` : J.mode === 'drive' ? J.score ? `La plus longue : ${Math.round(J.score)} m` : 'Garde la balle entre les piquets' : J.coups.length ? `${J.coups.length} balle${J.coups.length > 1 ? 's' : ''} jouée${J.coups.length > 1 ? 's' : ''}` : 'Tape où tu veux');
  ecrire($('k-nom'), J.club.nom); ecrire($('k-d'), `${J.club.portee} m de vol, swing plein`); if (J.etat === 'vol') { ecrire($('c-n'), String(Math.round(Math.hypot(J.b.p[0], J.b.p[2])))); radar(); } else if (J.etat === 'bilan' && J.t > .1) compte(false); if (!filme()) jauge();
  if (filme()) { const m = performance.now() - dernierPoint > 1500 ? mode === 'telephone' ? 'Le téléphone n’envoie plus rien' : 'La caméra ne répond plus' : !C.vu ? 'Je ne te vois plus' : C.cadre === 'pres' ? 'Tu es trop près de la caméra' : C.cadre === 'tete' ? 'Recule : il faut de la place au-dessus de ta tête' : ''; if (m || $('h-alerte')._t) ecrire($('h-alerte'), m); }
  if (J.etat === 'pret') ecrire($('h-etat'), filme() ? C.etat === 'adresse' ? 'Balle prête, à toi' : C.etat === 'cherche' && a.q === 'repos' ? 'Joins les mains en bas et ne bouge plus' : '' : charge.q === 'attente' ? J.coups.length < 2 ? 'Maintiens Espace pour monter, relâche pour frapper' : '' : charge.q === 'descente' && J.coups.length < 3 ? 'Espace sur le trait blanc' : ''); else ecrire($('h-etat'), '');
}
/** Le terrain vu de dessus, avec les balles de la séance. */
const rx = $('h-radar').getContext('2d');
function radar() {
  const w = 300, h = 620, k = 2.02, X = x => w / 2 + x * k, Y = z => h - 22 + z * k; rx.clearRect(0, 0, w, h); rx.fillStyle = '#0f4a2be6'; rx.fillRect(0, 0, w, h); rx.fillStyle = '#2c7a45'; rx.beginPath(); rx.moveTo(X(-large(0)), Y(0)); rx.lineTo(X(-large(285)), Y(-285)); rx.lineTo(X(large(285)), Y(-285)); rx.lineTo(X(large(0)), Y(0)); rx.fill(); rx.fillStyle = '#7fb6cf'; rx.beginPath(); rx.ellipse(X(MARE.x), Y(MARE.z), MARE.a * k, MARE.b * k, 0, 0, 7); rx.fill(); if (!J) return;
  rx.textAlign = 'center'; rx.font = '700 23px Rethink'; for (const g of GREENS) { const c = J.cible === g; rx.fillStyle = c ? '#ffd21f' : '#6fc07a'; rx.beginPath(); rx.arc(X(g.x), Y(g.z), g.r * k * (c ? 1.25 : 1), 0, 7); rx.fill(); rx.fillStyle = c ? '#0a3620' : '#fff'; rx.fillText(g.d, X(g.x), Y(g.z) + 8); }
  if (J.mode === 'drive') { rx.strokeStyle = '#fff'; rx.lineWidth = 2; rx.setLineDash([9, 7]); for (const s of [-1, 1]) { rx.beginPath(); rx.moveTo(X(s * COULOIR), Y(-50)); rx.lineTo(X(s * COULOIR), Y(-285)); rx.stroke(); } rx.setLineDash([]); }
  const c = J.cap + viseeX; if (J.etat === 'pret') { rx.strokeStyle = '#ffffff88'; rx.lineWidth = 2; rx.beginPath(); rx.moveTo(X(0), Y(0)); rx.lineTo(X(Math.sin(c) * J.club.portee), Y(-Math.cos(c) * J.club.portee)); rx.stroke(); } J.coups.forEach((q, i) => { rx.fillStyle = i === J.coups.length - 1 ? '#fff' : '#ffffff99'; rx.beginPath(); rx.arc(X(q.x), Y(q.z), i === J.coups.length - 1 ? 6 : 4, 0, 7); rx.fill(); }); if (J.etat === 'vol') { rx.fillStyle = '#d8281e'; rx.beginPath(); rx.arc(X(J.b.p[0]), Y(J.b.p[2]), 7, 0, 7); rx.fill(); }
}
/** Jauge du clavier : un arc, la montée puis le retour vers le trait. */
const jx = $('h-jauge').getContext('2d');
function jauge() {
  const w = 560, h = 150, y = 62, x0 = 46, x1 = w - 30, X = k => x0 + (x1 - x0) * (k + .12) / 1.32; jx.clearRect(0, 0, w, h); const vu = J.etat === 'pret' && (charge.q !== 'attente' || !$('h-bande').classList.contains('va')); $('h-jauge').classList.toggle('va', vu); if (charge.q !== 'attente') $('h-bande').classList.remove('va'); if (!vu) return; const Q = charge; jx.lineCap = 'round'; jx.lineWidth = 30; jx.strokeStyle = '#0a3620d9'; jx.beginPath(); jx.moveTo(X(-.09), y); jx.lineTo(X(1.17), y); jx.stroke(); jx.lineCap = 'butt'; jx.lineWidth = 18; jx.strokeStyle = '#d8281e'; jx.beginPath(); jx.moveTo(X(1.03), y); jx.lineTo(X(1.17), y); jx.stroke(); jx.strokeStyle = '#ffffff40'; jx.beginPath(); jx.moveTo(X(-.05), y); jx.lineTo(X(.05), y); jx.stroke();
  jx.strokeStyle = '#ffd21f'; if (Q.k > .01) { jx.beginPath(); jx.moveTo(X(0), y); jx.lineTo(X(Q.q === 'montee' ? Q.k : Q.p), y); jx.stroke(); } jx.fillStyle = '#fff'; jx.fillRect(X(0) - 3, y - 22, 6, 44); jx.font = '700 19px Rethink'; jx.textAlign = 'center'; for (const [k, t] of [[0, 'frappe'], [.5, '50 %'], [1, '100 %']]) { jx.fillText(t, X(k), y + 44); if (k) jx.fillRect(X(k) - 1, y - 9, 2, 18); } if (J.cible) { const q = borne((ideal(J) - .22) / .78, 0, 1.1); jx.beginPath(); jx.moveTo(X(q), y - 17); jx.lineTo(X(q) - 11, y - 36); jx.lineTo(X(q) + 11, y - 36); jx.fill(); }
  if (Q.q === 'descente') { jx.fillStyle = '#fff'; jx.beginPath(); jx.arc(X(Q.m), y, 13, 0, 7); jx.fill(); } if (Q.touche !== null) { jx.fillStyle = '#d8281e'; jx.fillRect(X(Q.touche) - 3, y - 20, 6, 40); }
}
const ideal = J => { if (J._c !== J.club || J._q !== J.cible) { J._c = J.club; J._q = J.cible; J._i = J.ideale(); } return J._i; };

// ------------------------------------------------------------------ clavier et souris
const touches = {}, MONTEE = 1.15, RETOUR = .62, GRACE = .13, charge = { q: 'attente', k: 0, p: 0, m: 0, t: 0, touche: null };
function commandes(dt) {
  if (J.etat !== 'pret') return; if (filme()) return suivreCorps(); const Q = charge, v = (touches.ArrowRight ? 1 : 0) - (touches.ArrowLeft ? 1 : 0); if (v && Q.q === 'attente') { viseeX = borne(viseeX + v * dt * .16, -.3, .3); radar(); }
  if (Q.q === 'montee') { Q.t += dt; Q.k = Math.min(1.15, Q.t / MONTEE); uVoulu = 3 * Math.min(1, .25 + Q.k * .8); if (Q.t > MONTEE * 1.15 + .5) lacher(); }
  else if (Q.q === 'descente') { Q.t += dt; Q.m = Q.p * (1 - Q.t / RETOUR); if (Q.t >= RETOUR + GRACE) { Q.q = 'partie'; const e = Q.touche === null ? .13 : Q.touche, s = gaucher() ? -1 : 1, x = J.N.exigence, h = () => (Math.random() + Math.random() - 1), E = Math.sign(e) * Math.max(0, Math.abs(e) - .018), trop = Math.max(0, Q.p - 1.02), c = { puissance: .22 + .78 * Q.p, face: (-E * 62 * x + h() * (1 + trop * 40) * x) * -s * -1, chemin: h() * 1.3 * x, contact: borne(1 - Math.abs(E) * 2.4 * x - trop * 1.6, .15, 1), rase: borne(Math.abs(E) * 2 - .12, 0, .8) * x }; pret2 = [c, { conseil: Q.touche === null ? 'Rappuie sur Espace quand le rond passe sur le trait : la frappe sera droite.' : trop > .02 ? 'Au-delà de 100 %, la balle se disperse.' : Math.abs(E) < .012 ? 'Frappe pleine face.' : e > 0 ? 'Appui trop tôt.' : 'Appui trop tard.' }]; } }
}
let pret2 = null;
function appuyer() { const Q = charge; if (!J || filme()) return; if (J.etat === 'bilan') return enchainer(true); if (J.etat !== 'pret' || vue.t < .15) return; if (Q.q === 'attente') Object.assign(Q, { q: 'montee', t: 0, k: 0, p: 0, m: 0, touche: null }); else if (Q.q === 'descente' && Q.touche === null) Q.touche = Q.m; }
function lacher() { const Q = charge; if (Q.q !== 'montee') return; if (Q.k < .10) { Q.q = 'attente'; Q.k = 0; uVoulu = 0; return; } Q.p = Q.k; Q.t = 0; Q.m = Q.p; Q.q = 'descente'; const d = RETOUR + GRACE; pret2 = null; const b = joueur.phase; quitter(); joueur.phase = 3; a = { q: 'impact', t: 0, d, de: 6 - Math.max(1, Math.min(3, b)), fin: 6 + borne(b, .8, 3), f: borne(Q.p) }; setTimeout(() => son.siffler(borne(Q.p)), (d - .16) * 1000); coupEnAttente = () => { if (!pret2) { charge.t = 9; commandes(0); } partirBalle(...pret2); charge.q = 'attente'; charge.k = 0; }; }
function changer(s) { if (!J || J.etat !== 'pret' || a.q !== 'repos' || charge.q !== 'attente') return; if (J.changer(s)) { joueur.prendre(J.club, J.club.tee); practice.tee(J.club.tee); son.adresse(); radar(); } }

// ------------------------------------------------------------------ la caméra
/** Pendant l'adresse et la montée, le golfeur suit l'angle des mains du joueur. */
function suivreCorps() { const vu = performance.now() - dernierPoint < 500; if (a.q === 'repos') uVoulu = vu && (C.etat === 'montee' || C.etat === 'adresse') ? phaseDe(C.u) : 0; else if (a.q === 'descente') uVoulu = phaseDe(C.u); }
function lirePoints(d) { points = d; dernierPoint = performance.now(); C.gaucher = gaucher(); C.lire(d.wl, d.lm, d.asp, d.t); if (ou() === 'calibrage') { ech?.suivre(); suivreCorps(); } }
function geste(e, d) {
  const s = ou(), actif = !enPause && (s === 'calibrage' || (s === 'jeu' && J?.etat === 'pret'));
  if (e === 'adresse' && actif) { son.adresse(); hote?.dire('bip'); if (s === 'calibrage' && a.q === 'fin') { quitter(); joueur.phase = 0; a = { q: 'repos', t: 0 }; } }
  else if (e === 'haut' && actif && a.q === 'repos') { quitter(); a = { q: 'descente', t: 0 }; joueur.phase = Math.max(3, 6 - Math.max(1, joueur.phase)); }
  else if (e === 'annule' && a.q === 'descente') { quitter(); joueur.phase = 0; a = { q: 'repos', t: 0 }; uVoulu = 0; }
  else if (e === 'coup' && actif) { if (d.mains > C.ref) C.ref += (d.mains - C.ref) * (s === 'jeu' ? .35 : 1); const c = lireCoup(d, { exigence: J ? J.N.exigence : 1, gaucher: gaucher() }); if (s === 'calibrage') { frapper(c, { haut: phaseDe(d.ampli) }, .07); coupEnAttente = () => son.frapper('fer', borne(c.puissance), .9); ech?.coup(d); } else frapper(c, { swing: d, conseil: conseil(d), haut: phaseDe(d.ampli) }, .07); }
  else if (e === 'club' && s === 'jeu' && !enPause) changer(d.sens);
  else if (e === 'bras' && !enPause) { if (s === 'jeu') enchainer(true); else if (s === 'fin' && performance.now() - tFin > 1500) $('b-suite').click(); else if (s === 'calibrage' && !$('cal-passer').hidden) partir(); }
}

// ------------------------------------------------------------------ parcours
let tFin = 0; const EXPLIQUE = { seau: 'Trente balles, le club que tu veux, aucune consigne. Le jeu garde ton record à chaque club.', drapeaux: 'Dix balles. Un green s’allume, le club est choisi pour toi : plus tu finis près du drapeau, plus tu marques.', drive: 'Six drives. Seules comptent les balles arrêtées entre les piquets. La plus longue fait ton score.' };
async function veiller() { try { verrou = await navigator.wakeLock?.request('screen'); } catch { } }
function partir() {
  demo = null; enPause = false; ech = null; for (const k in touches) touches[k] = false; Object.assign(charge, { q: 'attente', k: 0, touche: null }); coupEnAttente = null; practice.nettoyer(); practice.effacer(); practice.remplir(1); $('h-bande').classList.remove('va'); mot.classList.remove('va'); $('h-alerte').textContent = ''; page.classList.toggle('filme', filme()); page.classList.toggle('clavier', !filme()); const m = choix('mode'); page.classList.toggle('fixe', m === 'drive'); practice.piquets.visible = m === 'drive'; hote?.dire('jeu'); veiller(); son.musique('practice'); ecran('jeu');
  J = null; const p = new Partie(m, choix('niveau'), evenement); J = p; vue.aller('jeu', true); evenement('poser'); lancerMot(MODES[m].nom, m === 'drapeaux' ? 'Dix balles, dix greens' : m === 'drive' ? 'Six balles entre les piquets' : 'Trente balles', 2.6);
}
function finir() {
  const j = J, l = j.coups; tFin = performance.now(); vue.aller('fin', true); compte(false); practice.viser(null); quitter(); joueur.phase = 9; a = { q: 'fin', t: 9, fin: 9 }; son.musique('accueil'); ecran('fin'); $('f-bras').textContent = filme() ? 'Lève les deux bras pour rejouer.' : ''; const st = $('f-stats'), cell = (t, tag) => { const x = document.createElement(tag); x.textContent = fr(t); return x; }; st.replaceChildren(); st.classList.remove('deux'); $('f-quand').textContent = `${MODES[j.mode].nom}, ${j.niveau}`;
  if (!l.length) { $('f-titre').textContent = 'Seau plein'; $('f-texte').textContent = 'Aucune balle jouée.'; return; }
  if (j.mode === 'seau') { const loin = l.reduce((a, b) => a.total > b.total ? a : b); $('f-titre').textContent = `${l.length} balle${l.length > 1 ? 's' : ''}`; $('f-texte').textContent = fr(`La plus longue : ${Math.round(loin.total)} m au ${loin.club.nom.toLowerCase()}.`); st.append(...['Club', 'Balles', 'Vol moyen', 'Écart moyen'].map(t => cell(t, 'i'))); for (const c of CLUBS) { const q = l.filter(x => x.club === c); if (!q.length) continue; const moy = f => q.reduce((a, x) => a + f(x), 0) / q.length; st.append(cell(c.nom, 'b'), cell(String(q.length), 'span'), cell(`${Math.round(moy(x => x.vol))} m`, 'span'), cell(`${Math.round(moy(x => Math.abs(x.ecart)))} m`, 'span')); } son.fanfare(false); }
  else { const cle = `${j.mode}-${j.niveau}`, m = +(memo.lire(cle) || 0), rec = j.score > m, u = j.mode === 'drive' ? ' m' : ' points', S = Math.round(j.score); if (rec) memo.ecrire(cle, j.score.toFixed(1)); $('f-titre').textContent = j.mode === 'drive' && !S ? 'Rien de valable' : S + u; $('f-texte').textContent = fr(j.mode === 'drive' && !S ? 'Aucune balle ne s’est arrêtée entre les piquets.' : rec ? m ? `Record battu. L’ancien était à ${Math.round(m)}${u}.` : 'Premier score enregistré.' : `Ton record tient toujours : ${Math.round(m)}${u}.`); st.append(...(j.mode === 'drive' ? ['Balle', 'Total', 'Écart', ''] : ['Drapeau', 'Club', 'Reste', 'Points']).map(t => cell(t, 'i'))); l.forEach((q, i) => st.append(...(j.mode === 'drive' ? [cell(String(i + 1), 'b'), cell(`${Math.round(q.total)} m`, 'span'), cell(ecartTexte(q.ecart), 'span'), cell(q.dedans ? '' : 'hors couloir', 'span')] : [cell(`${q.cible.d} m`, 'b'), cell(q.club.nom, 'span'), cell(q.noyee ? 'à l’eau' : `${virg(q.reste)} m`, 'span'), cell(String(q.pts), 'span')]))); son.fanfare(rec); if (rec && m) son.public(1); }
}
function pause(oui) { if (oui === enPause || (oui && ou() !== 'jeu')) return; enPause = oui; if (oui) { if (charge.q === 'montee') { charge.q = 'attente'; charge.k = 0; uVoulu = 0; } ecran('pause'); son.c?.suspend(); } else { son.c?.resume(); ecran('jeu'); t0 = performance.now(); } }
function accueil() { enPause = false; son.c?.resume(); son.musique('accueil'); ech = null; coupEnAttente = null; cam?.fermer(); hote?.fermer(); hote = null; points = null; mode = 'clavier'; page.classList.remove('filme', 'clavier'); verrou?.release?.().catch(() => { }); verrou = null; accueillir(); ecran('titre'); }
function calibrer() { demo = null; J = null; C.reset(); C.ref = REF0; C.gaucher = gaucher(); joueur.gaucher = gaucher(); practice.ranger(gaucher()); quitter(); joueur.phase = 0; a = { q: 'repos', t: 0 }; uVoulu = 0; joueur.prendre(CLUBS[5]); practice.tee(0); practice.effacer(); practice.maBalle.position.set(0, .0214, 0); practice.maBalle.scale.setScalar(1); practice.maBalle.visible = true; vue.aller('calibrage', true); ech = new Echauffement(C, { pret: () => { if (ou() === 'calibrage') partir(); }, valider: () => son.valider() }); page.classList.add('filme'); $('cal-camera').hidden = true; $('cal-etape').textContent = ''; $('cal-aide').textContent = ''; ecran('calibrage'); }
let encore = accueil; const erreur = (t, x, f) => { ech = null; $('e-titre').textContent = t; $('e-texte').textContent = fr(x); encore = f; ecran('erreur'); };
const CAUSES = { NotAllowedError: ['La caméra est bloquée', 'Le navigateur a refusé l’accès. Clique sur l’icône de caméra ou de cadenas dans la barre d’adresse, autorise la caméra, puis réessaie.'], NotFoundError: ['Aucune caméra trouvée', 'Branche une webcam, ou joue avec le téléphone comme caméra.'], NotReadableError: ['La caméra est déjà prise', 'Une autre application l’utilise (visioconférence, enregistrement). Ferme-la, puis réessaie.'] };
let cameras = [], iCam = -1;
async function jouerPC(id) {
  son.demarrer(); mode = 'pc'; calibrer(); $('cal-titre').textContent = 'Ouverture de la caméra'; $('cal-aide').textContent = 'Le navigateur te demande l’autorisation.';
  try { cam = cam || new Camera($('video'), lirePoints); cam.essais = params.get('lecture') ? [params.get('lecture').split('-')] : R.q.direct ? [['GPU', 'lite'], ['CPU', 'lite']] : null; await cam.ouvrir({ id: id || memo.lire('camera') || undefined }); if (mode !== 'pc') return cam.fermer(); cameras = await Camera.liste(); $('cal-camera').hidden = cameras.length < 2; const act = cam.flux.getVideoTracks()[0]?.getSettings?.().deviceId; iCam = cameras.findIndex(c => c.deviceId === act); $('cal-titre').textContent = 'Préparation de la lecture du corps'; $('cal-aide').textContent = 'Quelques secondes la première fois.'; await cam.demarrer('full'); if (mode === 'pc') ech?.afficher(); else cam.fermer(); }
  catch (e) { console.error(e); cam?.fermer(); if (mode !== 'pc') return; const c = CAUSES[e.name] || (e.message === 'camera-absente' ? ['Caméra indisponible ici', 'Ce navigateur ne donne pas accès à la caméra. Il faut une adresse en https et un navigateur récent.'] : ['La lecture du corps n’a pas démarré', String(e.message || e)]); erreur(...c, () => jouerPC(id)); }
}
function jouerTel() {
  son.demarrer(); if (!window.Peer) return erreur('Liaison impossible', 'La page n’a pas chargé de quoi se relier au téléphone. Recharge-la.', jouerTel); mode = 'telephone'; ecran('telephone'); $('tel-etat').textContent = 'Ouverture de la liaison'; $('tel-qr').replaceChildren(); hote?.fermer();
  hote = new Hote(async (e, d) => {
    if (e === 'ouvert') { $('tel-code').textContent = d; const u = new URL('telephone.html', location.href); u.search = ''; u.searchParams.set('c', d); if (params.get('relais')) u.searchParams.set('relais', params.get('relais')); window.adresseTel = u.href; const { default: qr } = await import('../vendor/qrcode.mjs'), q = qr(0, 'M'); q.addData(u.href); q.make(); $('tel-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('tel-etat').textContent = 'En attente du téléphone'; }
    else if (e === 'relie') { $('tel-etat').textContent = 'Téléphone relié'; son.valider(); if (ou() === 'telephone') { calibrer(); ech?.afficher(); } } else if (e === 'points') lirePoints(d);
    else if (e === 'perdu') { if (ou() === 'calibrage') ecran('telephone'); $('tel-etat').textContent = 'Téléphone déconnecté, il va réessayer'; } else if (e === 'erreur' && ou() === 'telephone') $('tel-etat').textContent = d + ' Vérifie la connexion, ou joue avec la caméra du PC.';
  }); hote.ouvrir();
}
const pip = $('pip'), pipX = pip.getContext('2d'), cal = $('cal-vue'), calX = cal.getContext('2d'); let vT = 0;
function vues(t) { if (t - vT < 32 || !filme()) return; vT = t; const s = ou(), v = mode === 'pc' ? $('video') : null, vieux = performance.now() - dernierPoint > 700; if (s === 'calibrage') { dessiner(calX, cal.width, cal.height, v, vieux ? null : points); $('cal-info').textContent = mode === 'pc' ? cam?.ips ? `${Math.round(cam.ips)} lectures par seconde${cam.ips < 20 ? '. C’est peu pour un swing : ferme les autres onglets, ou passe par le téléphone.' : ''}` : 'Démarrage de la lecture du corps' : 'Points reçus du téléphone'; } else if (s === 'jeu') dessiner(pipX, pip.width, pip.height, v, vieux ? null : points); }

// ------------------------------------------------------------------ branchements
addEventListener('keydown', e => {
  const s = ou(); if (e.code === 'KeyM' && s !== 'chargement') { basculerSon(); return; } if (e.code === 'Escape') { if (s === 'jeu') pause(true); else if (s === 'pause') pause(false); else if (s === 'regles') ecran('titre'); else if (s === 'telephone' || s === 'calibrage') accueil(); return; }
  if (s !== 'jeu') return; if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'ArrowUp') changer(-1); else if (e.code === 'ArrowDown') changer(1); else if (e.code === 'Space' || e.code === 'Enter') { if (filme()) enchainer(true); else appuyer(); } touches[e.code] = true;
});
addEventListener('keyup', e => { touches[e.code] = false; if (e.code === 'Space' || e.code === 'Enter') lacher(); }); addEventListener('blur', () => { for (const k in touches) touches[k] = false; lacher(); });
$('scene').addEventListener('pointerdown', () => { if (ou() === 'jeu') appuyer(); }); addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
let souris = 0; addEventListener('pointermove', () => { page.classList.add('souris'); clearTimeout(souris); souris = setTimeout(() => page.classList.remove('souris'), 2200); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); if (son.c && !enPause) document.hidden ? son.c.suspend() : son.c.resume(); });
son.musique('accueil'); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!enPause) son.demarrer(); }, { capture: true });
$('b-pc').onclick = () => jouerPC(); $('b-tel').onclick = jouerTel; $('b-clavier').onclick = () => { son.demarrer(); mode = 'clavier'; partir(); }; $('b-regles').onclick = () => ecran('regles'); $('b-suite').onclick = () => { son.valider(); partir(); }; $('cal-passer').onclick = () => partir(); $('b-reprendre').onclick = () => pause(false); $('b-pause').onclick = () => pause(true); $('b-recommencer').onclick = () => { son.c?.resume(); partir(); }; $('b-terminer').onclick = () => { enPause = false; son.c?.resume(); coupEnAttente = null; J.etat = 'fini'; finir(); }; $('e-encore').onclick = () => encore(); $('c-moins').onclick = () => changer(-1); $('c-plus').onclick = () => changer(1);
$('cal-camera').onclick = () => { iCam = (iCam + 1) % cameras.length; memo.ecrire('camera', cameras[iCam].deviceId); jouerPC(cameras[iCam].deviceId); }; for (const b of document.querySelectorAll('[data-accueil]')) b.onclick = accueil; for (const b of document.querySelectorAll('[data-retour]')) b.onclick = () => ecran('titre');
const texteSon = () => { $('b-son').textContent = son.muet ? 'Remettre le son' : 'Couper le son'; $('b-musique').textContent = son.sansMusique ? 'Remettre la musique' : 'Couper la musique'; $('b-muet').classList.toggle('non', son.muet); }, basculerSon = () => { son.couper(!son.muet); memo.ecrire('muet', son.muet ? 1 : 0); texteSon(); };
son.muet = memo.lire('muet') === '1'; son.sansMusique = memo.lire('sansMusique') === '1'; $('b-son').onclick = $('b-muet').onclick = basculerSon; $('b-musique').onclick = () => { son.couperMusique(!son.sansMusique); memo.ecrire('sansMusique', son.sansMusique ? 1 : 0); texteSon(); }; texteSon();
$('b-plein').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { }); addEventListener('resize', () => R?.taille(innerWidth, innerHeight));
for (const n of ['mode', 'niveau', 'main']) for (const x of document.querySelectorAll(`input[name=${n}]`)) { if (memo.lire(n) === x.value) x.checked = true; x.addEventListener('change', () => { memo.ecrire(n, x.value); $('t-mode').textContent = EXPLIQUE[choix('mode')]; if (n === 'main' && demo) accueillir(); }); } $('t-mode').textContent = EXPLIQUE[choix('mode')];
window.jeu = { get J() { return J; }, get R() { return R; }, C, get vue() { return vue; }, get joueur() { return joueur; }, get practice() { return practice; }, get a() { return a; }, charge, tour, image, lirePoints, get cam() { return cam; } };
charger();
