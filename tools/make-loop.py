#!/usr/bin/env python3
"""make-loop.py — fabrique une boucle d'ambiance MP3 sans couture à partir d'un long WAV.
  python3 tools/make-loop.py source.wav sortie.mp3 --start 20 --length 60 [--lowpass 3000] [--fade 3]
La fin de l'extrait est fondue dans son début (fondu enchaîné) : la boucle ne « claque » pas."""
import argparse, subprocess, numpy as np

p = argparse.ArgumentParser()
p.add_argument('src'); p.add_argument('dst')
p.add_argument('--start', type=float, default=10); p.add_argument('--length', type=float, default=60)
p.add_argument('--fade', type=float, default=3); p.add_argument('--lowpass', type=float, default=0)
p.add_argument('--gain', type=float, default=0, help='dB')
a = p.parse_args()
SR = 44100
af = ['loudnorm=I=-20:TP=-2']
if a.lowpass: af.insert(0, f'lowpass=f={a.lowpass}')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a.start), '-t', str(a.length + a.fade), '-i', a.src,
                      '-af', ','.join(af), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
n, f = int(a.length * SR), int(a.fade * SR)
if len(x) < n + f: raise SystemExit('source trop courte')
body, tail = x[:n].copy(), x[n:n + f]
ramp = np.linspace(0, 1, f, dtype=np.float32)[:, None]
body[:f] = body[:f] * np.sqrt(ramp) + tail * np.sqrt(1 - ramp)      # fondu à puissance constante
body *= 10 ** (a.gain / 20)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '96k', a.dst],
               input=np.clip(body, -1, 1).tobytes(), check=True)
print(a.dst, f'{a.length:.0f} s')
