// HENU Kit 资料库宣传片 · 时间轴 v3
// 风格：henukit 设计规范（纸面网格、直角、等宽小标签、线稿、橙色点缀）。不用文字特效，动的是版面、线稿和界面示意。
// 纯函数式：renderAt(t) 只依赖 t，任意帧可随机访问。live 模式用 audio.currentTime 驱动，offline 模式由 render.py 逐帧调用。
(() => {
'use strict';
const C = window.HK_CONFIG, D = window.HK_DATA, ART = window.HK_ART;
const Q_ = new URLSearchParams(location.search);
const OFFLINE = Q_.has('offline');
if (Q_.has('features')) C.features = Q_.get('features') !== '0' && Q_.get('features') !== 'off';
if (Q_.has('portrait')) C.portrait = Q_.get('portrait') !== '0';
if (Q_.has('pace')) C.pace = Q_.get('pace');
if (Q_.has('noqr')) C.noQr = Q_.get('noqr') !== '0' && Q_.get('noqr') !== 'off';
if (OFFLINE) document.body.classList.add('offline');

const NO_QR = !!C.noQr;
if (NO_QR && C.noQrCopy) {
  C.url = C.noQrCopy.url;
  C.github = C.noQrCopy.github;
  C.copy.steps[0] = C.noQrCopy.step0;
  C.copy.scan = C.noQrCopy.scan;
}
const PACE_30 = C.pace === '30s' && C.pace30s && Array.isArray(C.pace30s.segments);
const OUT_DUR = PACE_30 ? C.pace30s.duration : C.duration;
function mapPaceTime(t) {
  if (!PACE_30) return t;
  const segs = C.pace30s.segments;
  if (t <= 0) return segs[0][1];
  for (let i = 0; i < segs.length - 1; i++) {
    const [n0, o0] = segs[i], [n1, o1] = segs[i + 1];
    if (t <= n1) return o0 + (o1 - o0) * ((t - n0) / (n1 - n0));
  }
  return segs[segs.length - 1][1];
}

const V = !!C.portrait, W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const pv = (a, b) => V ? b : a;                                   // pv(横版值, 竖版值)
const T = k => (V && C.copyV && C.copyV[k]) || C.copy[k];         // 竖版断行文案
const DUR = C.duration, BAR = C.bar, S16 = C.bar / 16;
// Q(小节, 第几个十六分音符)：所有出现时间都落在这个网格上
const Q = (bar, s = 0) => C.t0 + bar * BAR + s * S16;

// ---------- 小工具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - clamp(x), 4);                  // ≈ 官网的 cubic-bezier(.25,1,.5,1)
const eIO = x => { x = clamp(x); return x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2; };
const stage = document.getElementById('stage');
stage.style.width = W + 'px'; stage.style.height = H + 'px';

function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  (parent || stage).appendChild(e);
  return e;
}
const UNITLESS = new Set(['opacity', 'zIndex', 'lineHeight', 'fontWeight']);
function css(e, o) { for (const k in o) e.style[k] = (typeof o[k] === 'number' && !UNITLESS.has(k)) ? o[k] + 'px' : o[k]; return e; }
function show(e, on) { const v = on ? 'block' : 'none'; if (e.style.display !== v) e.style.display = v; return on; }
function txt(e, s) { if (e._t !== s) { e._t = s; e.textContent = s; } }
function htm(e, s) { if (e._h !== s) { e._h = s; e.innerHTML = s; } }
function cls(e, c, on) { if (e.classList.contains(c) !== on) e.classList.toggle(c, on); }
function abs(cl, parent, html, pos) { const e = el('div', 'abs ' + (cl || ''), parent, html); if (pos) css(e, pos); return e; }
const SVGNS = 'http://www.w3.org/2000/svg';

// 遮罩行：字从下方滑进裁切框（官网 hero 的翻起）
function line(parent, html, cl, pos) {
  const w = el('div', 'ln ' + (cl || ''), parent);
  w._s = el('span', '', w, html);
  if (pos) css(w, pos);
  return w;
}
function reveal(w, t, ts, dur = .7) {
  const p = eOut(prog(t, ts, ts + dur));
  w.style.visibility = t >= ts ? 'visible' : 'hidden';
  // 始终保持 translate3d 合成层，避免动画结束切回 none 引发文字 1px 跳动
  const pct = p >= 1 ? 0 : Number(((1 - p) * 105).toFixed(3));
  w._s.style.transform = `translate3d(0, ${pct}%, 0)`;
  return p;
}
// 新内容：上移 + 淡入（官网规范：14px / 450ms）
function rise(e, t, ts, dur = .45, dy = 14) {
  const p = eOut(prog(t, ts, ts + dur));
  e.style.opacity = t >= ts ? p : 0;
  const y = p >= 1 ? 0 : Number(((1 - p) * dy).toFixed(2));
  e.style.transform = `translate3d(0, ${Math.abs(y) < 0.05 ? 0 : y}px, 0)`;
  return p;
}
function fade(e, t, ts, dur = .4) { const p = eOut(prog(t, ts, ts + dur)); e.style.opacity = p; return p; }
function grow(e, t, ts, dur = .5) { e.style.transform = `scaleX(${eOut(prog(t, ts, ts + dur))})`; }

// 线稿：把 240×160 的设计稿放进一个 svg，实线按笔画画出来，虚线和实心点淡入
function artSvg(parent, key, w, h, pos) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('viewBox', '0 0 240 160'); s.setAttribute('width', w); s.setAttribute('height', h);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', '#161513'); s.setAttribute('stroke-opacity', '.64');
  s.innerHTML = ART[key];
  css(s, Object.assign({ position: 'absolute', overflow: 'visible' }, pos || {}));
  parent.appendChild(s);
  s._parts = [...s.querySelectorAll('path,rect,circle,ellipse,line,polyline')].map((e, i) => {
    const filled = e.getAttribute('fill') && e.getAttribute('fill') !== 'none' && !e.hasAttribute('stroke');
    const fadeIn = e.hasAttribute('stroke-dasharray') || e.getAttribute('stroke') === 'none' || filled || !!e.closest('g[stroke="none"]');
    if (!fadeIn) { e.setAttribute('pathLength', '1'); e.style.strokeDasharray = '1 1'; }
    e.setAttribute('vector-effect', 'non-scaling-stroke');
    return { e, fadeIn, i };
  });
  return s;
}
function drawArt(s, t, ts, dur = .9) {
  const n = s._parts.length;
  for (const p of s._parts) {
    const a = ts + (p.i / Math.max(1, n)) * dur * .5, q = eOut(prog(t, a, a + dur * .6));
    if (p.fadeIn) p.e.style.opacity = q; else p.e.style.strokeDashoffset = 1 - q;
  }
}

// ---------- 图层 ----------
const L = {};
L.grid = el('div', 'layer', stage); L.grid.id = 'grid';
L.scenes = el('div', 'layer', stage);
L.chrome = el('div', 'layer', stage); L.chrome.id = 'chrome';

const M = pv(144, 72);                 // 左右边距（两格网格）
const TOPY = pv(108, 240);             // 顶栏线（竖版避开平台顶部 160px）
const BOTY = pv(H - 108, 1704);        // 底栏线（竖版在平台底部 215px 安全区之上）

// ---------- 版面骨架：顶栏 + 底栏 + 进度线 ----------
const CH = {};
CH.top = abs('', L.chrome, '', { top: TOPY }); CH.top.className = 'bar';
CH.bot = abs('', L.chrome, '', { top: BOTY }); CH.bot.className = 'bar';
CH.logo = line(L.chrome, 'henukit<i>°</i>', 'logo', { left: M, top: TOPY - pv(64, 74), fontSize: pv(38, 44) });
CH.time = abs('idx', L.chrome, '', { left: M, top: TOPY - pv(44, 50), fontSize: pv(17, 20) });
CH.sec = abs('idx', L.chrome, '', { right: M, top: TOPY - pv(44, 50), fontSize: pv(17, 20) });
CH.fig = abs('fig', L.chrome, '', { left: M, top: BOTY + pv(22, 26), fontSize: pv(16, 19) });
CH.plus = abs('plus', L.chrome, '', { right: M, top: BOTY + pv(20, 24) });
CH.prog = abs('', L.chrome, '', { left: 0, width: W, top: BOTY - 1 }); CH.prog.id = 'prog';

// 每段的标签：[开始时间, 右上角, 左下角]
const LABELS = [];
function label(t0, sec, fig) { LABELS.push([t0, sec, fig]); }

// ---------- 场景注册 ----------
const scenes = [];
function scene(t0, t1, opt = {}) {
  const s = { t0, t1, root: el('div', 'scene', L.scenes), update: () => {}, still: !!opt.still };
  scenes.push(s); return s;
}
const eyebrow = (r, html, pos, fs) => abs('idx', r, html, Object.assign({ fontSize: fs || pv(20, 24) }, pos));

// =====================================================================
// 01  群聊  [0, Q3)   第 0 帧就有内容（平台拿首帧当封面）；0–2 小节：消息一条条冒出来、满了往上滚；第 2 小节：一句话收住
// =====================================================================
{
  const s = scene(0, Q(3)), r = s.root;
  label(0, 'FINALS WEEK / 期末周', 'FIG.00 群聊 / CHAT');
  const RH = pv(88, 100), VIS = 6, HD = pv(72, 80), PAD = pv(30, 34), TY = pv(56, 60);
  const cw = pv(792, 936), chH = HD + PAD + VIS * RH + TY, cx = M, cy = pv(196, 540);
  const card = abs('chat', r, '', { left: cx, top: cy, width: cw, height: chH });
  const top = el('div', 'top', card); css(top, { height: HD, padding: `0 ${pv(28, 32)}px` });
  el('div', 'h2', top, C.copy.chatTitle).style.fontSize = pv(26, 30) + 'px';
  const cnt = el('div', 'mono', top, ''); cnt.style.fontSize = pv(17, 20) + 'px';
  const box = abs('', card, '', { left: 0, top: HD, width: cw, height: PAD + VIS * RH, overflow: 'hidden' });
  const list = abs('', box, '', { left: 0, top: 0, width: cw });
  const rows = C.copy.chat.map(([who, msg, tm], i) => {
    const m = abs('msg', list, '', { left: pv(28, 32), top: PAD + i * RH });
    const av = el('div', 'av', m, who); css(av, { width: pv(52, 58), height: pv(52, 58), fontSize: pv(20, 22) });
    const bb = el('div', 'bb', m, msg); css(bb, { fontSize: pv(30, 34), padding: `${pv(10, 11)}px ${pv(20, 22)}px` });
    const tE = el('div', 'tm', m, tm); tE.style.fontSize = pv(17, 19) + 'px';
    return m;
  });
  // 第一条在第 0 帧就在；后面的落在切分重音上
  const at = [-1, Q(0, 6), Q(0, 11), Q(0, 14), Q(1, 3), Q(1, 6), Q(1, 8), Q(1, 11)];
  const typing = abs('mono', card, '', { left: pv(28, 32), top: chH - TY + pv(14, 16), fontSize: pv(17, 19) });
  // 右侧（竖版在上方）：大号时钟
  const ck = { left: pv(1008, M), top: pv(300, 300) };
  const ckEye = eyebrow(r, 'FINALS WEEK · <b>期末周</b>', { left: ck.left, top: ck.top - pv(44, 48) });
  const clock = abs('num', r, '23:41', { left: ck.left - pv(8, 6), top: ck.top, fontSize: pv(230, 170) });
  const clockSub = abs('body', r, '还在找资料', { left: ck.left, top: ck.top + pv(236, 176), fontSize: 34 });
  // 第 2 小节：一句话
  const capTop = pv(300, cy + chH + 50);
  const cap = line(r, T('chatCap'), 'h1', { left: pv(1008, M) - 4, top: capTop, fontSize: pv(92, 96) });
  const capRule = abs('rule', r, '', { left: pv(1008, M), top: capTop + pv(260, 250), width: 120 });
  s.update = t => {
    const n = at.filter(a => t >= a).length;
    rows.forEach((m, i) => rise(m, t, at[i], .45, 14));
    // 满 6 条以后，每来一条往上滚一行
    let sc = 0;
    at.forEach((a, i) => { if (i >= VIS) sc += eOut(prog(t, a, a + .35)) * RH; });
    list.style.transform = `translate3d(0, ${(-sc).toFixed(2)}px, 0)`;
    txt(cnt, `${n} 条新消息`);
    // 「有人正在输入」：每拍换一下
    const dots = 1 + Math.floor(t / (S16 * 4)) % 3;
    txt(typing, t < Q(1, 11) ? '有人正在输入' + '·'.repeat(dots) : '');
    txt(clock, C.copy.chat[n - 1][2]);
    // 第 2 小节：卡片往旁边让一点、变淡，时钟退场，大字进来
    const k = eIO(prog(t, Q(2) - .05, Q(2) + .55));
    card.style.opacity = 1 - .55 * k;
    card.style.transform = `translate3d(${(-pv(40, 0) * k).toFixed(2)}px, 0, 0)`;
    for (const e of [ckEye, clock, clockSub]) e.style.opacity = V ? 1 - k * .6 : 1 - k;
    reveal(cap, t, Q(2, 0), .8);
    grow(capRule, t, Q(2, 3), .5);
  };
}

// =====================================================================
// 02  名字  [Q3, Q5)   书脊在切分重音上立起来，标题在最重的第 6 个十六分音符落下
// =====================================================================
const SPINES = [[40, 36, 96], [72, 16, 116], [104, 44, 88], [136, 24, 108], [168, 34, 98]];
function spinesSvg(parent, w, h, pos) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('viewBox', '0 0 240 160'); s.setAttribute('width', w); s.setAttribute('height', h);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', '#161513'); s.setAttribute('stroke-opacity', '.64');
  css(s, Object.assign({ position: 'absolute', overflow: 'visible' }, pos || {}));
  s.innerHTML = `<path class="base" d="M24 132H216" stroke-width="1.5" pathLength="1" vector-effect="non-scaling-stroke"/>` +
    SPINES.map(([x, y, hh]) => `<g class="sp"><g class="spf"><rect x="${x}" y="${y}" width="22" height="${hh}" vector-effect="non-scaling-stroke"/><path stroke="#ff4d00" stroke-opacity="1" d="M${x + 5} ${y + 10}h12" vector-effect="non-scaling-stroke"/></g></g>`).join('') +
    `<path class="scan" stroke="#ff4d00" stroke-opacity="1" stroke-width="1.5" d="M32 148H208" pathLength="1" vector-effect="non-scaling-stroke"/>`;
  parent.appendChild(s);
  s._base = s.querySelector('.base'); s._scan = s.querySelector('.scan');
  s._sp = [...s.querySelectorAll('.sp')]; s._spf = [...s.querySelectorAll('.spf')];
  s._base.style.strokeDasharray = '1 1'; s._scan.style.strokeDasharray = '0 1';
  return s;
}
function spinesAt(s, t, ts, slots) {
  s._base.style.strokeDashoffset = 1 - eOut(prog(t, ts - .1, ts + .6));
  s._sp.forEach((g, i) => {
    const a = slots[i], p = eOut(prog(t, a, a + .55));
    g.style.transformBox = 'view-box'; g.style.transformOrigin = `${SPINES[i][0] + 11}px 132px`;
    g.style.transform = `scaleY(${Math.max(.001, p)})`; g.style.opacity = t >= a ? 1 : 0;
    // 规范里的「书脊浮动 5 个单位」：跟着半小节呼吸
    const f = Math.sin((t - ts) / (BAR / 2) * Math.PI * 2 - i * .9) * 2.5 * prog(t, a + .5, a + 1.2);
    s._spf[i].style.transform = `translateY(${f}px)`;
  });
  // 橙色扫描线：第二小节开始，每小节扫一次
  const u = t - ts - BAR;
  if (u < 0) { s._scan.style.strokeDasharray = '0 1'; return; }
  const ph = (u / BAR) % 1;
  if (ph < .7) { s._scan.style.strokeDasharray = `${eIO(ph / .7)} 1`; s._scan.style.strokeDashoffset = 0; }
  else { const k = eIO((ph - .7) / .3); s._scan.style.strokeDasharray = `${1 - k} 1`; s._scan.style.strokeDashoffset = -k; }
}
{
  const s = scene(Q(3), Q(5)), r = s.root;
  label(Q(3), '01 / LIBRARY', 'FIG.01 书脊 / SPINES');
  const lx = M, ty = pv(256, 300);
  const eye = eyebrow(r, 'HENU KIT · <b>01</b> / LIBRARY', { left: lx, top: ty });
  const fs = 150, y1 = ty + pv(46, 50);
  const l1 = line(r, '河大期末', 'h1', { left: lx - 6, top: y1, fontSize: fs });
  const l2 = line(r, '复习资料库', 'h1', { left: lx - 6, top: y1 + fs * 1.12, fontSize: fs });
  const rule = abs('rule', r, '', { left: lx, top: y1 + fs * 2.34, width: 120 });
  const sub = abs('body', r, C.copy.nameSub, { left: lx, top: y1 + fs * 2.34 + pv(34, 40), fontSize: pv(36, 40), color: 'var(--ink)' });
  const bw = pv(720, 936), bh = bw * 2 / 3, bx = pv(W - M - 720, M), by = pv(232, 1010);
  const board = abs('board', r, '', { left: bx, top: by, width: bw, height: bh });
  const fig = abs('fig', board, 'FIG.01 书脊 / SPINES', { left: 18, top: 14, fontSize: pv(15, 18) });
  const sv = spinesSvg(board, bw, bh, { left: 0, top: 0 });
  const plus = abs('', board, '+', { right: 14, bottom: 6, fontFamily: 'IBM Plex Mono', fontSize: 22, color: 'var(--muted)' });
  const slots = [Q(3, 0), Q(3, 3), Q(3, 6), Q(3, 8), Q(3, 11)];
  s.update = t => {
    fade(board, t, Q(3, 0) - .02, .3); fade(fig, t, Q(3, 1)); fade(plus, t, Q(3, 1));
    spinesAt(sv, t, Q(3, 0), slots);
    rise(eye, t, Q(3, 0), .45);
    reveal(l1, t, Q(3, 6), .9); reveal(l2, t, Q(3, 6) + .14, .9);     // 品牌翻起：900ms，错开 140ms
    grow(rule, t, Q(3, 8), .5);
    rise(sub, t, Q(4, 0), .5);
  };
}

// =====================================================================
// 03  有多少  [Q5, Q7)   第 5 小节：50 个科目（真实科目名）；第 6 小节：760 多个文件（真实文件名滚动）
// =====================================================================
const SUBJ50 = Object.entries(D.subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 50).map(x => x[0]);
const half = s => s.replace(/（/g, '(').replace(/）/g, ')');
{
  const s = scene(Q(5), Q(6)), r = s.root;
  label(Q(5), '02 / NUMBERS', 'FIG.02 科目 / SUBJECTS');
  const lx = M, ty = pv(256, 300);
  const eye = eyebrow(r, '<b>02</b> / 现在有', { left: lx, top: ty });
  const big = abs('num', r, '0', { left: lx - 10, top: ty + 56, fontSize: 300 });
  const unit = abs('h2', r, C.copy.subjUnit, { left: lx + 330, top: ty + 232, fontSize: 64 });
  const rule = abs('rule', r, '', { left: lx, top: ty + 340, width: 120 });
  const sub = abs('body', r, C.copy.subjSub, { left: lx, top: ty + 372, fontSize: pv(34, 38), color: 'var(--ink)' });
  // 科目格子
  const gx = pv(864, M), gy = pv(216, 860), cols = pv(4, 3), cw = pv(228, 312), rh = pv(50, 48);
  const cells = SUBJ50.map((nm, i) => {
    const c = abs('cell', r, '', { left: gx + (i % cols) * cw, top: gy + Math.floor(i / cols) * rh, width: cw - 12, height: rh });
    const ci = el('span', 'ci', c, String(i + 1).padStart(2, '0')); css(ci, { fontSize: pv(14, 15), marginRight: 10, position: 'relative', top: -2 });
    const cn = el('span', 'cn', c, half(nm)); css(cn, { fontSize: pv(20, 22), lineHeight: rh + 'px' });
    return c;
  });
  const step = pv(.026, .024);
  s.update = t => {
    rise(eye, t, Q(5, 0), .45);
    const n = cells.reduce((k, c, i) => k + (t >= Q(5, 0) + .08 + i * step ? 1 : 0), 0);
    txt(big, String(n)); rise(big, t, Q(5, 0), .4, 10);
    unit.style.left = lx - 10 + Math.max(big.offsetWidth, 300) + 22 + 'px';
    rise(unit, t, Q(5, 3), .45); grow(rule, t, Q(5, 6), .5); rise(sub, t, Q(5, 8), .5);
    cells.forEach((c, i) => rise(c, t, Q(5, 0) + .08 + i * step, .35, 10));
  };
}
{
  const s = scene(Q(6), Q(7)), r = s.root;
  label(Q(6), '02 / NUMBERS', 'FIG.03 文件 / FILES');
  const lx = M, ty = pv(256, 300);
  const eye = eyebrow(r, '<b>02</b> / 现在有', { left: lx, top: ty });
  const big = abs('num', r, String(C.stats.files), { left: lx - 10, top: ty + 56, fontSize: 300 });
  const unit = abs('h2', r, C.copy.filesUnit, { left: lx + 560, top: ty + 232, fontSize: 64 });
  const rule = abs('rule', r, '', { left: lx, top: ty + 340, width: 120 });
  const sub = abs('body', r, C.copy.filesSub, { left: lx, top: ty + 372, fontSize: pv(34, 38), color: 'var(--ink)' });
  // 文件索引：真实文件名，一直往上走
  const px = pv(1008, M), py = pv(196, 840), pw = pv(W - M - 1008, W - 2 * M), ph = pv(776, 820), rh = pv(54, 60);
  const mask = 'linear-gradient(transparent 0, #000 14%, #000 82%, transparent 100%)';
  const panel = abs('', r, '', { left: px, top: py, width: pw, height: ph, overflow: 'hidden', webkitMaskImage: mask, maskImage: mask });
  const inner = abs('', panel, '', { left: 0, top: 0, width: pw });
  const files = D.files.concat(D.files);
  files.forEach(([sj, ty2, nm, ext], i) => {
    const fr = abs('frow', inner, '', { top: i * rh, height: rh });
    const fx = el('span', 'fx', fr, ext); css(fx, { width: pv(70, 76), fontSize: pv(15, 17) });
    const fsj = el('span', 'fs', fr, half(sj)); css(fsj, { width: pv(214, 236), paddingRight: 16, fontSize: pv(18, 20), textOverflow: 'ellipsis' });
    const fn = el('span', 'fn', fr, nm); css(fn, { fontSize: pv(22, 25) });
  });
  const speed = 150;
  s.update = t => {
    rise(eye, t, Q(6, 0), .45); rise(big, t, Q(6, 0), .45, 10);
    unit.style.left = lx - 10 + big.offsetWidth + 22 + 'px';
    rise(unit, t, Q(6, 3), .45); grow(rule, t, Q(6, 6), .5); rise(sub, t, Q(6, 8), .5);
    fade(panel, t, Q(6, 0), .35);
    inner.style.transform = `translateY(${-((t - Q(6)) * speed + rh * 2)}px)`;
  };
}

// =====================================================================
// 04  有什么  [Q7, Q9)   5 张真实资料卡落在切分重音上；第 8 小节逐张「点亮」
// =====================================================================
const TYPES = [
  ['往年真题', '真', '高等数学A（二）', '2024-2025 高数A（二）A卷', 'PDF', 'rgba(255,77,0,.5)', '#FBEFE8'],
  ['回忆版', '忆', '大学物理', '2025 届真题回忆整理版', 'PDF', 'rgba(44,74,110,.4)', '#EEF2F6'],
  ['个人笔记', '笔', '离散数学', '期末复习自总结 V4', 'PDF', 'rgba(62,124,79,.4)', '#EEF4EF'],
  ['复习讲义', '讲', 'Java程序设计', '期末复习讲义 V3', 'PDF', 'rgba(199,154,42,.45)', '#F7F2E4'],
  ['题库练习', '题', '数据库系统原理', '第 7 章 数据库设计', 'DOCX', 'rgba(22,21,19,.3)', '#EFEEEA'],
];
{
  const s = scene(Q(7), Q(9)), r = s.root;
  label(Q(7), '03 / MATERIALS', 'FIG.04 资料卡 / CARDS');
  const lx = M, ty = pv(196, 290);
  const eye = eyebrow(r, '<b>03</b> / 里面有什么', { left: lx, top: ty });
  const hl = T('typesHead').split('<br>');
  const hs = hl.map((h, i) => line(r, h, 'h1', { left: lx - 4, top: ty + 44 + i * pv(106, 116), fontSize: pv(96, 104) }));
  const cy0 = ty + 44 + hl.length * pv(106, 116) + pv(30, 40);
  const n = TYPES.length, gap = pv(24, 16);
  const cw = pv((W - 2 * M - (n - 1) * gap) / n, W - 2 * M), chh = pv(372, 150);
  const cards = TYPES.map(([ty2, ch, sj, nm, ext, sp, st], i) => {
    const c = abs('card', r, '', V ? { left: lx, top: cy0 + i * (chh + gap), width: cw, height: chh } : { left: lx + i * (cw + gap), top: cy0, width: cw, height: chh });
    const cov = el('div', 'cover', c, ch);
    css(cov, V ? { left: 0, top: 0, bottom: 0, right: 'auto', width: 150, height: 'auto', fontSize: 62, padding: 10 } : { height: 150, fontSize: 70, padding: 12 });
    cov.style.setProperty('--spine', sp); cov.style.setProperty('--stock', st);
    const b = el('div', 'bodyc', c); css(b, V ? { left: 172, top: 16, right: 16, bottom: 0 } : { left: 0, top: 150, padding: '16px 18px', bottom: 0 });
    const tyE = el('div', 'ty', b, ty2); css(tyE, { fontSize: pv(16, 17), marginBottom: 6 });
    const tt = el('div', 'tt', b, nm); css(tt, { fontSize: pv(26, 30) });
    const mt = el('div', 'mt', b, `<span>${sj}</span><span>${ext}</span>`); css(mt, { fontSize: pv(15, 16), padding: V ? '10px 0' : '12px 0', left: V ? 0 : 18, right: V ? 0 : 18 });
    c._tt = tt;
    return c;
  });
  const subTop = V ? cy0 + n * (chh + gap) + 24 : cy0 + chh + 34;
  const sub = abs('body', r, T('typesSub'), { left: lx, top: subTop, fontSize: pv(32, 34), color: 'var(--ink)' });
  const note = abs('mono', r, '<span class="hot">※</span> ' + C.copy.typeNote, V ? { left: lx, top: subTop + 120, fontSize: 21 } : { right: M, top: subTop + 8, fontSize: 19 });
  const deal = [Q(7, 3), Q(7, 6), Q(7, 8), Q(7, 11), Q(7, 14)];
  const lit = [Q(8, 0), Q(8, 3), Q(8, 6), Q(8, 8), Q(8, 11), Q(8, 14)];
  s.update = t => {
    rise(eye, t, Q(7, 0), .45);
    hs.forEach((h, i) => reveal(h, t, Q(7, 0) + i * .12, .7));
    cards.forEach((c, i) => {
      rise(c, t, deal[i], .55, 36);
      const on = t >= lit[i] && t < lit[i + 1];
      c.style.borderColor = on ? 'var(--ink)' : '';
      c._tt.style.color = on ? 'var(--orange-text)' : '';
    });
    rise(sub, t, Q(8, 0), .5); rise(note, t, Q(8, 3), .5);
  };
}

// =====================================================================
// 05  怎么用  [Q9, Q12)   网页示意（按官网真实布局）：输网址 → 科目里搜课程 → 选类型 → 点开资料 → 点「下载资料」
// =====================================================================
{
  const s = scene(Q(9), Q(12)), r = s.root;
  label(Q(9), '04 / HOW TO', 'FIG.05 网页 / WEB');
  const lx = M, ty = pv(196, 290);
  const eye = eyebrow(r, '<b>04</b> / 怎么用', { left: lx, top: ty });
  const hl = T('howHead').includes('<br>') ? T('howHead').split('<br>') : ['打开网页，', '搜课程，点下载。'];
  const hs = hl.map((h, i) => line(r, h, 'h1', { left: lx - 4, top: ty + 44 + i * pv(84, 104), fontSize: pv(72, 92) }));
  // 浏览器窗口
  const wx = pv(776, M), wy = pv(196, 580), ww = pv(W - M - 776, W - 2 * M), wh = pv(724, 720);
  const win = abs('win', r, '', { left: wx, top: wy, width: ww, height: wh });
  const tb = el('div', 'tb', win); css(tb, { height: 58 });
  abs('dots', tb, '<i></i><i></i><i></i>', { left: 20, top: 22 });
  const url = abs('url', tb, '', { left: 104, top: 10, right: 20, height: 38, padding: '0 14px', fontSize: 20 });
  const urlT = el('span', '', url, ''); const caret = el('span', 'caret', url, ''); caret.style.height = '22px';
  const load = abs('', win, '', { left: 0, top: 58, height: 2, width: ww, background: 'var(--orange)', transformOrigin: 'left' });
  const page = abs('', win, '', { left: 0, top: 60, width: ww, height: wh - 60, overflow: 'hidden' });
  const PL = 24, CBW = 300, CBX = ww - PL - CBW;
  abs('logo', page, 'henukit<i>°</i>', { left: PL, top: 16, fontSize: 24 });
  abs('mono', page, '资料库 / LIBRARY', { left: PL + 118, top: 22, fontSize: 14, letterSpacing: '.2em' });
  abs('mono', page, '上传新资料 +', { right: PL, top: 22, fontSize: 14, color: 'var(--ink)' });
  abs('hair', page, '', { left: 0, top: 60, width: ww });
  // 搜索行：搜索资料 + 科目（可搜索的下拉框）
  abs('mono', page, '搜索资料', { left: PL, top: 76, fontSize: 13 });
  abs('field', page, '<span style="color:var(--muted)">如：真题 / 高数 / 课件</span>', { left: PL, top: 96, width: CBX - PL - 24, height: 40, fontSize: 16 });
  abs('mono', page, '科目', { left: CBX, top: 76, fontSize: 13 });
  const combo = abs('chip', page, '', { left: CBX, top: 96, width: CBW, height: 40, fontSize: 16, justifyContent: 'space-between', padding: '0 12px', color: 'var(--ink)', background: 'var(--paper)' });
  const comboT = el('span', '', combo, '全部科目'); el('span', '', combo, '▾');
  // 类型筛选（官网真实标签）
  const CHIPS = ['全部', '往年真题', '复习讲义', '笔记总结', '答案解析', '练习题与题库', '课件'];
  let cxp = PL;
  const chips = CHIPS.map(c => { const w = 26 + c.length * 15.5; const e = abs('chip', page, c, { left: cxp, top: 152, width: w, height: 36, fontSize: 15 }); cxp += w + 7; return e; });
  if (cxp > ww - PL) {
    const k = (ww - PL - PL) / (cxp - PL);
    chips.forEach(e => { e.style.left = PL + (parseFloat(e.style.left) - PL) * k + 'px'; e.style.width = parseFloat(e.style.width) * k - 1 + 'px'; e.style.fontSize = 15 * Math.min(1, k + .03) + 'px'; });
  }
  // 资料卡网格（官网的卡：封面条 + 类型·科目 + 标题 + 格式）
  const TC = { '往年真题': ['rgba(255,77,0,.5)', '#FBEFE8', '真'], '复习讲义': ['rgba(199,154,42,.45)', '#F7F2E4', '讲'], '笔记总结': ['rgba(62,124,79,.4)', '#EEF4EF', '笔'],
    '练习题与题库': ['rgba(22,21,19,.3)', '#EFEEEA', '题'], '答案解析': ['rgba(44,74,110,.4)', '#EEF2F6', '答'], '课件': ['rgba(44,74,110,.25)', '#F2F5F8', '课'] };
  const GA = '高等数学A（二）';
  const SETS = {
    a: [['往年真题', '大学物理', '2025 届真题回忆整理版', 'PDF'], ['复习讲义', 'Java程序设计', '期末复习讲义 V3', 'PDF'], ['笔记总结', '离散数学', '期末复习自总结 V4', 'PDF'],
        ['练习题与题库', '软件工程', '章节习题', 'DOCX'], ['答案解析', '数据库系统原理', '第5章 数据库完整性', 'DOCX'], ['课件', '计算机操作系统', '第5章', 'PDF']],
    b: [['笔记总结', GA, '微分方程自总结 V3', 'PDF'], ['往年真题', GA, '2024-2025 高数A（二）A卷', 'PDF'], ['复习讲义', GA, '考前复习知识点讲义', 'PDF'],
        ['课件', GA, 'D10-1 二重积分概念', 'PPT'], ['笔记总结', GA, '高数重点笔记', 'MD'], ['往年真题', GA, '2023-2024 高数A（二）A卷', 'PDF']],
    c: [['往年真题', GA, '2024-2025 高数A（二）A卷', 'PDF'], ['往年真题', GA, '2023-2024 高数A（二）A卷', 'PDF'], ['往年真题', GA, '2022-2023 高数A（二）A卷', 'PDF'],
        ['往年真题', GA, '2021-2022 高数A（二）A卷', 'PDF'], ['往年真题', GA, '2021-2022 A卷（人工智能）', 'PDF'], ['往年真题', GA, '软件学院23级真题回忆版', 'PDF']],
  };
  const GG = 14, GY = 206, gcw = (ww - 2 * PL - 2 * GG) / 3, gch = 206;
  const cards = [0, 1, 2, 3, 4, 5].map(i => {
    const c = abs('card', page, '', { left: PL + (i % 3) * (gcw + GG), top: GY + Math.floor(i / 3) * (gch + GG), width: gcw, height: gch });
    const cov = el('div', 'cover', c, ''); css(cov, { height: 62, fontSize: 34, padding: '4px 10px', borderLeftWidth: 8 });
    const b = el('div', 'bodyc', c); css(b, { top: 62, padding: '10px 14px', bottom: 0 });
    const ty2 = el('div', 'mono', b, ''); css(ty2, { fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis' });
    const tt = el('div', 'tt', b, ''); css(tt, { fontSize: 18, marginTop: 4 });
    const mt = el('div', 'mt', b, ''); css(mt, { fontSize: 13, padding: '8px 0', left: 14, right: 14 });
    c._cov = cov; c._ty = ty2; c._tt = tt; c._mt = mt; return c;
  });
  // 科目下拉框展开后的样子
  const dd = abs('', page, '', { left: CBX, top: 140, width: CBW, height: 182, background: 'var(--raised)', border: '1px solid var(--ink)', zIndex: 3 });
  const ddF = abs('field', dd, '', { left: 12, top: 8, width: CBW - 24, height: 40, fontSize: 16 });
  const ddT = el('span', '', ddF, ''); const ddC = el('span', 'caret', ddF, ''); ddC.style.height = '18px';
  const HIT = ['高等数学A（一）', '高等数学A（二）', '高等数学B（二）'];
  const opts = HIT.map((h, i) => abs('subj', dd, h, { left: 0, top: 54 + i * 40, width: CBW - 2, height: 40, fontSize: 17, padding: '0 12px', color: 'var(--ink)' }));
  // 点开以后的资料页
  const det = abs('', page, '', { left: 0, top: 61, width: ww, height: wh - 121, background: 'var(--paper)', zIndex: 4 });
  abs('mono', det, `资料库 / ${GA} / 往年真题`, { left: PL, top: 22, fontSize: 14 });
  const dCov = abs('cover', det, '真', { left: PL, top: 64, width: pv(250, 230), height: pv(330, 300), fontSize: 92, padding: 14, borderLeft: '12px solid rgba(255,77,0,.5)', background: '#FBEFE8', display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', color: 'rgba(22,21,19,.16)', fontFamily: 'var(--disp)', fontWeight: 700, fontSynthesis: 'weight' });
  dCov.style.position = 'absolute';
  const dx = PL + pv(250, 230) + 30;
  abs('mono', det, `往年真题 · ${GA}`, { left: dx, top: 66, fontSize: 15, color: 'var(--orange-text)' });
  abs('h2', det, '2024-2025 高数A（二）A卷', { left: dx, top: 96, fontSize: pv(32, 28) });
  abs('mono', det, 'PDF · 原文件下载', { left: dx, top: 150, fontSize: 15 });
  const dBtn = abs('btn', det, '下载资料 ↓', { left: dx, top: 200, height: 52, width: 190, fontSize: 17 });
  abs('', det, '预览封面', { left: dx + 206, top: 200, height: 52, width: 130, border: '1px solid var(--ink)', fontFamily: 'var(--mono)', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' });
  abs('hair', det, '', { left: dx, top: 290, width: ww - dx - PL });
  abs('mono', det, `SERIES / ${GA} · 同科资料快速切换`, { left: dx, top: 308, fontSize: 13 });
  const dl = abs('dl', win, '', { left: 0, right: 0, bottom: 0, height: 58, padding: '0 22px', fontSize: 17, zIndex: 5 });
  dl.innerHTML = '<span>↓ 高等数学A（二）_真题_2024-2025高数A（二）A卷.pdf</span><span style="color:var(--orange)">下载完成</span>';
  // 鼠标
  const cur = document.createElementNS(SVGNS, 'svg'); cur.setAttribute('viewBox', '0 0 34 46'); cur.setAttribute('class', 'cursor');
  cur.innerHTML = '<path d="M2 2 L2 36 L11 28 L17 42 L23 39 L17 26 L29 26 Z" fill="#161513" stroke="#F2F0EA" stroke-width="2.5" stroke-linejoin="round"/>';
  cur.style.zIndex = 6;
  page.appendChild(cur);
  const P = {
    rest: [ww * .55, wh * .55], combo: [CBX + CBW * .55, 112], opt: [CBX + 120, 140 + 54 + 40 + 22],
    chip: [parseFloat(chips[1].style.left) + 38, 168], card: [PL + gcw * .5, GY + 120], btn: [dx + 120, 61 + 226],
  };
  const path = [[Q(9, 9), Q(9, 12), 'rest', 'combo'], [Q(10, 0), Q(10, 2), 'combo', 'opt'], [Q(10, 6), Q(10, 10), 'opt', 'chip'],
    [Q(11, 0), Q(11, 2), 'chip', 'card'], [Q(11, 4), Q(11, 7), 'card', 'btn']];
  const clicks = [Q(9, 13), Q(10, 3), Q(10, 11), Q(11, 3), Q(11, 8)];
  // 步骤列表
  const sgap = pv(78, 60);
  const stepTop = pv(ty + 44 + 2 * 84 + 70, wy + wh + 120);
  const steps = C.copy.steps.map((st, i) => {
    const e = abs('step', r, '', { left: lx, top: stepTop + i * sgap });
    const sn = el('span', 'sn', e, String(i + 1).padStart(2, '0')); css(sn, { fontSize: pv(18, 20), width: pv(56, 60), display: 'inline-block' });
    const stt = el('span', 'st', e, st); stt.style.fontSize = pv(32, 34) + 'px';
    return e;
  });
  const stepOn = [Q(9, 0), Q(9, 12), Q(10, 8), Q(11, 0), 1e9];
  const foot = abs('body', r, C.copy.howFoot, V ? { left: lx, top: wy + wh + 34, fontSize: 34, color: 'var(--ink)' } : { left: lx, top: stepTop + 4 * sgap + 30, fontSize: 32, color: 'var(--ink)' });
  const footRule = abs('rule', r, '', V ? { left: lx, top: wy + wh + 92, width: 80 } : { left: lx, top: stepTop + 4 * sgap + 18, width: 80 });
  const URL_ = NO_QR && C.noQrCopy ? C.noQrCopy.browserUrl : 'henukit.cn/library', Q1 = '高等数学';
  s.update = t => {
    rise(eye, t, Q(9, 0), .45);
    hs.forEach((h, i) => reveal(h, t, Q(9, 0) + i * .12, .7));
    rise(win, t, Q(9, 0), .5, 20);
    steps.forEach((e, i) => { rise(e, t, Q(9, 0) + .1 + i * .05, .45); cls(e, 'on', t >= stepOn[i] && t < stepOn[i + 1]); });
    // ① 网址
    const nu = Math.floor(URL_.length * prog(t, Q(9, 1), Q(9, 5)));
    txt(urlT, URL_.slice(0, nu)); caret.style.opacity = t < Q(9, 6) ? 1 : 0;
    load.style.transform = `scaleX(${eOut(prog(t, Q(9, 5), Q(9, 7)))})`; load.style.opacity = 1 - prog(t, Q(9, 7), Q(9, 8));
    rise(page, t, Q(9, 6), .45, 10);
    // ② 科目下拉框：展开、输入「高等数学」、选 A（二）
    const ddOn = t >= Q(9, 13) && t < Q(10, 3) + .12;
    show(dd, ddOn); if (ddOn) rise(dd, t, Q(9, 13), .25, 6);
    const nq = Math.floor(Q1.length * prog(t, Q(9, 14), Q(10, 0) - .02));
    htm(ddT, nq ? Q1.slice(0, nq) : '<span style="color:var(--muted)">搜索科目…</span>');
    opts.forEach((o, i) => { o.style.opacity = t >= Q(10, 0) - .02 ? 1 : 0; o.style.background = i === 1 && t >= Q(10, 2) ? 'var(--orange-soft)' : ''; });
    combo.style.borderColor = ddOn ? 'var(--ink)' : '';
    txt(comboT, t >= Q(10, 3) ? GA : '全部科目');
    // ③ 选类型
    const typed = t >= Q(10, 11);
    chips.forEach((c, i) => cls(c, 'on', typed ? i === 1 : i === 0));
    const set = typed ? SETS.c : t >= Q(10, 3) ? SETS.b : SETS.a;
    const swap = typed ? Q(10, 11) : t >= Q(10, 3) ? Q(10, 3) : Q(9, 6);
    cards.forEach((c, i) => {
      const [ty2, sj, tt, ext] = set[i], tc = TC[ty2];
      txt(c._cov, tc[2]); c._cov.style.setProperty('--spine', tc[0]); c._cov.style.setProperty('--stock', tc[1]);
      txt(c._ty, `${ty2} · ${sj}`); txt(c._tt, tt); txt(c._mt, ext);
      rise(c, t, swap + i * .04, .4, 10);
      const hot = i === 0 && t >= Q(11, 2) && t < Q(11, 4);
      c.style.borderColor = hot ? 'var(--ink)' : ''; c._tt.style.color = hot ? 'var(--orange-text)' : '';
    });
    // ④ 点开资料 → 点「下载资料」
    show(det, t >= Q(11, 4)); if (t >= Q(11, 4)) rise(det, t, Q(11, 4), .35, 12);
    cls(dBtn, 'hot2', t >= Q(11, 8));
    dl.style.transform = `translateY(${(1 - eOut(prog(t, Q(11, 9), Q(11, 9) + .4))) * 60}px)`;
    rise(foot, t, Q(11, 8), .5); grow(footRule, t, Q(11, 8), .5);
    // 鼠标
    let p = P.rest;
    for (const [a, b, f, to] of path) { if (t >= a) { const k = eIO(prog(t, a, b)); p = [lerp(P[f][0], P[to][0], k), lerp(P[f][1], P[to][1], k)]; } }
    const press = clicks.some(c => t >= c - .04 && t < c + .1);
    css(cur, { left: p[0], top: p[1], transform: press ? 'scale(.88)' : 'none', opacity: prog(t, Q(9, 8), Q(9, 10)) });
  };
}

// =====================================================================
// 06  免费  [Q12, Q14)   第 12 小节：全部免费 / 不卖资料；第 13 小节：也不用进群、转发集赞、私聊求人（逐个划掉）
// =====================================================================
{
  const s = scene(Q(12), Q(14)), r = s.root;
  label(Q(12), '05 / FREE', 'FIG.06 免费 / FREE');
  const lx = M, ty = pv(196, 470);
  const eye = eyebrow(r, '<b>05</b> / 免费', { left: lx, top: ty });
  const fs = pv(200, 176);
  const a = line(r, C.copy.freeBig, 'h1', { left: lx - 10, top: ty + 40, fontSize: fs });
  const b = line(r, C.copy.noSell, 'h1', { left: lx - 10, top: ty + 40 + fs * 1.14, fontSize: fs });
  const rule = abs('rule', r, '', { left: lx, top: ty + 40 + fs * 2.36, width: 120 });
  const sy = ty + 40 + fs * 2.36 + pv(44, 60), sfs = pv(56, 64);
  const lead = abs('h2', r, C.copy.strikeLead, { left: lx, top: sy, fontSize: sfs, color: 'var(--muted)' });
  let x = lx + sfs * 3.6;
  const items = C.copy.strikes.map((w, i) => {
    const pos = V ? { left: lx, top: sy + (i + 1) * sfs * 1.4, fontSize: sfs } : { left: x, top: sy, fontSize: sfs };
    const e = abs('strike h2', r, w, pos); e.style.color = 'var(--ink)';
    const sl = el('i', 'sl', e); css(sl, { top: sfs * .62 });
    e._sl = sl; x += sfs * (w.length + 1.6);
    return e;
  });
  const on = [Q(13, 0), Q(13, 3), Q(13, 6)], cut = [Q(13, 8), Q(13, 11), Q(13, 14)];
  s.update = t => {
    rise(eye, t, Q(12, 0), .45);
    reveal(a, t, Q(12, 0), .8); reveal(b, t, Q(12, 8), .8); grow(rule, t, Q(12, 11), .5);
    rise(lead, t, Q(13, 0), .45);
    items.forEach((e, i) => { rise(e, t, on[i], .45); grow(e._sl, t, cut[i], .28); e.style.color = t >= cut[i] + .1 ? 'var(--muted)' : 'var(--ink)'; });
  };
}

// =====================================================================
// 07  开源  [Q14, Q15.5)   音乐在这里接进尾段，换一段新画面
// =====================================================================
const TREE = Object.entries(D.subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, pv(9, 8));
{
  const s = scene(Q(14), Q(15, 8)), r = s.root;
  label(Q(14), '06 / OPEN SOURCE', 'FIG.07 仓库 / REPO');
  const lx = M, ty = pv(196, 290);
  const eye = eyebrow(r, '<b>06</b> / 开源', { left: lx, top: ty });
  const hl = T('openHead').split('<br>');
  const hs = hl.map((h, i) => line(r, h, 'h1', { left: lx - 4, top: ty + 44 + i * pv(98, 90), fontSize: pv(84, 76) }));
  const by = ty + 44 + hl.length * pv(98, 90) + 30;
  const rule = abs('rule', r, '', { left: lx, top: by, width: 120 });
  const sub = abs('body', r, C.copy.openSub, { left: lx, top: by + 30, fontSize: pv(34, 36), color: 'var(--ink)' });
  const gh = abs('mono', r, '→ ' + C.github, { left: lx, top: by + pv(96, 100), fontSize: pv(22, 24), color: 'var(--ink)' });
  // 目录树（真实目录名 + 文件数）
  const tx = pv(1176, M), tyy = pv(232, by + 190), tfs = pv(22, 25), trh = pv(46, 52);
  const tree = abs('tree', r, '', { left: tx, top: tyy, fontSize: tfs });
  const rowsT = [['HENU-Final-Review/', '']].concat(TREE.map(([n, c]) => [`├── ${half(n)}/`, String(c)])).concat([['├── …', ''], ['└── 你的课/', '+']]);
  const trs = rowsT.map(([a, c], i) => {
    const e = abs('tr', tree, '', { top: i * trh });
    const last = i === rowsT.length - 1;
    e.innerHTML = `<span style="${i === 0 ? 'font-weight:500;' : ''}${last ? 'color:var(--orange-text);' : ''}">${a}</span>`;
    const cc = abs('tc', e, c, { left: pv(500, 640), top: 0 });
    if (last) { cc.style.color = 'var(--orange)'; cc.style.fontWeight = 500; }
    return e;
  });
  s.update = t => {
    rise(eye, t, Q(14, 0), .45);
    hs.forEach((h, i) => reveal(h, t, Q(14, 0) + i * .12, .75));
    grow(rule, t, Q(14, 6), .5); rise(sub, t, Q(14, 8), .5); rise(gh, t, Q(14, 11), .5);
    trs.forEach((e, i) => rise(e, t, i === trs.length - 1 ? Q(14, 14) : Q(14, 0) + .05 + i * S16 * .6, .4, 10));
  };
}

// =====================================================================
// 08  其他功能（可拆）[Q15.5, Q17)  features=false 时同一段换成「资料最多的几门课」
// =====================================================================
if (C.features) {
  const s = scene(Q(15, 8), Q(17)), r = s.root;
  label(Q(15, 8), '07 / MORE', 'FIG.08 功能 / MODULES');
  const lx = M, ty = pv(196, 290);
  const eye = eyebrow(r, '<b>07</b> / 还有', { left: lx, top: ty });
  const head = line(r, C.copy.featHead, 'h1', { left: lx - 4, top: ty + 44, fontSize: 72 });
  const n = C.copy.feats.length, gap = 32;
  const bw = pv((W - 2 * M - (n - 1) * gap) / n, (W - 2 * M - gap) / 2), bh = bw * 2 / 3;
  const by0 = ty + 44 + pv(130, 140);
  const slots = [Q(15, 8), Q(15, 11), Q(15, 14), Q(16, 0)];
  const boards = C.copy.feats.map(([k, ti, de], i) => {
    const bx = pv(lx + i * (bw + gap), lx + (i % 2) * (bw + gap)), byy = pv(by0, by0 + Math.floor(i / 2) * (bh + 190));
    const b = abs('board', r, '', { left: bx, top: byy, width: bw, height: bh });
    abs('fig', b, `FIG.0${i + 1}`, { left: 14, top: 10, fontSize: pv(14, 16) });
    const sv = artSvg(b, k, bw, bh, { left: 0, top: 0 });
    const tt = abs('h2', r, ti, { left: bx, top: byy + bh + 22, fontSize: pv(40, 44) });
    const dd = abs('body', r, de, { left: bx, top: byy + bh + pv(80, 88), fontSize: pv(26, 30) });
    return { b, sv, tt, dd };
  });
  s.update = t => {
    rise(eye, t, Q(15, 8), .45); reveal(head, t, Q(15, 8), .7);
    boards.forEach((o, i) => { rise(o.b, t, slots[i], .5, 24); drawArt(o.sv, t, slots[i] + .05, 1.0); rise(o.tt, t, slots[i] + .1, .45); rise(o.dd, t, slots[i] + .16, .45); });
  };
} else {
  const s = scene(Q(15, 8), Q(17)), r = s.root;
  label(Q(15, 8), '07 / TOP', 'FIG.08 排行 / RANK');
  const lx = M, ty = pv(196, 290);
  const eye = eyebrow(r, '<b>07</b> / 排行', { left: lx, top: ty });
  const head = line(r, C.copy.rankHead, 'h1', { left: lx - 4, top: ty + 44, fontSize: pv(72, 80) });
  const top = Object.entries(D.subjectCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = top[0][1], y0 = ty + 44 + pv(150, 170), rh = pv(104, 150), nw = pv(360, 0), bwMax = pv(W - 2 * M - 360 - 120, W - 2 * M - 120);
  const slots = [Q(15, 8), Q(15, 11), Q(15, 14), Q(16, 0), Q(16, 3)];
  const rows = top.map(([nm, c], i) => {
    const nmE = abs('h2', r, nm, { left: lx, top: y0 + i * rh, fontSize: pv(38, 42) });
    const bar = abs('', r, '', { left: lx + nw, top: y0 + i * rh + pv(14, 64), height: pv(26, 22), width: bwMax * c / max, background: i === 0 ? 'var(--orange)' : 'var(--ink)', transformOrigin: 'left' });
    const cE = abs('num', r, String(c), { left: lx + nw + bwMax * c / max + 18, top: y0 + i * rh + pv(4, 52), fontSize: 44 });
    abs('hair', r, '', { left: lx, top: y0 + i * rh + rh - pv(20, 24), width: W - 2 * M });
    return { nmE, bar, cE };
  });
  const note = abs('mono', r, C.copy.rankNote + ' · 单位：份', { left: lx, top: y0 + 5 * rh + 6, fontSize: pv(18, 20) });
  s.update = t => {
    rise(eye, t, Q(15, 8), .45); reveal(head, t, Q(15, 8), .7);
    rows.forEach((o, i) => { rise(o.nmE, t, slots[i], .45); grow(o.bar, t, slots[i] + .05, .6); rise(o.cE, t, slots[i] + .3, .4); });
    rise(note, t, Q(16, 8), .45);
  };
}

// =====================================================================
// 09  结尾  [Q17, 结束]  网址 + 二维码；二维码从 Q(17,8) 起一直完整显示
// =====================================================================
{
  const s = scene(Q(17), DUR + 1, { still: true }), r = s.root;
  label(Q(17), 'KEEP IN TOUCH', '');
  const lx = M, ty = pv(250, 290);
  const eye = eyebrow(r, 'HENU KIT · <b>LIBRARY</b>', { left: lx, top: ty });
  const hfs = pv(112, 116);
  const hs = (V ? T('name').split('<br>') : [C.copy.name]).map((h, i) => line(r, h, 'h1', { left: lx - 4, top: ty + 44 + i * hfs * 1.12, fontSize: hfs }));
  const hy = ty + 44 + hs.length * hfs * 1.12;
  const e2 = abs('h2', r, T('endHead').replace('<br>', ''), { left: lx, top: hy + 24, fontSize: pv(46, 48), color: 'var(--muted)' });
  const uy = hy + pv(110, 120);
  const ufs = NO_QR ? pv(80, 56) : pv(104, 78);
  const arrow = abs('num', r, '→', { left: lx, top: uy, fontSize: ufs, color: 'var(--orange)' });
  const url = abs('num', r, C.url, { left: lx + ufs * 1.2, top: uy, fontSize: ufs });
  const urule = abs('hair', r, '', { left: lx, top: uy + ufs * 1.08, width: pv(1000, W - 2 * M), background: 'var(--ink)' });
  const facts = abs('mono', r, T('endFacts'), { left: lx, top: uy + ufs * 1.08 + 28, fontSize: pv(22, 24), color: 'var(--ink)', lineHeight: 1.7 });
  // 二维码（noQr 模式下替换为书脊线稿画板，规避抖音外链/二维码限流）
  const qs = pv(470, 440), qx = pv(W - M - 470, (W - 440) / 2), qy = pv(250, uy + 270);
  let qb, qcap, qfig;
  if (NO_QR) {
    const qh = Math.round(qs * 2 / 3);
    qb = abs('board', r, '', { left: qx, top: qy, width: qs, height: qh, background: 'var(--paper)' });
    qb.innerHTML = `<svg viewBox="0 0 240 160" width="${qs}" height="${qh}" fill="none" stroke="#161513" stroke-opacity=".68" style="position:absolute;left:0;top:0">${ART.library}</svg>`;
    qb.querySelectorAll('svg *').forEach(e => e.setAttribute('vector-effect', 'non-scaling-stroke'));
    qcap = abs('mono', r, C.copy.scan, { left: qx, top: qy + qh + 22, fontSize: pv(19, 24), color: 'var(--orange-text)', fontWeight: 600 });
    qfig = abs('fig', r, 'FIG.09 入口 / ACCESS', { left: qx, top: qy - pv(30, 34), fontSize: pv(15, 18) });
  } else {
    qb = abs('qrbox', r, '', { left: qx, top: qy, width: qs, height: qs });
    const qi = el('img', '', qb); qi.src = 'assets/img/qr_library.png'; css(qi, { left: qs * .09, top: qs * .09, width: qs * .82, height: qs * .82 });
    qcap = abs('mono', r, C.copy.scan, { left: qx, top: qy + qs + 16, fontSize: pv(19, 22), color: 'var(--ink)' });
    qfig = abs('fig', r, 'FIG.09 二维码 / SCAN', { left: qx, top: qy - pv(30, 34), fontSize: pv(15, 18) });
  }
  // 页脚：免责 + 音乐署名
  const fy = pv(BOTY + 22, qy + qs + 76);
  const foot = abs('mono', r, C.footer, { left: lx, top: fy, fontSize: pv(17, 20), color: 'var(--ink)' });
  const m = C.music;
  const credit = abs('mono', r, `Music: “${m.title}” by ${m.artist} · ${m.license} · ${m.source} · 有剪辑`, V ? { left: lx, top: fy + 38, fontSize: 16 } : { right: M + 40, top: fy, fontSize: 15 });
  s.update = t => {
    rise(eye, t, Q(17, 0), .45);
    hs.forEach((h, i) => reveal(h, t, Q(17, 0) + i * .14, .9));
    rise(e2, t, Q(17, 3), .5);
    rise(arrow, t, Q(17, 6), .5, 14); rise(url, t, Q(17, 6) + .05, .5, 14); grow(urule, t, Q(17, 8), .6);
    rise(qb, t, Q(17, 8), .45, 14); rise(qfig, t, Q(17, 8), .45); rise(qcap, t, Q(17, 11), .45);
    rise(facts, t, Q(18, 0), .5);
    rise(foot, t, Q(18, 8), .5); rise(credit, t, Q(18, 8) + .1, .5);
  };
}

// ---------- 骨架每帧更新 ----------
function chromeAt(t, outT) {
  // 前三小节（群聊）不出品牌字，左上角写时间；第 3 小节品牌出场
  reveal(CH.logo, t, Q(3, 0), .9);
  htm(CH.time, '周三 · 晚上');
  CH.time.style.opacity = 1 - prog(t, Q(3) - .2, Q(3));
  let lab = LABELS[0];
  for (const l of LABELS) if (t >= l[0]) lab = l;
  htm(CH.sec, lab[1]); htm(CH.fig, lab[2]);
  const lp = lab[0] <= 0 ? 1 : eOut(prog(t, lab[0], lab[0] + .3));
  CH.sec.style.opacity = lp; CH.fig.style.opacity = lp;
  CH.prog.style.transform = `scaleX(${clamp(outT / (OUT_DUR - .3))})`;
}

// ---------- 渲染一帧 ----------
function renderAt(outT) {
  outT = clamp(outT, 0, OUT_DUR - 1e-4);
  const t = clamp(mapPaceTime(outT), 0, DUR - 1e-4);
  for (const s of scenes) {
    const on = t >= s.t0 && t < s.t1;
    show(s.root, on);
    if (!on) continue;
    // 关闭全场景 1.2% 微缩放：避免中文排版与 1px 网格在亚像素重采样时出现字幕抖动
    s.root.style.transform = 'none';
    s.update(t);
  }
  chromeAt(t, outT);
  return outT;
}
window.renderAt = renderAt;
window.HK_Q = Q;
window.HK_OUT_DUR = OUT_DUR;

// ---------- 启动 ----------
async function ready() {
  await Promise.all([
    document.fonts.load('700 100px "Space Grotesk"'), document.fonts.load('400 100px "Space Grotesk"'),
    document.fonts.load('400 20px "IBM Plex Mono"'), document.fonts.load('500 20px "IBM Plex Mono"'),
  ]).catch(() => {});
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  await document.fonts.ready;
  renderAt(Q_.has('t') ? parseFloat(Q_.get('t')) : 0);
  window.HK_READY = true;
}
ready();

if (!OFFLINE) {
  const audio = document.getElementById('music'); audio.src = C.audio;
  const seek = document.getElementById('seek'), clock = document.getElementById('clock'), cover = document.getElementById('cover');
  seek.max = OUT_DUR;
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / W, (innerHeight - 44) / H)})`; };
  addEventListener('resize', fit); fit();
  const toggle = () => { cover.style.display = 'none'; audio.paused ? audio.play() : audio.pause(); };
  cover.onclick = toggle; document.getElementById('play').onclick = toggle;
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    if (e.code === 'ArrowRight') audio.currentTime += 2;
    if (e.code === 'ArrowLeft') audio.currentTime -= 2;
  });
  seek.oninput = () => { audio.currentTime = +seek.value; renderAt(+seek.value); };
  const loop = () => { if (window.HK_READY && !audio.paused) { renderAt(audio.currentTime); seek.value = audio.currentTime; } clock.textContent = audio.currentTime.toFixed(2); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
})();
