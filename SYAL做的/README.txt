HENU Kit 资料库宣传片 · 代码包（第三版）

promo/   宣传片本体：HTML/CSS/JS 时间轴、离线渲染脚本。说明见 promo/README.md
         浏览器打开 promo/index.html 就能带音乐预览；加 ?portrait=1 看竖版，加 ?features=0 看仅资料库版
src/music_cut.py   配乐怎么剪的（原曲下载地址、接口位置都写在里面）。重新渲染视频用不到

渲染：
  cd promo
  pip install -r requirements.txt && playwright install chromium
  python render.py                       横版完整版
  python render.py --features off        横版仅资料库
  python render.py --portrait            竖版完整版
  python render.py --portrait --features off
需要 ffmpeg（带 libx264）。视频输出到 promo 旁边的 output/，逐帧缓存在 work/。
改了画面要重渲的话，先删 work/frames_* 再跑。
包里没有中文字体：页面只写字体名，渲染时用你电脑上装的中文字体。
配乐署名：“Wingspan” by Blue Dot Sessions，CC BY 3.0，来自 Jamendo，有剪辑（记录见 promo/audio/MUSIC_SOURCE_openverse.json）。
