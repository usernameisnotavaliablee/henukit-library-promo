// HENU Kit 资料库宣传片 · 全部可调参数集中在这里（v3）
window.HK_CONFIG = {
  W: 1920, H: 1080, fps: 30,

  // 音乐：Blue Dot Sessions《Wingspan》（CC BY 3.0，来自 Jamendo）。
  // 剪法：原曲 2.935s → 43.91s 接 184.384s → 201.30s（接口在小节线上），总长 57.89s
  audio: 'audio/wingspan_cut.m4a',
  duration: 57.9,
  music: { title: 'Wingspan', artist: 'Blue Dot Sessions', license: 'CC BY 3.0', source: 'Jamendo' },

  // 节奏网格：82 BPM，一小节 2.927s，16 分音符 0.183s。第 0 小节从 0.010s 开始。
  // 这首曲子是切分节奏，每小节最重的位置在第 0、3、6、8、11、14 个十六分音符上
  t0: 0.010,
  bar: 2.927,

  // 竖版 1080×1920（也可以用 index.html?portrait=1 预览、render.py --portrait 渲染）
  portrait: false,

  // 节奏模式：'original'（57.9s 原版）或 '30s'（30.4s 短视频紧凑版；也可用 ?pace=30s 或 --pace 30s）
  pace: 'original',
  pace30s: {
    duration: 30.4,
    // 按原版小节边界 Q(bar) = 0.010 + bar * 2.927 分段提速，保留高潮段呼吸感
    segments: [
      [0.0,   0.010],   // 01a 群聊爆闪
      [2.4,   5.864],   // 01b 每到期末，群里都是这几句
      [3.8,   8.791],   // 02  河大期末复习资料库 + 书脊
      [6.6,  14.645],   // 03a 50 个科目
      [8.4,  17.572],   // 03b 760 多个文件
      [10.2, 20.499],   // 04  期末复习，先找真题（5 卡）
      [13.4, 26.353],   // 05  网页搜课下载极速演示
      [17.8, 35.134],   // 06  全部免费。不卖资料。三连划掉（保留重击呼吸）
      [21.8, 40.988],   // 07  GitHub 开源
      [24.4, 45.378],   // 08  HENU Kit 还有四大功能
      [27.2, 49.769],   // 09  利落收尾
      [30.4, 57.890],
    ],
  },

  // 抖音防限流无码模式（去二维码与裸域名，改用书脊线稿 + 主页简介/私信引导；也可用 ?noqr=1 或 --no-qr）
  noQr: false,
  noQrCopy: {
    url: '主页简介 · 私信「资料」',
    github: 'GitHub 开源：HENU-Final-Review',
    step0: '打开 HENU Kit 资料库',
    browserUrl: 'HENU Kit 资料库',
    scan: '入口见主页简介 / 私信发「资料」',
  },

  // 「对了，HENU Kit 里还有」其他功能模块（第 15–17 小节）。
  // false = 拆掉，同一段换成「资料最多的几门课」，时长不变
  features: true,

  // 宣传口径（用户给的口径；仓库实际 55 个科目目录 / 约 690 个资料文件，网站显示 599 份）
  stats: { subjects: 50, files: 760 },
  url: 'henukit.cn/library',
  github: 'github.com/jry21223/HENU-Final-Review',
  footer: '学生自主运营 · 非河南大学官方项目',

  copy: {
    // 01 群聊
    chatTitle: '期末复习群',
    chat: [
      ['A', '有没有人有高数往年题？', '23:41'],
      ['B', '+1', '23:41'],
      ['C', '同求', '23:42'],
      ['D', '群文件那个链接挂了', '23:43'],
      ['E', '去年的笔记谁还有？', '23:45'],
      ['B', '我也在找', '23:46'],
      ['F', '有的话私我，可以给钱', '23:46'],
      ['G', '+1', '23:47'],
    ],
    chatCap: '每到期末，<br>群里都是这几句。',

    // 02 资料库是什么
    name: '河大期末复习资料库',
    nameSub: '河大同学自己整理的期末资料，<br>按课程放在一个网站上。',

    // 03 有多少
    subjUnit: '个科目',
    subjSub: '高数、大物、Java，到古代文学，都有',
    filesUnit: '多个文件',
    filesSub: '大家还在陆续往里补',

    // 04 有什么
    typesHead: '期末复习，先找真题。',
    typesSub: '往年真题、回忆版、个人笔记、复习讲义、题库，<br>都按课程放好了。',
    typeNote: '回忆版：考完的同学凭记忆写下来的题',

    // 05 怎么用
    howHead: '打开网页，搜课程，点下载。',
    steps: ['打开 henukit.cn/library', '搜你的课', '选类型', '点开资料，点「下载资料」'],
    howFoot: '线上可以直接下载。',

    // 06 免费
    freeBig: '全部免费。',
    noSell: '不卖资料。',
    strikes: ['进群', '转发集赞', '私聊求人'],
    strikeLead: '也不用',

    // 07 开源
    openHead: '资料在 GitHub 上开源，<br>缺的课，欢迎补上。',
    openSub: '网站上也能投稿，审核后公开。',

    // 08 其他功能（可拆）
    featHead: '对了，HENU Kit 里还有',
    feats: [
      ['practice', '刷题', '按章节刷，难题能收藏'],
      ['food', '美食榜', '好吃难吃，排个榜'],
      ['campus', '校园互助', '发单、留言、换东西'],
      ['career', '求职', '校招岗位帮你盯着'],
    ],
    rankHead: '资料最多的几门课',
    rankNote: '按 GitHub 仓库里的文件数，2026 年 12 月',

    // 09 结尾
    endHead: '期末前，先收藏一下。',
    endFacts: '50 个科目、760 多个文件，全部免费，不卖资料。',
    scan: '扫码直接打开',
  },

  // 竖版断行
  copyV: {
    chatCap: '每到期末，<br>群里都是这几句。',
    name: '河大期末<br>复习资料库',
    typesHead: '期末复习，<br>先找真题。',
    typesSub: '往年真题、回忆版、个人笔记、<br>复习讲义、题库，都按课程放好了。',
    howHead: '打开网页，<br>搜课程，点下载。',
    openHead: '资料在 GitHub 上开源，<br>缺的课，<br>欢迎补上。',
    endHead: '期末前，<br>先收藏一下。',
    endFacts: '50 个科目、760 多个文件，<br>全部免费，不卖资料。',
  },
};
