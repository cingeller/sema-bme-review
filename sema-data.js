(() => {
  "use strict";

  const STUDY_KEY = "sema.study.dec06.v1";
  const TASK_STATUS_KEY = "sema.ui.taskStatus.v1";
  const MOTION_KEY = "sema.ui.reducedMotion";
  const LAST_ROUTE_KEY = "sema.ui.lastRoute";
  const ATTIRE_KEY = "sema.ui.attireStage";
  const ATELIER_KEY = "sema.ui.atelier.v1";

  const SCRIPT_ROOT = (() => {
    try {
      const cs = document.currentScript;
      if (cs && cs.src) return new URL("./", cs.src).href;
    } catch {}
    return "";
  })();

  const ATELIER_CONFIG = {
    characters: {
      thorns: { key: "thorns", label: "棘刺 · THORNS", name: "棘刺", skins: ["formal", "strap", "indigo"] },
    },
    attires: {
      formal: { key: "formal", character: "thorns", label: "I 溯海长袍", shortLabel: "I 溯海长袍", tag: "STAGE I · 溯海长袍", rel: "sema-atlas/home-scholar-e2.png?v=9" },
      strap: { key: "strap", character: "thorns", label: "II 碎影潮服", shortLabel: "II 碎影潮服", tag: "STAGE II · 碎影潮服", rel: "sema-atlas/home-scholar-ark.png?v=6" },
      indigo: { key: "indigo", character: "thorns", label: "III 栖渊圣咏", shortLabel: "III 栖渊圣咏", tag: "STAGE III · 栖渊圣咏", rel: "sema-atlas/home-scholar-stage3.png?v=8" },
    },
    siteThemes: {
      "saints-travels": { key: "saints-travels", label: "众生行记" },
    },
    backgrounds: {
      "flat-editorial": { key: "flat-editorial", label: "圣堂雾白纸基", rel: "sema-atlas/home-flat-bg.jpg" },
    },
  };

  function getAtelierState() {
    const siteTheme = "saints-travels";
    let character = "thorns";
    let attire = "strap";
    let stageBg = "strap";
    const bg = "flat-editorial";
    let poseMode = "standard";
    try {
      const legacy = localStorage.getItem(ATTIRE_KEY);
      if (ATELIER_CONFIG.attires[legacy]) {
        attire = legacy;
        stageBg = legacy;
      }
      const raw = JSON.parse(localStorage.getItem(ATELIER_KEY) || "null");
      if (raw && typeof raw === "object") {
        if (ATELIER_CONFIG.characters[raw.character]) character = raw.character;
        if (ATELIER_CONFIG.attires[raw.attire]) attire = raw.attire;
        stageBg = ATELIER_CONFIG.attires[raw.stageBg] ? raw.stageBg : attire;
        if (["standard", "resonate", "reduce"].includes(raw.poseMode)) poseMode = raw.poseMode;
      }
    } catch {}
    const charCfg = ATELIER_CONFIG.characters[character] || ATELIER_CONFIG.characters.thorns;
    const attCfg = ATELIER_CONFIG.attires[attire] || ATELIER_CONFIG.attires.strap;
    const bgCfg = ATELIER_CONFIG.backgrounds["flat-editorial"];
    return {
      siteTheme,
      siteThemeLabel: ATELIER_CONFIG.siteThemes[siteTheme].label,
      character: charCfg.key,
      characterName: charCfg.name,
      characterLabel: charCfg.label,
      attire: attCfg.key,
      stageBg,
      attireLabel: attCfg.label,
      attireShort: attCfg.shortLabel,
      attireTag: attCfg.tag,
      attireRel: attCfg.rel,
      attireSrc: SCRIPT_ROOT ? SCRIPT_ROOT + attCfg.rel : attCfg.rel,
      bg: bgCfg.key,
      bgLabel: bgCfg.label,
      bgRel: bgCfg.rel,
      bgSrc: SCRIPT_ROOT ? SCRIPT_ROOT + bgCfg.rel : bgCfg.rel,
      poseMode,
    };
  }

  function setAtelierState(patch) {
    const cur = getAtelierState();
    const nextCharacter = patch && ATELIER_CONFIG.characters[patch.character] ? patch.character : cur.character;
    const nextAttire = patch && ATELIER_CONFIG.attires[patch.attire] ? patch.attire : cur.attire;
    const nextStageBg = patch && ATELIER_CONFIG.attires[patch.stageBg]
      ? patch.stageBg
      : (patch && patch.attire && !patch.stageBg ? nextAttire : cur.stageBg);
    const next = {
      siteTheme: "saints-travels",
      character: nextCharacter,
      bg: "flat-editorial",
      attire: nextAttire,
      stageBg: nextStageBg,
      poseMode: patch && ["standard", "resonate", "reduce"].includes(patch.poseMode) ? patch.poseMode : cur.poseMode,
    };
    try {
      localStorage.setItem(ATTIRE_KEY, next.attire);
      localStorage.setItem(ATELIER_KEY, JSON.stringify(next));
      if (document.documentElement) {
        document.documentElement.dataset.siteTheme = next.siteTheme;
        document.documentElement.dataset.attire = next.attire;
        document.documentElement.dataset.bgTheme = next.bg;
      }
      window.dispatchEvent(new CustomEvent("sema:atelier-change", { detail: getAtelierState() }));
    } catch {}
    return getAtelierState();
  }

  const COURSES = [
    {
      code: "BME6145",
      shortCode: "6145",
      name: "应用人工智能",
      enName: "Applied AI in BME",
      examDate: "2026-12-14",
      status: "主攻",
      statusKind: "active",
      entryHref: "map-6145.html?course=BME6145",
      legacyHref: "map-6145.html?course=BME6145",
      landmarkTheme: "数据观测塔 · 矩阵碎片 · 网络轴",
    },
    {
      code: "BME6111",
      shortCode: "6111",
      name: "生物医学仪器",
      enName: "Biomedical Instrumentation",
      examDate: "2026-12-15",
      examStart: "16:00",
      status: "备考",
      statusKind: "upcoming",
      entryHref: "map-6145.html?course=BME6111",
      legacyHref: "map-6145.html?course=BME6111",
      cheatSheetHref: "exam-sheets/bme6111.html",
      landmarkTheme: "测量仪器 · 信号塔 · 波形刻度",
    },
    {
      code: "BME6101",
      shortCode: "6101",
      name: "医疗器械制造",
      enName: "Medical Device Mfg",
      examDate: "2026-12-18",
      status: "备考",
      statusKind: "upcoming",
      entryHref: "map-6145.html?course=BME6101",
      legacyHref: "map-6145.html?course=BME6101",
      cheatSheetHref: "exam-sheets/bme6101.html",
      landmarkTheme: "工业遗迹 · 材料剖面 · 装配轴",
    },
    {
      code: "BME5110",
      shortCode: "5110",
      name: "生物医学工程设计",
      enName: "Biomedical Design",
      examDate: "2026-12-19",
      status: "打底",
      statusKind: "upcoming",
      entryHref: "map-6145.html?course=BME5110",
      legacyHref: "map-6145.html?course=BME5110",
      landmarkTheme: "工程蓝图 · 原型空间 · 结构标注",
    },
    {
      code: "BME6123",
      shortCode: "6123",
      name: "柔性电子",
      enName: "Flexible Electronics",
      examDate: "2026-12-08",
      status: "已归档",
      statusKind: "archived",
      entryHref: "map-6145.html?course=BME6123",
      legacyHref: "map-6145.html?course=BME6123",
      landmarkTheme: "薄膜 · 叶脉 · 柔性电路",
    },
  ];

  const BME6145_CHAPTERS = [
    {
      id: "c1",
      code: "CH01",
      title: "01｜读懂考试用语与最基本的数学",
      shortTitle: "考试用语与数学基础",
      href: "6145/chapter-01.html",
      bookRange: "p1–28",
      slides: ["LN01 (p1–63)"],
      hw: [],
      note: "已接入八章目录与 LN01 映射；p1–9 导言与 p10–28 正文。",
    },
    {
      id: "c2",
      code: "CH02",
      title: "02｜神经网络：从小数乘法到一层一层计算",
      shortTitle: "神经网络与反传",
      href: "6145/chapter-02.html",
      bookRange: "p29–41",
      slides: ["LN02 (p1–53)"],
      hw: ["hw1q1"],
      note: "包含 Tutorial 1 MLP 实验对照、HW1 Q1 与课堂照片 243–261。",
    },
    {
      id: "c3",
      code: "CH03",
      title: "03｜CNN、YOLO 与医学影像怎样读",
      shortTitle: "CNN 与医学影像",
      href: "6145/chapter-03.html",
      bookRange: "p42–51",
      slides: ["LN03 (p1–58)"],
      hw: [],
      note: "卷积核尺寸、池化计算与 Tutorial 1 CNN 对照。",
    },
    {
      id: "c4",
      code: "CH04",
      title: "04｜模糊逻辑：从体温读数到一条输出",
      shortTitle: "模糊逻辑 · P58 起",
      href: "6145/chapter-04.html",
      bookRange: "p52–77",
      slides: ["LN04 (p1–50)", "LN05 (p1–50)"],
      hw: ["hw1q2"],
      isPriority: true,
      note: "P58 起，重点练 P62–70 的规则匹配和解模糊。",
    },
    {
      id: "c5",
      code: "CH05",
      title: "05｜模拟退火：路线变长为什么还有机会接受",
      shortTitle: "模拟退火 · 手算",
      href: "6145/chapter-05.html",
      bookRange: "p78–95",
      slides: ["LN06 (p1–65)", "LN07 (p1–54)"],
      hw: ["hw1q3"],
      note: "包含 Metropolis 接受准则、Rastrigin / Himmelblau 冷却与 HW1 Q3。",
    },
    {
      id: "c6",
      code: "CH06",
      title: "06｜遗传算法：怎样从两个路线得到一个合法新路线",
      shortTitle: "遗传算法 · 手算",
      href: "6145/chapter-06.html",
      bookRange: "p96–110",
      slides: ["LN08 (p1–58)", "LN09 (p1–51)"],
      hw: ["hw2q1"],
      note: "锦标赛选择、OX 顺序交叉、交换变异、HW2 Q1 与 Tutorial 4。",
    },
    {
      id: "c7",
      code: "CH07",
      title: "07｜群体智能：蚂蚁、粒子和蜜蜂分别怎么算",
      shortTitle: "ABC 两轮优先",
      href: "6145/chapter-07.html",
      bookRange: "p111–137",
      slides: ["LN10 (p1–73)", "LN11 (p1–51)"],
      hw: ["hw2q2"],
      note: "群内重点 P123–125 ABC 两轮计算，萤火虫不考。",
    },
    {
      id: "c8",
      code: "CH08",
      title: "08｜综合题：怎样把几种算法放进同一个系统",
      shortTitle: "综合系统与多算法融合",
      href: "6145/chapter-08.html",
      bookRange: "p138–148",
      slides: ["LN12 (p1–64)", "LN12a (p1–68)"],
      hw: [],
      note: "复习医疗场景中的算法组合。群内摘要将性能评价列为不考。",
    },
  ];

  const COURSE_MAPS = {
    BME6145: {
      code: "BME6145",
      theme: "observatory",
      mapVariant: "horizon",
      railMode: "stepped",
      title: "应用人工智能 · 连续章节地图",
      subtitle: "OBSERVATORY AXIS // DATA SPIRE & NEURAL MATRIX",
      landmarkImg: "sema-atlas/map-6145-observatory.jpg",
      watermarks: ["OBSERVATORY", "GLANCE // AI", "SHRINE +Y/-Y", "SWARM NET"],
      letters: ["R", "A", "S", "E"],
      nodeY: [144, 330, 128, 344, 152, 314, 138, 336],
      defaultId: "c4",
      locateLabel: "定位 CH04 · 模糊逻辑",
      exNode: { code: "MT-EX", tag: "期末", title: "考前急救", href: "6145/exam-rescue.html" },
      extraLinks: [
        { label: "闭卷综合自测", href: "6145/practice.html" },
        { label: "HW1 & HW2 题解", href: "6145/HW1%E4%B8%8EHW2%E4%B8%AD%E8%8B%B1%E8%AF%A6%E8%A7%A3.html" },
        { label: "98 张课堂照片", href: "6145/%E9%80%90%E5%8F%A5%E8%AF%BB%E5%8E%9F%E8%AF%BE/%E7%85%A7%E7%89%87.html" },
        { label: "原版书对照", href: "6145/%E9%80%90%E5%8F%A5%E8%AF%BB%E5%8E%9F%E8%AF%BE/book.html" },
        { label: "6145 原件档案", href: "6145/resources.html" },
      ],
      chapters: BME6145_CHAPTERS,
    },
    BME6111: {
      code: "BME6111",
      theme: "telemetry",
      mapVariant: "horizon",
      railMode: "pulse",
      title: "生物医学仪器 · 连续课件地图",
      subtitle: "TELEMETRY TOWER // WAVEFORM & BRIDGE SCALE",
      landmarkImg: "sema-atlas/map-6111-signal.jpg",
      watermarks: ["TELEMETRY", "ECG // CMRR", "BRIDGE +Y/-Y", "ULTRASOUND"],
      letters: ["P", "Q", "R", "S"],
      nodeY: [138, 334, 168, 304, 124, 342, 160, 316, 140],
      defaultId: "n07",
      locateLabel: "定位 Note 07 · 电桥",
      exNode: { code: "MT-EX", tag: "期末", title: "考前急救", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/exam-rescue.html" },
      extraLinks: [
        { label: "选择与判断自测", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E9%80%89%E6%8B%A9%E4%B8%8E%E5%88%A4%E6%96%AD%E8%87%AA%E6%B5%8B.html" },
        { label: "考前两面速查 PDF", href: "exam-sheets/bme6111.html" },
        { label: "Tutorial 与综合题", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/Tutorial%E4%B8%8E%E8%AF%BE%E4%BB%B6%E7%BB%BC%E5%90%88%E9%A2%98.html" },
      ],
      chapters: [
        { id: "n00", code: "N00", bookRange: "导引", shortTitle: "课程程序与工具", title: "Note 00 课程程序与工具", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N00.html", slides: ["N00"], hw: [], note: "课程流程、工具与先修导览。" },
        { id: "n01", code: "N01", bookRange: "测量特性", shortTitle: "静动态特性与校准", title: "Note 01 测量仪器与静动态特性", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N01.html", slides: ["N01"], hw: ["Tutorial 01"], note: "精度、分辨率、一阶/二阶系统响应与校准。" },
        { id: "n02", code: "N02", bookRange: "生物电", shortTitle: "生物电与 ECG", title: "Note 02 生物电与 ECG", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N02.html", slides: ["N02"], hw: [], note: "静息/动作电位、心电导联与波形。" },
        { id: "n03", code: "N03", bookRange: "放大器", shortTitle: "CMRR 与 DRL 电路", title: "Note 03 生物电放大、CMRR 与 DRL", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N03.html", slides: ["N03"], hw: [], note: "仪表放大器、共模抑制比与右腿驱动。" },
        { id: "n04", code: "N04", bookRange: "滤波", shortTitle: "频谱分析与滤波", title: "Note 04 频谱与滤波", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N04.html", slides: ["N04"], hw: [], note: "低通/高通/带阻陷波滤波与噪声抑制。" },
        { id: "n05", code: "N05", bookRange: "电极", shortTitle: "电极、EEG 与 ECoG", title: "Note 05 电极、EEG 与 ECoG", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N05.html", slides: ["N05"], hw: [], note: "半电池电位、极化与脑电采集。" },
        { id: "n06", code: "N06", bookRange: "ADC", shortTitle: "采样、混叠与量化", title: "Note 06 采样、混叠与量化", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N06.html", slides: ["N06"], hw: ["Tutorial 04"], note: "Nyquist 采样定理、混叠频率与量化误差。" },
        { id: "n07", code: "N07", bookRange: "重点", shortTitle: "血压与应变电桥", title: "Note 07 血压方法与应变电桥", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N07.html", slides: ["N07"], hw: ["Tutorial 04"], isPriority: true, note: "Wheatstone 电桥平衡与灵敏度计算重点。" },
        { id: "n08", code: "N08", bookRange: "声学", shortTitle: "血流、稀释与超声", title: "Note 08 血流、稀释与超声", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/N08.html", slides: ["N08"], hw: [], note: "指示剂稀释法、多普勒频移与超声成像。" },
      ],
    },
    BME6101: {
      code: "BME6101",
      theme: "mechanics",
      mapVariant: "arena",
      railMode: "caliper",
      title: "医疗器械制造 · 连续课件地图",
      subtitle: "INDUSTRIAL RELICS // BIOMATERIAL & CNC AXIS",
      landmarkImg: "sema-atlas/map-6101-relics.jpg",
      watermarks: ["MECHANICS", "ASHBY // CNC", "FOURIER +Y/-Y", "BIO-FAB"],
      letters: ["M", "C", "F", "X"],
      nodeY: [158, 294, 130, 344, 166, 308, 128, 338, 146, 320, 152],
      defaultId: "l08",
      locateLabel: "定位 L08 · 机加工",
      exNode: { code: "MT-EX", tag: "综合", title: "综合题中英详解", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E7%BB%BC%E5%90%88%E9%A2%98%E4%B8%AD%E8%8B%B1%E8%AF%A6%E8%A7%A3.html" },
      extraLinks: [
        { label: "考前两面速查 PDF", href: "exam-sheets/bme6101.html" },
        { label: "作业 1/2/3 与补充", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E4%BD%9C%E4%B8%9A123%E4%B8%8E%E8%80%81%E5%B8%88%E8%A1%A5%E5%85%85%E8%B5%84%E6%96%99.html" },
      ],
      chapters: [
        { id: "l01", code: "L01", bookRange: "力学", shortTitle: "应力应变基础", title: "L01 医疗器件与基本应力应变", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L01.html", slides: ["L01"], hw: [], note: "杨氏模量、屈服强度与器件失效模式。" },
        { id: "l02", code: "L02", bookRange: "流体", shortTitle: "泊松比与黏度流动", title: "L02 泊松比、黏度与流动", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L02.html", slides: ["L02"], hw: [], note: "牛顿/非牛顿流体黏度、雷诺数与管流。" },
        { id: "l03", code: "L03", bookRange: "材料", shortTitle: "生物材料、聚/陶瓷", title: "L03 生物材料、聚合物与陶瓷", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L03.html", slides: ["L03"], hw: [], note: "高分子玻璃化转变与生物陶瓷力学。" },
        { id: "l04i", code: "L04I", bookRange: "选材", shortTitle: "Ashby 图与磨损", title: "L04I 材料选择、Ashby 图、磨损与降解", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L04I.html", slides: ["L04I"], hw: [], note: "选材保留。MATLAB 入门视频不考。" },
        { id: "l05", code: "L05", bookRange: "金属", shortTitle: "金属成形与切削", title: "L05 金属成形、切削与连接", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L05.html", slides: ["L05"], hw: [], note: "锻造、铸造、焊接与热处理工艺。" },
        { id: "l07", code: "L07", bookRange: "聚合物", shortTitle: "注塑与吹塑成型", title: "L07 聚合物成型、注塑与吹塑", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L07.html", slides: ["L07"], hw: [], note: "挤出、注塑、吹塑与导管加工。" },
        { id: "l08", code: "L08", bookRange: "加工", shortTitle: "可制造性与机加工", title: "L08 可制造性与机加工", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L08.html", slides: ["L08"], hw: [], isPriority: true, note: "录音 2:21:42 · 植入物机加工，重做 Pset 2。" },
        { id: "l09iii", code: "L09", bookRange: "信号/成像", shortTitle: "成像视频·不考", title: "L09I–IV 成像视频 · 本次不考", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L09III.html", slides: ["L09I–IV"], hw: [], note: "按本次复习范围保留备查。" },
        { id: "l10", code: "L10", bookRange: "CNC", shortTitle: "CNC 与过程优化", title: "L10 CNC 与过程优化", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L10.html", slides: ["L10"], hw: [], note: "G 代码路径与切削参数优化。" },
        { id: "l11", code: "L11", bookRange: "支架", shortTitle: "逆向工程与支架", title: "L11 逆向工程和支架设计", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L11.html", slides: ["L11"], hw: [], isPriority: true, note: "录音 2:21:46 · 3D 打印支架，重做 Pset 3。" },
        { id: "l12", code: "L12", bookRange: "微纳", shortTitle: "电纺与激光加工", title: "L12 电纺与激光加工", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L12.html", slides: ["L12"], hw: [], isPriority: true, note: "录音 2:21:54 · 植入物激光烧结。" },
      ],
    },
    BME6123: {
      code: "BME6123",
      theme: "flex",
      mapVariant: "horizon",
      railMode: "serpentine",
      title: "柔性电子 · 连续课件地图 (在线可读)",
      subtitle: "FLEXIBLE MEMBRANE // SERPENTINE & BIO-INTERFACE",
      landmarkImg: "sema-atlas/map-6123-flex.jpg",
      watermarks: ["MEMBRANE", "SERPENTINE", "BIO-INTERFACE", "TRANSIENT"],
      letters: ["F", "L", "E", "X"],
      nodeY: [132, 304, 152, 336, 126, 302, 158, 340, 134, 316],
      defaultId: "l03",
      locateLabel: "章节定位 · BME6123",
      exNode: { code: "MT-EX", tag: "简答", title: "期末简答 10 题", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/short-answers.html" },
      extraLinks: [
        { label: "跨讲混合练习", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/cross.html" },
        { label: "老师复习重点", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/teacher-review-answers.html" },
        { label: "模拟卷与答案", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/mock-exam.html" },
      ],
      chapters: [
        { id: "l01", code: "L01", bookRange: "第 1 讲", shortTitle: "导论与生物界面", title: "第 1 讲 · 课程导论与生物界面", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L01.html", slides: ["L01"], hw: [], note: "组织力学失配与柔性电子界面概念。" },
        { id: "l02", code: "L02", bookRange: "第 2 讲", shortTitle: "固态电子与掺杂", title: "第 2 讲 · 固态电子与材料基础", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L02.html", slides: ["L02"], hw: [], note: "能带、n/p 型掺杂与载流子传输。" },
        { id: "l03", code: "L03", bookRange: "第 3 讲", shortTitle: "柔性电子材料", title: "第 3 讲 · 柔性电子材料", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L03.html", slides: ["L03"], hw: [], isPriority: true, note: "导电聚合物、液态金属与可拉伸导体。" },
        { id: "l04", code: "L04", bookRange: "第 4 讲", shortTitle: "贴肤器件与蛇形", title: "第 4 讲 · 贴肤器件与结构力学", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L04.html", slides: ["L04"], hw: [], note: "中性机械面、蛇形互连与屈曲结构。" },
        { id: "l05", code: "L05", bookRange: "第 5 讲", shortTitle: "洁净室与薄膜沉积", title: "第 5 讲 · 洁净室与薄膜沉积", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L05.html", slides: ["L05"], hw: [], note: "PVD、CVD、旋涂与薄膜制备。" },
        { id: "l06", code: "L06", bookRange: "第 6 讲", shortTitle: "刻蚀与微加工", title: "第 6 讲 · 洁净室微加工与转印", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L06.html", slides: ["L06"], hw: [], note: "光刻、干法/湿法刻蚀与转印。" },
        { id: "l07", code: "L07", bookRange: "第 7 讲", shortTitle: "无线供能与读出", title: "第 7 讲 · 无线供能与读出", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L07.html", slides: ["L07"], hw: [], note: "NFC 电感耦合、谐振频率与无源传感。" },
        { id: "l08", code: "L08", bookRange: "第 8 讲", shortTitle: "柔性能源与储能", title: "第 8 讲 · 柔性能源与储能", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L08.html", slides: ["L08"], hw: [], note: "生物燃料电池、摩擦纳米发电机与柔性电池。" },
        { id: "l09", code: "L09", bookRange: "第 9 讲", shortTitle: "仿生感知器件", title: "第 9 讲 · 仿生感知器件", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L09.html", slides: ["L09"], hw: [], note: "电子皮肤、仿生触觉与视听觉传感器。" },
        { id: "l10", code: "L10", bookRange: "第 10 讲", shortTitle: "生物集成与暂态", title: "第 10 讲 · 生物集成与暂态电子", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L10.html", slides: ["L10"], hw: [], note: "可吸收生物电子器件与临床封装。" },
      ],
    },
    BME5110: {
      code: "BME5110",
      theme: "vee",
      mapVariant: "matrix",
      railMode: "vee",
      title: "生物医学工程设计 · 连续课件地图",
      subtitle: "DESIGN CONTROL // PROTOTYPE PAVILION & VERIFICATION",
      landmarkImg: "sema-atlas/map-5110-blueprint.jpg",
      watermarks: ["DESIGN CONTROL", "V&V MATRIX", "IMAGING +Y/-Y", "RISK ISO-14971"],
      letters: ["V", "D", "Q", "R"],
      nodeY: [118, 178, 286, 352, 366, 352, 286, 178, 122, 198],
      defaultId: "l1",
      locateLabel: "定位 L01 · 设计控制",
      exNode: { code: "MT-EX", tag: "习题", title: "32 道复习题", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E5%A4%8D%E4%B9%A032%E9%A2%98.html" },
      extraLinks: [
        { label: "作业 25 题 · 老师答案与详解", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%80%E6%96%B0%E4%BD%9C%E4%B8%9A%E9%80%90%E9%A2%98%E8%AE%B2%E8%A7%A3.html" },
        { label: "必背简答题 28 题", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E5%BF%85%E8%83%8C%E7%AE%80%E7%AD%94%E9%A2%98.html" },
        { label: "期中真题与答案", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/6_BME5110_8122_26_Mid_term_ans.pdf" },
      ],
      chapters: [
        { id: "l1", code: "L01", bookRange: "设计控制", shortTitle: "设计与验证确认", title: "Lecture 1 · 生物医学工程设计与设计控制", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L01.html", slides: ["L1"], hw: [], isPriority: true, note: "FDA 瀑布模型：设计输入、输出、验证 (Verification) 与确认 (Validation)。" },
        { id: "l2", code: "L02", bookRange: "生理", shortTitle: "心血管与 ECG", title: "Lecture 2 · 心血管、流体公式与 ECG", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L02.html", slides: ["L2"], hw: [], note: "Poiseuille 定律、心输出量与血压调节。" },
        { id: "l3", code: "L03", bookRange: "生理", shortTitle: "肾脏、肾单位与血压", title: "Lecture 3 · 肾脏、肾单位与血压", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L03.html", slides: ["L3"], hw: [], note: "GFR、肾小球滤过与 RAAS 调节。" },
        { id: "l4", code: "L04", bookRange: "免疫", shortTitle: "免疫与免疫干预", title: "Lecture 4 · 免疫与免疫干预", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L04.html", slides: ["L4"], hw: [], note: "先天与适应性免疫、生物相容性异物反应。" },
        { id: "l5", code: "L05", bookRange: "分子", shortTitle: "细胞与基因表达", title: "Lecture 5 · 细胞、分子和基因表达", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L05.html", slides: ["L5"], hw: [], note: "中心法则、PCR 与分子诊断靶点。" },
        { id: "l7", code: "L07", bookRange: "诊断", shortTitle: "样本信号与性能", title: "Lecture 7 · 医疗诊断：样本、信号和性能", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L07.html", slides: ["L7"], hw: [], note: "敏感度、特异度、PPV/NPV 与 ROC 曲线。" },
        { id: "l8", code: "L08", bookRange: "影像", shortTitle: "显微、X射线与 CT", title: "Lecture 8 · 显微、X 射线、超声与 CT", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L08.html", slides: ["L8"], hw: [], note: "射线衰减、CT 亨氏单位与超声声阻抗。" },
        { id: "l9", code: "L09", bookRange: "影像", shortTitle: "MRI 与核医学", title: "Lecture 9 · MRI、核医学与功能成像", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L09.html", slides: ["L9"], hw: [], note: "T1/T2 加权成像、PET 与 SPECT。" },
        { id: "l10", code: "L10", bookRange: "质控", shortTitle: "对比剂与质量保证", title: "Lecture 10 · 对比剂、定量图像、质量保证", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L10.html", slides: ["L10"], hw: [], note: "SNR/CNR、造影剂机制与图像质量保证。" },
        { id: "l11", code: "L11", bookRange: "法规", shortTitle: "监管、风险与质量", title: "Lecture 11 · 监管、风险、质量系统", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E9%80%90%E9%A1%B5/L11.html", slides: ["L11"], hw: [], note: "ISO 14971 风险矩阵、FMEA、FDA Class I/II/III。" },
      ],
    },
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function getStudyMemory() {
    const data = readJson(STUDY_KEY, {});
    return {
      done: data && typeof data.done === "object" && data.done ? data.done : {},
      memo: typeof data?.memo === "string" ? data.memo : "",
    };
  }

  function toggleTaskDone(taskId, explicitDone) {
    const mem = getStudyMemory();
    const next = typeof explicitDone === "boolean" ? explicitDone : !mem.done[taskId];
    mem.done[taskId] = next;
    writeJson(STUDY_KEY, mem);
    return mem;
  }

  function getTaskStatuses() {
    return readJson(TASK_STATUS_KEY, {});
  }

  function setTaskStatus(taskId, status) {
    const map = getTaskStatuses();
    if (!status || status === "normal") delete map[taskId];
    else map[taskId] = { status, updatedAt: new Date().toISOString() };
    writeJson(TASK_STATUS_KEY, map);
    return map;
  }

  function getMotionPreference() {
    const saved = readJson(MOTION_KEY, null);
    if (saved === "reduce" || saved === "full") return saved;
    return matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduce" : "full";
  }

  function setMotionPreference(mode) {
    const val = mode === "reduce" ? "reduce" : "full";
    writeJson(MOTION_KEY, val);
    applyMotionAttribute();
    return val;
  }

  function isReducedMotion() {
    return getMotionPreference() === "reduce";
  }

  function applyMotionAttribute() {
    document.documentElement.dataset.motion = isReducedMotion() ? "reduce" : "full";
  }

  function getLastRoute() {
    const saved = readJson(LAST_ROUTE_KEY, null);
    if (saved && saved.href && saved.label) return saved;
    return {
      label: "BME6145 · CH04 · p74",
      href: "6145/chapter-04.html#new-p74",
      course: "BME6145",
      chapterId: "c4",
      isDefault: true,
    };
  }

  function saveLastRoute(route) {
    if (!route || !route.href || !route.label) return;
    writeJson(LAST_ROUTE_KEY, { ...route, isDefault: false, savedAt: new Date().toISOString() });
  }

  function getShanghaiDateISO() {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  function formatShanghaiDateTime() {
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  }

  function formatExamDate(course) {
    if (!course.examDate) return "";
    const [, month, day] = course.examDate.split("-");
    return Number(month) + " 月 " + Number(day) + " 日" +
      (course.examStart ? " " + course.examStart : "");
  }

  function daysUntil(targetDate, refDate) {
    const d1 = Date.parse(targetDate);
    const d0 = Date.parse(refDate || getShanghaiDateISO());
    if (Number.isNaN(d1) || Number.isNaN(d0)) return null;
    return Math.round((d1 - d0) / 86400000);
  }

  let workbenchCache = null;

  async function fetchWorkbenchData() {
    if (workbenchCache) return workbenchCache;
    try {
      const resp = await fetch("study-workbench.html", { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const html = await resp.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const planScript = doc.getElementById("sema-plan-data");
      const plan = planScript ? JSON.parse(planScript.textContent) : { courses: {}, days: {} };

      const catalogGroups = [];
      const catalogDetails = [...doc.querySelectorAll(".catalog > details > details")];
      for (const group of catalogDetails) {
        const summary = group.querySelector("summary")?.textContent?.trim() || "";
        const courseMatch = summary.match(/BME\d+/);
        const course = courseMatch ? courseMatch[0] : "OTHER";
        const items = [...group.querySelectorAll("ul > li > a")].map((a) => ({
          title: a.textContent.trim(),
          href: a.getAttribute("href") || "",
          localOnly: a.classList.contains("sema-local-only") || a.getAttribute("aria-disabled") === "true",
          note: a.getAttribute("title") || "",
          course,
        }));
        catalogGroups.push({ summary, course, items });
      }

      workbenchCache = { plan, catalogGroups, loadedFrom: "study-workbench.html" };
      return workbenchCache;
    } catch (err) {
      return {
        plan: { courses: {}, days: {} },
        catalogGroups: [],
        error: String(err && err.message ? err.message : err),
      };
    }
  }

  async function fetchBME6145Topics() {
    try {
      const resp = await fetch("content/v1/BME6145/topics.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      return await resp.json();
    } catch (err) {
      return { sets: [], verified: {}, tutorialLessons: {}, error: String(err) };
    }
  }

  applyMotionAttribute();

  // 全局明日方舟《众生行记》00:04–00:06 多层雾白剪影＋动漫感群鸟突进＋细钢蓝金线稿转场
  function initRouteTransitions() {
    if (typeof document === "undefined" || !document.head) return;
    const style = document.createElement("style");
    style.id = "sema-transit-style";
    style.textContent = `
      .sema-curtain{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;visibility:hidden;opacity:0}
      .sema-curtain.is-active{visibility:visible;opacity:1}
      .sema-curtain-wash{position:absolute;inset:0;background:radial-gradient(circle at 52% 48%,rgba(248,249,252,.985) 0%,rgba(236,240,246,.975) 56%,rgba(222,228,238,.97) 100%)}
      .sema-curtain-wash::before{content:"";position:absolute;inset:0;background-image:linear-gradient(to right,rgba(74,102,144,.048) 1px,transparent 1px),linear-gradient(to bottom,rgba(74,102,144,.048) 1px,transparent 1px);background-size:64px 64px}
      .sema-curtain-inkveil{position:absolute;inset:0;background:linear-gradient(118deg,rgba(22,27,36,.94) 0%,rgba(29,36,49,.88) 48%,rgba(244,246,250,0) 100%);opacity:0;pointer-events:none}
      .sema-curtain-sil-back{position:absolute;left:50%;top:50%;width:min(62vw,760px);height:92vh;transform:translate(-56%,-48%);opacity:0;pointer-events:none}
      .sema-curtain-sil-back img{width:100%;height:100%;object-fit:contain;filter:brightness(0) grayscale(1) opacity(.14)}
      .sema-curtain-sil-hero{position:absolute;left:50%;top:50%;width:min(44vw,520px);height:84vh;transform:translate(-44%,-46%);opacity:0;pointer-events:none}
      .sema-curtain-sil-hero .sil-glow{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:brightness(0) opacity(.11);transform:translate(10px,5px) scale(1.014)}
      .sema-curtain-sil-hero .sil-cut{position:relative;width:100%;height:100%;object-fit:contain;filter:brightness(0) invert(1) drop-shadow(.95px 0 0 #5C7496) drop-shadow(-.95px 0 0 #5C7496) drop-shadow(0 .95px 0 #5C7496) drop-shadow(0 -.95px 0 #5C7496)}
      .sema-curtain-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
      .sema-curtain-orbit{transform-origin:800px 450px}
      .sema-speedline{stroke-dasharray:520;stroke-dashoffset:520;opacity:0}
      .sema-curtain-flock-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}
      .sema-bird{position:absolute;will-change:transform,opacity;pointer-events:none}
      .sema-bird svg{width:100%;height:auto;display:block;overflow:visible;transform-origin:center}
      .sema-shard{will-change:transform,opacity}
      .sema-curtain-core{position:absolute;left:50%;bottom:6.5%;transform:translateX(-50%);display:flex;align-items:center;gap:.65rem;padding:.34rem 1rem;background:#161C24;color:#F8FAFC;border-left:4px solid #B9A372;border-top:1px solid rgba(92,116,150,.32);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;box-shadow:6px 6px 0 rgba(51,65,85,.14)}
      .sema-curtain-label{font-size:.7rem;font-weight:800;letter-spacing:.22em;color:#E7D5AE}
      .sema-curtain-sub{font-size:.66rem;letter-spacing:.14em;color:#CBD5E1;padding-left:.6rem;border-left:1px solid rgba(248,250,252,.2)}

      .sema-curtain.is-leaving{animation:semaWashIn .48s cubic-bezier(.22,1,.36,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-inkveil{animation:semaInkVeilIn .46s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-sil-back{animation:semaSilBackIn .46s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-sil-hero{animation:semaSilHeroIn .46s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-orbit{animation:semaOrbitLock .48s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-speedline{animation:semaSpeedSlash .44s cubic-bezier(.14,.92,.24,1) forwards}
      .sema-curtain.is-leaving .sema-bird.b-fast{animation:semaBirdDashFast .46s cubic-bezier(.12,.92,.2,1) var(--bd,0ms) both}
      .sema-curtain.is-leaving .sema-bird.b-mid{animation:semaBirdDashMid .46s cubic-bezier(.16,.88,.25,1) var(--bd,0ms) both}
      .sema-curtain.is-leaving .sema-bird.b-high{animation:semaBirdDashHigh .46s cubic-bezier(.18,.86,.28,1) var(--bd,0ms) both}
      .sema-curtain.is-leaving .sema-bird svg{animation:semaWingSnap .26s cubic-bezier(.4,0,.2,1) var(--bd,0ms) 2 alternate}
      .sema-curtain.is-leaving .sema-shard.s-a{animation:semaShardCutA .46s cubic-bezier(.14,.94,.24,1) var(--sd,0ms) both}
      .sema-curtain.is-leaving .sema-shard.s-b{animation:semaShardCutB .46s cubic-bezier(.14,.94,.24,1) var(--sd,0ms) both}

      .sema-curtain.is-arriving{animation:semaWashOut .48s cubic-bezier(.22,1,.36,1) forwards}
      .sema-curtain.is-arriving .sema-curtain-inkveil{opacity:0}
      .sema-curtain.is-arriving .sema-curtain-sil-back{opacity:1;animation:semaSilOut .42s ease forwards}
      .sema-curtain.is-arriving .sema-curtain-sil-hero{opacity:1;animation:semaSilOut .38s ease forwards}
      .sema-curtain.is-arriving .sema-speedline{animation:semaSpeedSlashOut .42s ease forwards}
      .sema-curtain.is-arriving .sema-bird.b-fast{animation:semaBirdExitFast .44s cubic-bezier(.2,.78,.28,1) var(--bd,0ms) both}
      .sema-curtain.is-arriving .sema-bird.b-mid{animation:semaBirdExitMid .44s cubic-bezier(.2,.78,.28,1) var(--bd,0ms) both}
      .sema-curtain.is-arriving .sema-bird.b-high{animation:semaBirdExitHigh .44s cubic-bezier(.2,.78,.28,1) var(--bd,0ms) both}
      .sema-curtain.is-arriving .sema-bird svg{animation:semaWingSnap .24s ease var(--bd,0ms) 2 alternate}
      .sema-curtain.is-arriving .sema-shard.s-a,.sema-curtain.is-arriving .sema-shard.s-b{animation:semaShardExit .42s cubic-bezier(.22,1,.36,1) var(--sd,0ms) both}

      @keyframes semaWashIn{0%{opacity:0}22%{opacity:1}100%{opacity:1}}
      @keyframes semaWashOut{0%{opacity:1}54%{opacity:1}100%{opacity:0}}
      @keyframes semaInkVeilIn{0%{opacity:.95;transform:translateX(-8%)}46%{opacity:.52;transform:translateX(0)}100%{opacity:0;transform:translateX(12%)}}
      @keyframes semaSilBackIn{0%{opacity:0;transform:translate(-61%,-48%) scale(1.07)}42%{opacity:.88}100%{opacity:1;transform:translate(-56%,-48%) scale(1)}}
      @keyframes semaSilHeroIn{0%{opacity:0;transform:translate(-38%,-46%) scale(.93)}38%{opacity:1}100%{opacity:1;transform:translate(-44%,-46%) scale(1)}}
      @keyframes semaSilOut{0%{opacity:1}100%{opacity:0;transform:translate(-48%,-49%) scale(1.04)}}
      @keyframes semaOrbitLock{0%{transform:scale(1.14) rotate(-8deg);opacity:.15}100%{transform:scale(1) rotate(0deg);opacity:1}}
      @keyframes semaSpeedSlash{0%{stroke-dashoffset:520;opacity:0}35%{opacity:.85}100%{stroke-dashoffset:0;opacity:.62}}
      @keyframes semaSpeedSlashOut{0%{stroke-dashoffset:0;opacity:.65}100%{stroke-dashoffset:-520;opacity:0}}
      @keyframes semaBirdDashFast{0%{transform:translate3d(-240px,150px,0) rotate(calc(var(--rot,-10deg) - 10deg)) scale(.74);opacity:0}24%{opacity:1}100%{transform:translate3d(28px,-18px,0) rotate(var(--rot,-10deg)) scale(1.06);opacity:1}}
      @keyframes semaBirdDashMid{0%{transform:translate3d(-190px,110px,0) rotate(calc(var(--rot,-6deg) - 8deg)) scale(.84);opacity:0}28%{opacity:1}100%{transform:translate3d(18px,-12px,0) rotate(var(--rot,-6deg)) scale(1.02);opacity:1}}
      @keyframes semaBirdDashHigh{0%{transform:translate3d(-140px,75px,0) rotate(calc(var(--rot,-4deg) - 6deg)) scale(.88);opacity:0}30%{opacity:.95}100%{transform:translate3d(12px,-8px,0) rotate(var(--rot,-4deg)) scale(1);opacity:.95}}
      @keyframes semaBirdExitFast{0%{transform:translate3d(28px,-18px,0) rotate(var(--rot,-10deg)) scale(1.06);opacity:1}100%{transform:translate3d(340px,-220px,0) rotate(calc(var(--rot,-10deg) + 8deg)) scale(1.18);opacity:0}}
      @keyframes semaBirdExitMid{0%{transform:translate3d(18px,-12px,0) rotate(var(--rot,-6deg)) scale(1.02);opacity:1}100%{transform:translate3d(270px,-170px,0) rotate(calc(var(--rot,-6deg) + 8deg)) scale(1.12);opacity:0}}
      @keyframes semaBirdExitHigh{0%{transform:translate3d(12px,-8px,0) rotate(var(--rot,-4deg)) scale(1);opacity:.95}100%{transform:translate3d(210px,-130px,0) rotate(calc(var(--rot,-4deg) + 8deg)) scale(1.08);opacity:0}}
      @keyframes semaWingSnap{0%{transform:scaleY(1) skewX(0deg)}100%{transform:scaleY(.72) skewX(-6deg)}}
      @keyframes semaShardCutA{0%{transform:translate3d(190px,75px,0) rotate(10deg) scale(.84);opacity:0}100%{transform:translate3d(0,0,0) rotate(0deg) scale(1);opacity:1}}
      @keyframes semaShardCutB{0%{transform:translate3d(-150px,90px,0) rotate(-8deg) scale(.86);opacity:0}100%{transform:translate3d(0,0,0) rotate(0deg) scale(1);opacity:1}}
      @keyframes semaShardExit{0%{transform:translate3d(0,0,0) scale(1);opacity:1}100%{transform:translate3d(-190px,-85px,0) rotate(-6deg) scale(1.06);opacity:0}}
      html[data-motion="reduce"] .sema-curtain{display:none!important}
    `;
    document.head.appendChild(style);

    const curtain = document.createElement("div");
    curtain.id = "sema-route-curtain";
    curtain.className = "sema-curtain";
    curtain.setAttribute("aria-hidden", "true");
    // 锐利二次元振翅/掠空飞鸟剪影路径（细长尖翼＋分叉尾羽）
    const SWIFT_GLIDE = "M76 8c9-7 21-8 31-3-8 6-12 13-13 21 18 13 38 30 48 52-24-7-44-21-58-38-11 16-26 30-45 38 2-15 8-28 16-40-20 7-42 9-64 4 21-14 38-31 50-51-15-4-30-6-45-3 22-14 48-17 70-7 4 9 7 18 10 27Z";
    const SWIFT_BANK = "M68 12c10-10 24-12 36-7-10 8-14 16-14 25 22 10 44 25 58 46-28-5-50-17-66-33-9 18-24 34-44 43 0-16 6-30 14-44-18 10-38 14-59 10 19-16 33-34 42-56-16-1-31 0-46 6 20-18 46-24 68-15 4 9 7 17 11 25Z";
    const SWIFT_DIVE = "M52 10c8-6 18-7 27-3-7 5-11 11-11 18 16 11 32 24 41 42-20-6-37-18-49-32-9 13-22 25-38 31 2-12 7-23 13-33-16 6-34 7-52 3 18-11 32-25 42-41-12-3-24-4-36-2 18-11 39-14 57-6 3 7 4 14 6 23Z";

    const initAtelier = getAtelierState();
    const backSilSrc = (SCRIPT_ROOT || "") + "sema-atlas/home-char-vignette.png";
    curtain.innerHTML =
      '<div class="sema-curtain-wash"></div>' +
      '<div class="sema-curtain-inkveil"></div>' +
      `<div class="sema-curtain-sil-back"><img src="${backSilSrc}" alt=""></div>` +
      `<div class="sema-curtain-sil-hero"><img class="sil-glow" src="${initAtelier.attireSrc}" alt=""><img class="sil-cut" src="${initAtelier.attireSrc}" alt=""></div>` +
      '<svg class="sema-curtain-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none">' +
        '<defs>' +
          '<pattern id="curtainDots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#8A9BB2" opacity=".45"/></pattern>' +
        '</defs>' +
        '<g class="sema-curtain-orbit">' +
          '<rect x="130" y="120" width="96" height="48" fill="url(#curtainDots)"/>' +
          '<rect x="1340" y="690" width="108" height="48" fill="url(#curtainDots)"/>' +
          '<circle cx="800" cy="450" r="290" stroke="#5C7496" stroke-width="1" stroke-dasharray="10 6" opacity="0.48"/>' +
          '<circle cx="800" cy="450" r="392" stroke="#647D9E" stroke-width="0.8" opacity="0.26"/>' +
          '<circle cx="800" cy="450" r="198" stroke="#B9A372" stroke-width="1" opacity="0.56"/>' +
          '<path d="M800 35v830M210 450h1180" stroke="rgba(92,116,150,0.22)" stroke-width="0.9"/>' +
          '<circle cx="865" cy="360" r="22" stroke="#5C7496" stroke-width="0.95" opacity="0.65"/>' +
          '<circle cx="740" cy="522" r="18" stroke="#5C7496" stroke-width="0.95" opacity="0.65"/>' +
          '<line x1="740" y1="504" x2="865" y2="382" stroke="#647D9E" stroke-width="0.9" opacity="0.5"/>' +
          '<polygon points="800,108 1142,450 800,792 458,450" stroke="rgba(185,163,114,0.42)" stroke-width="0.95"/>' +
          '<rect x="518" y="208" width="16" height="16" stroke="#B9A372" stroke-width="1.1" fill="#F8F9FC"/>' +
          '<line x1="534" y1="216" x2="656" y2="318" stroke="#B9A372" stroke-width="0.95" opacity="0.72"/>' +
          '<text x="275" y="476" stroke="#5C7496" stroke-width="1.1" fill="rgba(92,116,150,0.12)" font-family="Georgia,serif" font-weight="700" font-size="110">E</text>' +
          '<text x="1030" y="294" stroke="#5C7496" stroke-width="1" fill="rgba(92,116,150,0.10)" font-family="Georgia,serif" font-weight="700" font-size="74">A</text>' +
          '<text x="1225" y="576" stroke="#5C7496" stroke-width="1.1" fill="rgba(92,116,150,0.12)" font-family="Georgia,serif" font-weight="700" font-size="88">S</text>' +
        '</g>' +
        '<g class="sema-curtain-shards">' +
          '<g class="sema-shard s-a" style="--sd:0ms"><polygon points="150,695 445,525 365,610" fill="rgba(226,232,240,.65)" stroke="#5C7496" stroke-width="1"/><polygon points="210,665 365,610 315,650" fill="rgba(255,255,255,.78)" stroke="#94A3B8" stroke-width=".8"/></g>' +
          '<g class="sema-shard s-b" style="--sd:30ms"><polygon points="350,248 565,176 485,264" fill="rgba(255,255,255,.84)" stroke="#5C7496" stroke-width="1"/><polygon points="485,264 565,176 522,276" fill="rgba(203,213,225,.55)"/></g>' +
          '<g class="sema-shard s-a" style="--sd:45ms"><polygon points="1075,182 1345,108 1210,224" fill="rgba(241,245,249,.8)" stroke="#647D9E" stroke-width=".95"/></g>' +
          '<g class="sema-shard s-b" style="--sd:20ms"><polygon points="1165,648 1435,505 1300,670" fill="rgba(255,255,255,.78)" stroke="#5C7496" stroke-width="1"/></g>' +
          '<g class="sema-shard s-a" style="--sd:60ms"><polygon points="705,156 825,112 792,194" fill="rgba(255,255,255,.86)" stroke="#B9A372" stroke-width="1.1"/></g>' +
          '<g class="sema-shard s-b" style="--sd:40ms"><polygon points="940,685 1035,620 998,708" fill="rgba(226,232,240,.6)" stroke="#B9A372" stroke-width=".9"/></g>' +
        '</g>' +
        '<g class="sema-curtain-speedlines">' +
          '<path class="sema-speedline" d="M60 760 Q480 510 1120 190" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>' +
          '<path class="sema-speedline" d="M180 820 Q680 540 1360 150" stroke="#5C7496" stroke-width="1.1" stroke-linecap="round"/>' +
          '<path class="sema-speedline" d="M-40 620 Q460 390 1040 120" stroke="#B9A372" stroke-width="1.1" stroke-linecap="round"/>' +
          '<path class="sema-speedline" d="M420 860 Q880 590 1520 260" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/>' +
        '</g>' +
      '</svg>' +
      '<div class="sema-curtain-flock-layer">' +
        /* HTML 百分比精确定位 11 只锐利二次元飞鸟（彻底避免 SVG CTM 叠压，各自独立延迟/角度/振翅弧线突进） */
        '<div class="sema-bird b-fast" style="left:11%;top:62%;width:185px;--rot:-14deg;--bd:0ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_BANK + '" fill="#1C2330"/></svg></div>' +
        '<div class="sema-bird b-fast" style="left:54%;top:32%;width:162px;--rot:-10deg;--bd:35ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_GLIDE + '" fill="#1E293B"/></svg></div>' +
        '<div class="sema-bird b-mid" style="left:36%;top:22%;width:124px;--rot:4deg;--bd:18ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_GLIDE + '" fill="#FFFFFF" stroke="#5C7496" stroke-width="2"/></svg></div>' +
        '<div class="sema-bird b-fast" style="left:65%;top:53%;width:142px;--rot:-15deg;--bd:55ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_BANK + '" fill="#263142"/></svg></div>' +
        '<div class="sema-bird b-mid" style="left:28%;top:49%;width:118px;--rot:-6deg;--bd:42ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_DIVE + '" fill="#FFFFFF" stroke="#5C7496" stroke-width="2"/></svg></div>' +
        '<div class="sema-bird b-high" style="left:17%;top:28%;width:92px;--rot:-4deg;--bd:65ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_GLIDE + '" fill="#FFFFFF" stroke="#5C7496" stroke-width="2.2"/></svg></div>' +
        '<div class="sema-bird b-mid" style="left:72%;top:20%;width:110px;--rot:-9deg;--bd:75ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_DIVE + '" fill="#E2E8F0" stroke="#5C7496" stroke-width="1.8"/></svg></div>' +
        '<div class="sema-bird b-high" style="left:59%;top:64%;width:86px;--rot:7deg;--bd:85ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_GLIDE + '" fill="#CBD5E1" stroke="#647D9E" stroke-width="2"/></svg></div>' +
        '<div class="sema-bird b-high" style="left:45%;top:13%;width:74px;--rot:-12deg;--bd:28ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_DIVE + '" fill="#334155"/></svg></div>' +
        '<div class="sema-bird b-fast" style="left:41%;top:69%;width:136px;--rot:-18deg;--bd:70ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_BANK + '" fill="#FFFFFF" stroke="#475569" stroke-width="2"/></svg></div>' +
        '<div class="sema-bird b-high" style="left:81%;top:38%;width:80px;--rot:-8deg;--bd:95ms"><svg viewBox="-10 -15 165 110" fill="none"><path d="' + SWIFT_GLIDE + '" fill="#475569"/></svg></div>' +
      '</div>' +
      '<div class="sema-curtain-core">' +
        '<span class="sema-curtain-label">SEMA // LATERANO TRANSIT</span>' +
        '<span class="sema-curtain-sub">SYNCHRONIZING ARCHIVE VIEW</span>' +
      '</div>';

    const syncCurtainSprites = () => {
      const state = getAtelierState();
      const glow = curtain.querySelector(".sil-glow");
      const cut = curtain.querySelector(".sil-cut");
      const back = curtain.querySelector(".sema-curtain-sil-back img");
      if (glow && glow.getAttribute("src") !== state.attireSrc) glow.src = state.attireSrc;
      if (cut && cut.getAttribute("src") !== state.attireSrc) cut.src = state.attireSrc;
      const backSrc = SCRIPT_ROOT ? SCRIPT_ROOT + "sema-atlas/home-char-vignette.png" : "sema-atlas/home-char-vignette.png";
      if (back && back.getAttribute("src") !== backSrc) back.src = backSrc;
    };

    const playRouteCurtain = (href, labelText) => {
      syncCurtainSprites();
      if (!curtain.parentNode && document.body) document.body.appendChild(curtain);
      const sub = curtain.querySelector(".sema-curtain-sub");
      if (sub) {
        const clean = String(labelText || "").replace(/\s+/g, " ").trim().slice(0, 26);
        sub.textContent = clean ? `ENTERING // ${clean}` : "SYNCHRONIZING ARCHIVE VIEW";
      }
      try { sessionStorage.setItem("sema.transit.ts", String(Date.now())); } catch {}
      curtain.classList.remove("is-arriving");
      curtain.classList.add("is-active", "is-leaving");

      let navigated = false;
      const go = () => {
        if (navigated) return;
        navigated = true;
        location.href = href;
      };
      window.setTimeout(go, 460);
    };

    if (typeof window !== "undefined") {
      window.__semaPlayRouteCurtain = playRouteCurtain;
    }

    const mountCurtain = () => {
      if (!document.body) return;
      const st = getAtelierState();
      if (document.documentElement) {
        document.documentElement.dataset.attire = st.attire;
        document.documentElement.dataset.bgTheme = st.bg;
      }
      syncCurtainSprites();
      if (!curtain.parentNode) document.body.appendChild(curtain);
      try {
        const ts = Number(sessionStorage.getItem("sema.transit.ts") || "0");
        if (ts && Date.now() - ts < 4000 && !isReducedMotion()) {
          sessionStorage.removeItem("sema.transit.ts");
          curtain.classList.add("is-active", "is-arriving");
          window.setTimeout(() => {
            curtain.classList.remove("is-active", "is-arriving");
          }, 480);
        }
      } catch {}
    };

    if (document.body) mountCurtain();
    else document.addEventListener("DOMContentLoaded", mountCurtain, { once: true });

    window.addEventListener("pageshow", () => {
      curtain.classList.remove("is-active", "is-leaving", "is-arriving");
    });

    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      if (a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const rawHref = a.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:") || rawHref.startsWith("mailto:")) return;
      let targetUrl;
      try {
        targetUrl = new URL(a.href, location.href);
      } catch {
        return;
      }
      if (targetUrl.origin !== location.origin) return;
      if (targetUrl.pathname === location.pathname && targetUrl.search === location.search) return;
      if (isReducedMotion()) return;

      e.preventDefault();
      playRouteCurtain(targetUrl.href, a.textContent || "");
    });
  }

  initRouteTransitions();

  function syncGlobalChronicleHeader() {
    const st = getAtelierState();
    const prefix = /\/exam-sheets\//i.test(location.pathname) ? "../" : "";
    const resolvedSrc = /^(https?:|\/|\.\.)/.test(st.attireSrc) ? st.attireSrc : prefix + st.attireSrc;
    document.querySelectorAll(".pc-avatar-frame img").forEach((img) => {
      if (img.getAttribute("src") !== resolvedSrc) img.src = resolvedSrc;
    });
  }
  window.addEventListener("DOMContentLoaded", syncGlobalChronicleHeader);
  window.addEventListener("storage", syncGlobalChronicleHeader);
  window.addEventListener("sema:atelier-change", syncGlobalChronicleHeader);

  window.SEMA = {
    COURSES,
    BME6145_CHAPTERS,
    COURSE_MAPS,
    ATELIER_CONFIG,
    getAtelierState,
    setAtelierState,
    getStudyMemory,
    toggleTaskDone,
    getTaskStatuses,
    setTaskStatus,
    getMotionPreference,
    setMotionPreference,
    isReducedMotion,
    applyMotionAttribute,
    getLastRoute,
    saveLastRoute,
    getShanghaiDateISO,
    formatShanghaiDateTime,
    daysUntil,
    formatExamDate,
    fetchWorkbenchData,
    fetchBME6145Topics,
  };
})();
