// Musique et oiseaux : des enregistrements CC0 (sons/SOURCES.md). Le swing, l'impact, le sol et les chocs sont calculés ici.
// Si un fichier manque, le jeu continue sans lui.
const DOSSIER = new URL('../sons/', import.meta.url), VARIANTES = { bois: 2, corps: 2, clameur: 2, ovation: 0 }, BOUCLES = { accueil: 128, practice: 318, oiseaux: 44 };
const G = { maitre: .95, musique: .26 }, rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Son {
  constructor() { this.muet = false; this.sansMusique = false; this.t = {}; this.piste = null; this.voulue = null; this.dernier = {}; }
  /** À appeler depuis un geste : le navigateur l'exige. */
  demarrer() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } // iPhone, iPad : le son sort même avec le bouton silence
    const c = this.c = new C(), gain = v => { const g = c.createGain(); g.gain.value = v; return g; }; this.g = gain(this.muet ? 0 : G.maitre); const k = c.createDynamicsCompressor(); k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 10; k.attack.value = .002; k.release.value = .16; this.g.connect(k).connect(c.destination);
    const n = c.sampleRate * 3, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const L = c.sampleRate * 1.4, ir = c.createBuffer(2, L, c.sampleRate); for (let h = 0; h < 2; h++) { const x = ir.getChannelData(h); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 4) * (i < 2400 ? i / 2400 : 1); } this.rev = c.createConvolver(); this.rev.buffer = ir; this.revG = gain(.14); this.rev.connect(this.revG).connect(this.g);
    this.mus = gain(this.sansMusique ? 0 : G.musique); this.mus.connect(this.g); this.amb = gain(0); this.amb.connect(this.g); this.charger();
  }
  async lire(nom) { const r = await fetch(new URL(nom + '.mp3', DOSSIER)); if (!r.ok) throw new Error(nom + ' ' + r.status); return this.c.decodeAudioData(await r.arrayBuffer()); }
  async charger() {
    if (this.voulue) this.musique(this.voulue, true);
    await Promise.all(Object.entries(VARIANTES).flatMap(([n, v]) => (v ? Array.from({ length: v }, (_, i) => n + (i + 1)) : [n]).map(async nom => { try { const b = await this.lire(nom), x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .012) i++; (this.t[n] ||= []).push({ b, d: Math.max(0, i / b.sampleRate - .002) }); } catch (e) { console.warn('Son absent :', e.message); } })));
    try { const b = await this.lire('oiseaux'), s = this.boucler(b, 'oiseaux', this.amb); s.start(0, rnd(.2, 10)); this.amb.gain.setTargetAtTime(.75, this.c.currentTime, 1.5); } catch (e) { console.warn('Ambiance absente :', e.message); }
  }
  boucler(b, nom, vers) { const s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .125; s.loopEnd = .125 + BOUCLES[nom]; s.connect(vers); return s; }
  jouer(nom, vol = 1, vit = 1, rev = 0, quand = 0) { if (!this.ok()) return; const l = this.t[nom]; if (!l?.length) return; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.dernier[nom]) i = (i + 1) % l.length; this.dernier[nom] = i; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = l[i].b; s.playbackRate.value = vit; g.gain.value = vol; s.connect(g).connect(this.g); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(this.rev); } s.start(quand || c.currentTime, l[i].d); }
  /** Passe à une musique en fondu : 'accueil' ou 'practice'. */
  async musique(nom, force) {
    if (this.voulue === nom && !force) return; this.voulue = nom; if (!this.c) return; if (this.piste?.n === nom && !force) { this.enCours = null; return; } if (this.enCours === nom) return; this.enCours = nom;
    try { const b = (this.mem ||= {})[nom] ||= await this.lire(nom); if (this.enCours !== nom) return; const c = this.c, t = c.currentTime, g = c.createGain(), s = this.boucler(b, nom, g), a = this.piste; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.6); g.connect(this.mus); s.start(t, .13); this.piste = { n: nom, s, g }; if (a) { a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, .7); a.s.stop(t + 4); } } catch (e) { console.warn('Musique absente :', e.message); } if (this.enCours === nom) this.enCours = null;
  }
  couper(oui) { this.muet = oui; if (this.g) this.g.gain.setTargetAtTime(oui ? 0 : G.maitre, this.c.currentTime, .02); }
  couperMusique(oui) { this.sansMusique = oui; if (this.mus) this.mus.gain.setTargetAtTime(oui ? 0 : G.musique, this.c.currentTime, .05); }
  ok() { return this.c && !this.muet && this.c.state === 'running'; } get T() { return this.c.currentTime; }
  sortie(g, rev) { g.connect(this.g); if (rev) { const r = this.c.createGain(); r.gain.value = rev; g.connect(r).connect(this.rev); } }
  souffler(t, d, f0, f1, vol, type = 'bandpass', q = 1, rev = 0, att = .003) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.bruit; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 1.5, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g); this.sortie(g, rev); s.start(t, Math.random() * 2); s.stop(t + d + .05); }
  ton(t, d, f0, f1, vol, type = 'sine', rev = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d * .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .0015); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); this.sortie(g, rev); o.start(t); o.stop(t + d + .05); }
  /** Le club fend l'air. */
  siffler(f) { if (this.ok()) this.souffler(this.T, .22, 380 + 500 * f, 1500 + 1500 * f, .05 + .22 * f, 'bandpass', 1.4, .1, .13); }
  /** L'impact. sorte : bois, hybride, fer ; f : force ; plein : qualité du contact ; tapis : le fer touche le tapis. */
  frapper(sorte, f, plein) {
    if (!this.ok()) return; const t = this.T, v = .25 + .75 * f, m = .5 + .5 * plein, D = sorte === 'bois' || sorte === 'hybride' ? sorte === 'bois' ? 1 : .8 : 0;
    if (D) { const h = rnd(.98, 1.02) * (D < 1 ? .86 : 1); for (const [q, a, d] of [[1180, .24, .11], [2460, .20, .085], [3720, .15, .07], [5350, .09, .05], [690, .16, .07]]) this.ton(t, d * (.7 + .5 * plein), q * h, q * h * .985, a * v * m, 'sine', .35); this.souffler(t, .035, 5200, 2400, .55 * v, 'bandpass', .7, .4, .001); this.ton(t, .07, 210, 120, .30 * v); }
    else { const h = rnd(.98, 1.02); for (const [q, a, d] of [[1720, .13, .05], [3150, .12, .045], [4680, .07, .035]]) this.ton(t, d * (.6 + .7 * plein), q * h, q * h * .98, a * v * m, 'sine', .25); this.souffler(t, .028, 4200, 1800, .50 * v, 'bandpass', .8, .3, .001); this.ton(t + .003, .10, 150, 62, .5 * v); this.souffler(t + .004, .09, 900, 260, .34 * v, 'lowpass', .7, .1); }
    if (plein < .5) { this.ton(t, .12, 420, 330, .16 * v, 'triangle', .2); this.souffler(t, .16, 700, 200, .30 * v, 'lowpass', .6); }
  }
  /** La balle touche le sol au loin : le son est assourdi par la distance. */
  sol(zone, choc, dist) { if (!this.ok()) return; const t = this.T, v = clamp(choc / 22) * (1 - .5 * clamp(dist / 220)); if (v < .03) return; if (zone === 'eau') { this.souffler(t, .5, 900, 260, .30, 'lowpass', .8, .4, .02); this.ton(t + .05, .16, 280, 720, .10, 'sine', .4); this.ton(t + .16, .12, 420, 980, .06, 'sine', .4); return; } if (zone === 'sable') { this.souffler(t, .22, 2600, 700, .26 * v, 'bandpass', .5, .1); return; } this.ton(t, .11, 170, 66, .40 * v, 'sine', .1); this.souffler(t, .07, 900, 300, .20 * v, 'lowpass', .6); }
  drapeau() { if (this.ok()) { const t = this.T; for (const [q, a] of [[1960, .16], [3140, .10], [4870, .07]]) this.ton(t, .5, q, q, a, 'triangle', .8); this.jouer('bois', .3, 1.5, .4); } }
  tole() { if (this.ok()) { const t = this.T; for (const [q, a, d] of [[310, .22, .6], [523, .20, .7], [811, .15, .55], [1270, .13, .45], [2090, .08, .3], [2980, .05, .2]]) this.ton(t, d, q * rnd(.98, 1.02), q * .99, a, 'triangle', .8); this.souffler(t, .08, 3500, 1200, .4, 'bandpass', .8, .6); this.jouer('corps', .5, 1.3, .3); } }
  planche() { this.jouer('bois', .8, .9, .5); } feuilles() { if (this.ok()) { this.souffler(this.T, .4, 3800, 1600, .16, 'bandpass', .6, .3); this.jouer('bois', .35, 1.2, .3); } }
  filet() { if (this.ok()) this.souffler(this.T, .3, 1500, 500, .22, 'bandpass', 1.1, .3); }
  /** Une balle qui se place sur le tee. */
  balle() { if (this.ok()) { const t = this.T; this.ton(t, .04, 2300, 1700, .10, 'sine', .1); this.ton(t + .09, .03, 2600, 2100, .05, 'sine', .1); } }
  adresse() { if (this.ok()) { const t = this.T; this.ton(t, .10, 880, 880, .07, 'triangle', .4); } }
  points(k) { if (!this.ok()) return; const t = this.T, N = k > .85 ? [523, 659, 784, 1047] : k > .5 ? [523, 659, 784] : k > .15 ? [440, 554] : [294]; N.forEach((f, i) => this.ton(t + i * .085, .26, f, f, .11, 'triangle', .5)); }
  valider() { if (this.ok()) { const t = this.T; this.ton(t, .12, 440, 440, .15, 'triangle', .3); this.ton(t + .09, .22, 660, 660, .15, 'triangle', .4); } }
  public(k) { if (!this.ok()) return; k >= 1 ? this.jouer('ovation', .45) : this.jouer('clameur', .38 * k); }
  fanfare(g) { if (!this.ok()) return; const t = this.T + .1, N = g ? [523, 659, 784, 1047, 784, 1047] : [523, 494, 523]; N.forEach((f, i) => { const d = i === N.length - 1 ? 1.0 : .2; this.ton(t + i * .15, d, f, f, .12, 'triangle', .6); this.ton(t + i * .15, d, f / 2, f / 2, .09, 'triangle', .5); }); }
}
