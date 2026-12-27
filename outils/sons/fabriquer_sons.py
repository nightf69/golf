"""Monte les musiques du jeu à partir des fichiers d'origine (sons/SOURCES.md) : coupe, niveau, boucle sans couture.
Usage : python3 -I outils/sons/fabriquer_sons.py dossier_des_originaux dossier_de_sortie
Chaque boucle est précédée de 0,125 s de sa propre fin et suivie de 0,3 s de son début : le lecteur peut sauter sans clic."""
import subprocess, sys
import numpy as np
SR = 44100
def lire(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, 'f4').reshape(-1, 2).copy()
def recaler(x, d0, L, large=.08):
    """Cherche autour de L secondes la longueur où la reprise ressemble le plus au début."""
    n, a = int(1.5 * SR), int(d0 * SR); m = x.mean(1); ref = m[a:a + n]; best = (-9, L)
    for k in range(int((L - large) * SR), int((L + large) * SR), 8):
        s = m[a + k:a + k + n]
        if len(s) < n: break
        c = float((ref * s).sum() / (np.sqrt((ref ** 2).sum() * (s ** 2).sum()) + 1e-9))
        if c > best[0]: best = (c, k / SR)
    return best
def boucle(x, d0, L, fondu, sortie, debit, gain=1.0):
    a, n, f = int(d0 * SR), int(round(L * SR)), int(fondu * SR); y = x[a:a + n].copy()
    if f:  # la fin se fond dans ce qui précède le début
        k = np.linspace(0, 1, f)[:, None]; y[-f:] = y[-f:] * np.cos(k * np.pi / 2) + x[a - f:a] * np.sin(k * np.pi / 2)
    p = int(.125 * SR); z = np.concatenate([y[-p:], y, y[:int(.3 * SR)]]) * gain; z = np.clip(z, -.98, .98)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', debit, sortie], input=z.astype('f4').tobytes(), check=True)
    print(sortie, 'boucle %.5f s' % (n / SR))
if __name__ == '__main__':
    o, s = sys.argv[1:3]
    x = lire(o + '/two_left_socks.ogg'); c, L = recaler(x, 14, 128.0, .01); print('accueil : ressemblance %.2f à %.3f s' % (c, L)); boucle(x, 14, L, .08, s + '/accueil.mp3', '112k', .80)
    x = lire(o + '/sunset_plains_0.mp3'); boucle(x, 5, 318, 4, s + '/practice.mp3', '96k', .95)
    x = lire(o + '/park_ambience_birds.wav')[60 * SR:112 * SR]  # le grondement de la ville est retiré
    f = np.fft.rfftfreq(len(x), 1 / SR); y = np.stack([np.fft.irfft(np.fft.rfft(x[:, i]) / (1 + (420 / np.maximum(f, 1)) ** 6), len(x)) for i in (0, 1)], 1); y *= .5 / np.abs(y).max(); boucle(y.astype('f4'), 4, 44, 3, s + '/oiseaux.mp3', '80k')
