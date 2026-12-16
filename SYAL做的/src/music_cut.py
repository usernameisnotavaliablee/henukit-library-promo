#!/usr/bin/env python3
"""把 Blue Dot Sessions《Wingspan》剪成 57.89 秒的片子配乐 → promo/audio/wingspan_cut.m4a

原曲：https://www.jamendo.com/track/1365390 （CC BY 3.0，见 promo/audio/MUSIC_SOURCE_openverse.json）
下载：https://prod-1.storage.jamendo.com/?trackid=1365390&format=mp32

剪法（都是分析出来的，不是拍脑袋）：
- 82 BPM，一小节 2.927s，和弦在小节线上换。
- 从原曲第 1 小节（2.935s）开始，保留到 43.91s（第 15 小节的小节线，正好在一个重拍上）。
- 接到原曲 184.384s（往后 48 个小节、同一个乐句位置），一直放到结尾 201.30s 的自然收尾。
- 接口做 25ms 等功率交叉淡化，开头 12ms 淡入，结尾 1s 淡出（原曲自己已经在收了）。
- 尾段原本比前段响 2.5dB，整体压低 1.5dB；片子在接口处（41.0s）正好换到「开源」那一段，当成一次轻轻的抬升。

用法：python src/music_cut.py wingspan.mp3 [--ffmpeg /path/to/ffmpeg]
依赖：numpy、soundfile、ffmpeg
"""
import argparse, shutil, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

S, X, OFF, E = 2.935, 43.91, 140.4738, 201.30   # 起点、接口（前段）、前后段偏移（48 小节）、终点
XF, FADE_IN, FADE_OUT = .025, .012, 1.0
TAIL_DB = -1.5    # 尾段原本比前段响 2.5dB，压一点，接口处只抬 1dB 左右，不显得激昂

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('--ffmpeg', default=shutil.which('ffmpeg') or str(Path(__file__).resolve().parent.parent / 'tools' / 'ffmpeg'))
a = ap.parse_args()
raw = subprocess.run([a.ffmpeg, '-v', 'quiet', '-i', a.src, '-f', 'f32le', '-ac', '2', '-ar', '44100', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy(); sr = 44100
Y, xf = X + OFF, int(XF * sr)
head = x[int(S * sr):int(X * sr) + xf // 2]
tail = x[int(Y * sr) - xf // 2:int(E * sr)] * 10 ** (TAIL_DB / 20)
th = np.linspace(0, np.pi / 2, xf)[:, None]
out = np.concatenate([head[:-xf], head[-xf:] * np.cos(th) + tail[:xf] * np.sin(th), tail[xf:]])
n = int(FADE_IN * sr); out[:n] *= np.linspace(0, 1, n)[:, None]
n = int(FADE_OUT * sr); out[-n:] *= (np.linspace(1, 0, n) ** 2)[:, None]
out *= .96 / np.abs(out).max()
root = Path(__file__).resolve().parent.parent
wav = root / 'work' / 'wingspan_cut.wav'; wav.parent.mkdir(exist_ok=True)
sf.write(wav, out, sr)
dst = root / 'promo' / 'audio' / 'wingspan_cut.m4a'
subprocess.run([a.ffmpeg, '-v', 'error', '-y', '-i', str(wav), '-c:a', 'aac', '-b:a', '160k', str(dst)], check=True)
print(f'{dst}  {len(out) / sr:.2f}s')
