# HENU Kit 资料库宣传片 · 第三版（57.9 秒，30fps，横版 1920×1080 / 竖版 1080×1920）

## 直接看
浏览器打开 `index.html`，点一下带音乐播放。空格暂停，←/→ 跳 2 秒。
- `index.html?portrait=1`：竖版
- `index.html?pace=30s`：30.4 秒短视频紧凑版（保留原版分镜与重击呼吸，消除开头/演示/结尾拖沓）
- `index.html?noqr=1`：抖音防限流无码版（结尾二维码替换为书脊线稿与主页简介/私信引导）
- `index.html?features=0`：拆掉「对了，HENU Kit 里还有」那段（换成「资料最多的几门课」，时长不变）
- `index.html?t=30`：停在第 30 秒

## 渲染
```bash
pip install -r requirements.txt && playwright install chromium     # 还要有 ffmpeg（带 libx264）
python render.py                          # 横版完整版（57.9s） → ../output/henukit_library_promo.mp4
python render.py --features off           # 横版仅资料库
python render.py --portrait               # 竖版 57.9s
python render.py --portrait --pace 30s    # 竖版 30.4s 紧凑带码版（朋友圈 / QQ空间 / 视频号）
python render.py --portrait --pace 30s --no-qr  # 竖版 30.4s 抖音无码防限流版
python render.py --pace 30s               # 横版 30.4s 紧凑带码版（B站 / QQ群）
python render.py --stills 10,30,50        # 只出几张静帧看效果
```
- 已修复逐帧文字抖动：关闭全场景 1.2% 微缩放引发的亚像素重采样抖动，并统一 `translate3d` 合成层避免 `reveal`/`rise` 结束切回 `none` 时的 1px 跳字。
- 逐帧缓存放在 `../work/frames_*`。改了画面以后，先删掉对应目录再渲。
- 编码参数是 CRF 20、最高 5Mbps，每条大约 7MB。
- 包里没有中文字体，页面只写字体名（苹方 / 微软雅黑 / 思源黑体…），渲染时用本机装的。

## 文件
- `config.js`：所有文案、数字、网址、音乐信息、节奏网格、横竖版开关。改字只改这里。
- `timeline.js`：时间轴。`renderAt(t)` 只依赖时间 t，任何一帧都能单独渲染。
- `style.css`：henukit 设计规范的颜色、字体、版式。
- `data.js`：从仓库里抽出来的真实科目名、文件数、文件名。
- `lineart.js`：官网设计规范里的线稿，包括书脊、刷题、美食、互助、求职。
- `audio/wingspan_cut.m4a`：配乐，怎么剪的见 `../src/music_cut.py`；`audio/MUSIC_SOURCE_openverse.json` 是授权记录。
- `assets/`：拉丁字体（Space Grotesk、IBM Plex Mono，OFL）和二维码。

## 节奏
- 音乐 82 BPM，一小节 2.927 秒，第 0 小节从 0.010 秒开始。
- 时间都写成 `Q(小节, 第几个十六分音符)`。
- 换场一律在小节线上。小东西（消息、书脊、资料卡）落在这首曲子的切分重音上，也就是第 0 / 3 / 6 / 8 / 11 / 14 个十六分音符。

| 小节 | 时间 | 内容 |
|---|---|---|
| 0–2 | 0–5.9s | 期末复习群：8 条消息（满了往上滚），时钟 23:41 → 23:47，第 0 帧就有内容 |
| 2–3 | 5.9–8.8s | 每到期末，群里都是这几句。 |
| 3–5 | 8.8–14.6s | 书脊立起来，「河大期末复习资料库」在第 6 个十六分音符落下 |
| 5 | 14.6–17.6s | 50 个科目（真实科目名铺开） |
| 6 | 17.6–20.5s | 760 多个文件（真实文件名滚动） |
| 7–9 | 20.5–26.4s | 期末复习，先找真题。5 张资料卡 |
| 9–12 | 26.4–35.1s | 网页示意（照官网布局）：输网址 → 科目里搜高等数学 → 选往年真题 → 点开资料 → 下载资料 |
| 12–14 | 35.1–41.0s | 全部免费。不卖资料。划掉「进群 / 转发集赞 / 私聊求人」 |
| 14–15.5 | 41.0–45.4s | 开源 + 欢迎投稿（音乐在这里接进尾段） |
| 15.5–17 | 45.4–49.8s | 其他功能（可拆）/ 资料最多的几门课 |
| 17– | 49.8–57.9s | 结尾：网址 + 二维码 + 免责 + 音乐署名 |

## 音乐署名
“Wingspan” by Blue Dot Sessions，CC BY 3.0（https://creativecommons.org/licenses/by/3.0/），来源 Jamendo（https://www.jamendo.com/track/1365390），有剪辑。
