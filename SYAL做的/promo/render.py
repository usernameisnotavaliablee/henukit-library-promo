#!/usr/bin/env python3
"""离线逐帧渲染 index.html → mp4。

依赖：python3、playwright（pip install playwright && playwright install chromium）、Pillow（仅 --stills 拼图用）、ffmpeg。
中文字体由本机提供（页面只写字体名，不打包中文字体）。

用法：
  python render.py                          # 完整版 → ../output/henukit_library_promo.mp4
  python render.py --features off           # 拆掉「其他功能」模块的版本
  python render.py --portrait               # 竖版 1080×1920（可与 --features off 组合）
  python render.py --stills 0.5,3,7.2       # 只出指定时间点的静帧（看效果用）
  python render.py --ffmpeg /path/to/ffmpeg --workers 6
"""
import argparse, os, shutil, subprocess, sys, json
from multiprocessing import Process
from pathlib import Path

HERE = Path(__file__).resolve().parent
CFG = {'fps': 30, 'duration': 57.9}


def find_ffmpeg(arg):
    for c in [arg, os.environ.get('FFMPEG'), shutil.which('ffmpeg'), str(HERE.parent / 'tools' / 'ffmpeg')]:
        if c and Path(c).exists():
            return c
    sys.exit('找不到 ffmpeg：用 --ffmpeg 指定路径')


def page_url(features, portrait=False):
    return (HERE / 'index.html').as_uri() + f'?offline=1&features={features}' + ('&portrait=1' if portrait else '')


def size(portrait):
    return {'width': 1080, 'height': 1920} if portrait else {'width': 1920, 'height': 1080}


def worker(frames, outdir, features, fps, portrait=False):
    from playwright.sync_api import sync_playwright
    frames = [f for f in frames if not (Path(outdir) / f'{f:05d}.jpg').exists()]  # 断点续渲
    if not frames:
        return
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])

        def open_page():
            pg = b.new_page(viewport=size(portrait), device_scale_factor=1)
            pg.goto(page_url(features, portrait))
            pg.wait_for_function('window.HK_READY === true', timeout=120000)
            return pg
        pg = open_page()
        for f in frames:
            dst = Path(outdir) / f'{f:05d}.jpg'
            for attempt in range(4):
                try:
                    pg.evaluate('t => window.renderAt(t)', f / fps)
                    pg.screenshot(path=str(dst) + '.tmp.jpg', type='jpeg', quality=93)
                    Path(str(dst) + '.tmp.jpg').rename(dst)
                    break
                except Exception as e:
                    print(f'frame {f} retry {attempt}: {e}', flush=True)
                    try:
                        pg.close()
                    except Exception:
                        pass
                    pg = open_page()
            else:
                raise RuntimeError(f'frame {f} failed')
        b.close()


def stills(times, outdir, features, portrait=False):
    from playwright.sync_api import sync_playwright
    from PIL import Image
    outdir.mkdir(parents=True, exist_ok=True)
    paths = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport=size(portrait))
        pg.goto(page_url(features, portrait))
        pg.wait_for_function('window.HK_READY === true', timeout=120000)
        for t in times:
            pg.evaluate('t => window.renderAt(t)', t)
            fp = outdir / f'still_{t:06.2f}.png'
            pg.screenshot(path=str(fp))
            paths.append(fp)
        b.close()
    # 拼一张总览
    cols, (w, h) = (6, (270, 480)) if portrait else (4, (480, 270))
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * h), 'black')
    for i, fp in enumerate(paths):
        sheet.paste(Image.open(fp).convert('RGB').resize((w, h)), ((i % cols) * w, (i // cols) * h))
    sheet.save(outdir / 'contact.jpg', quality=88)
    print('stills ->', outdir)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--features', default='on', choices=['on', 'off'])
    ap.add_argument('--portrait', action='store_true', help='竖版 1080×1920')
    ap.add_argument('--fps', type=int, default=CFG['fps'])
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--ffmpeg')
    ap.add_argument('--out')
    ap.add_argument('--stills')
    ap.add_argument('--frames', help='只渲染一段，如 600:700（调试用）')
    a = ap.parse_args()
    feat = '1' if a.features == 'on' else '0'
    sfx = '_v' if a.portrait else ''
    outroot = HERE.parent / 'output'
    if a.stills:
        stills([float(x) for x in a.stills.split(',')], outroot / f'stills_{a.features}{sfx}', feat, a.portrait)
        return
    ff = find_ffmpeg(a.ffmpeg)
    total = int(round(CFG['duration'] * a.fps))
    lo, hi = (map(int, a.frames.split(':')) if a.frames else (0, total))
    fdir = HERE.parent / 'work' / f'frames_{a.features}{sfx}'
    fdir.mkdir(parents=True, exist_ok=True)
    frames = list(range(lo, hi))
    chunks = [frames[i::a.workers] for i in range(a.workers)]
    procs = [Process(target=worker, args=(c, str(fdir), feat, a.fps, a.portrait)) for c in chunks if c]
    [p.start() for p in procs]; [p.join() for p in procs]
    if any(p.exitcode for p in procs):
        sys.exit('渲染进程出错')
    name = 'henukit_library_promo' + ('' if a.features == 'on' else '_仅资料库') + ('_竖版' if a.portrait else '') + '.mp4'
    out = Path(a.out) if a.out else outroot / name
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [ff, '-y', '-v', 'error', '-framerate', str(a.fps), '-start_number', str(lo), '-i', str(fdir / '%05d.jpg'),
           '-ss', str(lo / a.fps), '-i', str(HERE / 'audio' / 'wingspan_cut.m4a'),
           '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
           '-maxrate', '5M', '-bufsize', '10M', '-profile:v', 'high', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
           '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(out)]
    subprocess.run(cmd, check=True)
    print('done ->', out)


if __name__ == '__main__':
    main()
