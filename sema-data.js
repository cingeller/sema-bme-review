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
    attires: {
      formal: { key: "formal", label: "I 正装", shortLabel: "I 正装", tag: "STAGE I · 正装", rel: "sema-atlas/home-scholar-e2.png" },
      strap: { key: "strap", label: "II 礼装", shortLabel: "II 礼装", tag: "STAGE II · 藏蓝鎏金", rel: "sema-atlas/home-scholar-ark.png" },
      indigo: { key: "indigo", label: "III 靛金祭礼", shortLabel: "III 靛金", tag: "STAGE III · 靛金", rel: "sema-atlas/navigator_idle.png" },
    },
    backgrounds: {
      "flat-editorial": { key: "flat-editorial", label: "圣堂雾白纸基", rel: "sema-atlas/home-flat-bg.jpg" },
      "storm-pier": { key: "storm-pier", label: "海岸栈桥", rel: "sema-atlas/home-ark-bg.jpg" },
      "daylight-arch": { key: "daylight-arch", label: "白昼拱廊", rel: "sema-atlas/home-coastal-arch.jpg" },
      "draft-mist": { key: "draft-mist", label: "雾白制图稿", rel: "sema-atlas/home-ark-bg.jpg" },
    },
  };

  function getAtelierState() {
    let attire = "strap";
    let bg = "flat-editorial";
    let poseMode = "standard";
    try {
      const legacy = localStorage.getItem(ATTIRE_KEY);
      if (ATELIER_CONFIG.attires[legacy]) attire = legacy;
      const raw = JSON.parse(localStorage.getItem(ATELIER_KEY) || "null");
      if (raw && typeof raw === "object") {
        if (ATELIER_CONFIG.backgrounds[raw.bg]) bg = raw.bg;
        if (ATELIER_CONFIG.attires[raw.attire]) attire = raw.attire;
        if (["standard", "resonate", "reduce"].includes(raw.poseMode)) poseMode = raw.poseMode;
      }
    } catch {}
    const attCfg = ATELIER_CONFIG.attires[attire] || ATELIER_CONFIG.attires.strap;
    const bgCfg = ATELIER_CONFIG.backgrounds[bg] || ATELIER_CONFIG.backgrounds["flat-editorial"];
    return {
      attire: attCfg.key,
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
    const next = {
      bg: patch && ATELIER_CONFIG.backgrounds[patch.bg] ? patch.bg : cur.bg,
      attire: patch && ATELIER_CONFIG.attires[patch.attire] ? patch.attire : cur.attire,
      poseMode: patch && ["standard", "resonate", "reduce"].includes(patch.poseMode) ? patch.poseMode : cur.poseMode,
    };
    try {
      localStorage.setItem(ATTIRE_KEY, next.attire);
      localStorage.setItem(ATELIER_KEY, JSON.stringify(next));
      if (document.documentElement) {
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
      legacyHref: "6145/%E4%B8%89%E4%BB%BD%E8%B5%84%E6%96%99%E5%AF%B9%E7%85%A7%E7%B2%BE%E8%AE%B2.html",
      landmarkTheme: "数据观测塔 · 矩阵碎片 · 网络轴",
    },
    {
      code: "BME6111",
      shortCode: "6111",
      name: "生物医学仪器",
      enName: "Biomedical Instrumentation",
      examDate: "2026-12-15",
      status: "备考",
      statusKind: "upcoming",
      entryHref: "map-6145.html?course=BME6111",
      legacyHref: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E4%BB%8E%E8%BF%99%E9%87%8C%E5%BC%80%E5%A7%8B.html",
      cheatSheetHref: "exam-sheets/index.html?course=BME6111&lang=en",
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
      legacyHref: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E4%BB%8E%E8%BF%99%E9%87%8C%E5%BC%80%E5%A7%8B.html",
      cheatSheetHref: "exam-sheets/index.html?course=BME6101&lang=en",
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
      legacyHref: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html",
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
      legacyHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/%E4%BB%8E%E8%BF%99%E9%87%8C%E5%BC%80%E5%A7%8B.html",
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
      shortTitle: "模糊逻辑与重心解模糊",
      href: "6145/chapter-04.html",
      sampleHref: "6145/chapter-04.html#new-p74",
      sampleLabel: "直达 p74 样页",
      bookRange: "p52–77",
      slides: ["LN04 (p1–50)", "LN05 (p1–50)"],
      hw: ["hw1q2"],
      isPriority: true,
      note: "P0 首条闭环核心章节：含 p52–77 逐页精讲（p74 正式验收样页）及 Tutorial 2。",
    },
    {
      id: "c5",
      code: "CH05",
      title: "05｜模拟退火：路线变长为什么还有机会接受",
      shortTitle: "模拟退火与冷却",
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
      shortTitle: "遗传算法与 OX 交叉",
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
      shortTitle: "ACO / PSO / ABC",
      href: "6145/chapter-07.html",
      bookRange: "p111–137",
      slides: ["LN10 (p1–73)", "LN11 (p1–51)"],
      hw: ["hw2q2"],
      note: "ACO 信息素转移概率、PSO 速度更新、ABC 雇佣/观察/侦察蜂与 HW2 Q2。",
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
      note: "Neuro-Fuzzy 综合推理、临床多模态诊断系统架构与敏感度/AUC 指标。",
    },
  ];

  const COURSE_MAPS = {
    BME6145: {
      code: "BME6145",
      theme: "observatory",
      railMode: "stepped",
      title: "应用人工智能 · 连续章节地图",
      subtitle: "OBSERVATORY AXIS // DATA SPIRE & NEURAL MATRIX",
      landmarkImg: "sema-atlas/map-6145-observatory.jpg",
      watermarks: ["OBSERVATORY", "GLANCE // AI", "SHRINE +Y/-Y", "SWARM NET"],
      letters: ["R", "A", "S", "E"],
      nodeY: [144, 330, 128, 344, 152, 314, 138, 336],
      defaultId: "c4",
      locateLabel: "定位 CH04 · p74",
      exNode: { code: "MT-EX", tag: "自测", title: "闭卷综合自测", href: "6145/practice.html" },
      extraLinks: [
        { label: "HW1 & HW2 题解", href: "6145/HW1%E4%B8%8EHW2%E4%B8%AD%E8%8B%B1%E8%AF%A6%E8%A7%A3.html" },
        { label: "6145 原件档案", href: "6145/resources.html" },
      ],
      chapters: BME6145_CHAPTERS,
    },
    BME6111: {
      code: "BME6111",
      theme: "telemetry",
      railMode: "pulse",
      title: "生物医学仪器 · 连续课件地图",
      subtitle: "TELEMETRY TOWER // WAVEFORM & BRIDGE SCALE",
      landmarkImg: "sema-atlas/map-6111-signal.jpg",
      watermarks: ["TELEMETRY", "ECG // CMRR", "BRIDGE +Y/-Y", "ULTRASOUND"],
      letters: ["P", "Q", "R", "S"],
      nodeY: [138, 334, 168, 304, 124, 342, 160, 316, 140],
      defaultId: "n07",
      locateLabel: "定位 Note 07 · 电桥",
      exNode: { code: "MT-EX", tag: "自测", title: "选择与判断自测", href: "BME6111_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E9%80%89%E6%8B%A9%E4%B8%8E%E5%88%A4%E6%96%AD%E8%87%AA%E6%B5%8B.html" },
      extraLinks: [
        { label: "考前两面速查 PDF", href: "exam-sheets/index.html?course=BME6111&lang=en" },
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
      railMode: "caliper",
      title: "医疗器械制造 · 连续课件地图",
      subtitle: "INDUSTRIAL RELICS // BIOMATERIAL & CNC AXIS",
      landmarkImg: "sema-atlas/map-6101-relics.jpg",
      watermarks: ["MECHANICS", "ASHBY // CNC", "FOURIER +Y/-Y", "BIO-FAB"],
      letters: ["M", "C", "F", "X"],
      nodeY: [158, 294, 130, 344, 166, 308, 128, 338, 146, 320, 152],
      defaultId: "l09iii",
      locateLabel: "定位 L09III · CT 重建",
      exNode: { code: "MT-EX", tag: "综合", title: "综合题中英详解", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E7%BB%BC%E5%90%88%E9%A2%98%E4%B8%AD%E8%8B%B1%E8%AF%A6%E8%A7%A3.html" },
      extraLinks: [
        { label: "考前两面速查 PDF", href: "exam-sheets/index.html?course=BME6101&lang=en" },
        { label: "作业 1/2/3 与补充", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/%E4%BD%9C%E4%B8%9A123%E4%B8%8E%E8%80%81%E5%B8%88%E8%A1%A5%E5%85%85%E8%B5%84%E6%96%99.html" },
      ],
      chapters: [
        { id: "l01", code: "L01", bookRange: "力学", shortTitle: "应力应变基础", title: "L01 医疗器件与基本应力应变", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L01.html", slides: ["L01"], hw: [], note: "杨氏模量、屈服强度与器件失效模式。" },
        { id: "l02", code: "L02", bookRange: "流体", shortTitle: "泊松比与黏度流动", title: "L02 泊松比、黏度与流动", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L02.html", slides: ["L02"], hw: [], note: "牛顿/非牛顿流体黏度、雷诺数与管流。" },
        { id: "l03", code: "L03", bookRange: "材料", shortTitle: "生物材料、聚/陶瓷", title: "L03 生物材料、聚合物与陶瓷", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L03.html", slides: ["L03"], hw: [], note: "高分子玻璃化转变与生物陶瓷力学。" },
        { id: "l04i", code: "L04I", bookRange: "选材", shortTitle: "Ashby 图与磨损", title: "L04I 材料选择、Ashby 图、磨损与降解", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L04I.html", slides: ["L04I"], hw: [], note: "性能指标推导与 Ashby 选材。" },
        { id: "l05", code: "L05", bookRange: "金属", shortTitle: "金属成形与切削", title: "L05 金属成形、切削与连接", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L05.html", slides: ["L05"], hw: [], note: "锻造、铸造、焊接与热处理工艺。" },
        { id: "l07", code: "L07", bookRange: "聚合物", shortTitle: "注塑与吹塑成型", title: "L07 聚合物成型、注塑与吹塑", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L07.html", slides: ["L07"], hw: [], note: "挤出、注塑、吹塑与导管加工。" },
        { id: "l08", code: "L08", bookRange: "加工", shortTitle: "可制造性与机加工", title: "L08 可制造性与机加工", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L08.html", slides: ["L08"], hw: [], note: "DFM 原则与精密车铣加工公差。" },
        { id: "l09iii", code: "L09", bookRange: "信号/成像", shortTitle: "傅里叶与 CT/MRI", title: "L09I–IV 傅里叶、CT 重建与 MRI 编码", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L09III.html", slides: ["L09I–IV"], hw: [], isPriority: true, note: "Fourier 级数/变换、Radon 投影与 k-space 编码。" },
        { id: "l10", code: "L10", bookRange: "CNC", shortTitle: "CNC 与过程优化", title: "L10 CNC 与过程优化", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L10.html", slides: ["L10"], hw: [], note: "G 代码路径与切削参数优化。" },
        { id: "l11", code: "L11", bookRange: "支架", shortTitle: "逆向工程与支架", title: "L11 逆向工程和支架设计", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L11.html", slides: ["L11"], hw: [], note: "医学影像重建 STL 与多孔骨支架增材制造。" },
        { id: "l12", code: "L12", bookRange: "微纳", shortTitle: "电纺与激光加工", title: "L12 电纺与激光加工", href: "BME6101_%E6%A1%8C%E9%9D%A2%E7%A6%BB%E7%BA%BF%E5%AD%A6%E4%B9%A0/L12.html", slides: ["L12"], hw: [], note: "静电纺丝纳米纤维与激光微加工。" },
      ],
    },
    BME6123: {
      code: "BME6123",
      theme: "flex",
      railMode: "serpentine",
      title: "柔性电子 · 连续课件地图 (在线可读)",
      subtitle: "FLEXIBLE MEMBRANE // SERPENTINE & BIO-INTERFACE",
      landmarkImg: "sema-atlas/map-6123-flex.jpg",
      watermarks: ["MEMBRANE", "SERPENTINE", "BIO-INTERFACE", "TRANSIENT"],
      letters: ["F", "L", "E", "X"],
      nodeY: [132, 304, 152, 336, 126, 302, 158, 340, 134, 316],
      defaultId: "l03",
      locateLabel: "定位 第 03 讲 · 批注",
      exNode: { code: "MT-EX", tag: "简答", title: "期末简答 10 题", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/short-answers.html" },
      extraLinks: [
        { label: "L03 批注 PDF", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/BME6123-L03-p01-41-annotated.pdf" },
        { label: "模拟卷与答案", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/mock-exam.html" },
      ],
      chapters: [
        { id: "l01", code: "L01", bookRange: "第 1 讲", shortTitle: "导论与生物界面", title: "第 1 讲 · 课程导论与生物界面", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L01.html", slides: ["L01"], hw: [], note: "组织力学失配与柔性电子界面概念。" },
        { id: "l02", code: "L02", bookRange: "第 2 讲", shortTitle: "固态电子与掺杂", title: "第 2 讲 · 固态电子与材料基础", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L02.html", slides: ["L02"], hw: [], note: "能带、n/p 型掺杂与载流子传输。" },
        { id: "l03", code: "L03", bookRange: "第 3 讲", shortTitle: "柔性电子材料", title: "第 3 讲 · 柔性电子材料", href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L03.html", sampleHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/%E7%AC%AC03%E8%AE%B2%E8%8B%B1%E6%96%87%E9%A1%B5%E8%BE%B9%E6%89%B9%E6%B3%A8.html", sampleLabel: "L03 英文批注", slides: ["L03"], hw: [], isPriority: true, note: "导电聚合物、液态金属与可拉伸导体（含批注 PDF）。" },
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
      railMode: "vee",
      title: "生物医学工程设计 · 连续课件地图",
      subtitle: "DESIGN CONTROL // PROTOTYPE PAVILION & VERIFICATION",
      landmarkImg: "sema-atlas/map-5110-blueprint.jpg",
      watermarks: ["DESIGN CONTROL", "V&V MATRIX", "IMAGING +Y/-Y", "RISK ISO-14971"],
      letters: ["V", "D", "Q", "R"],
      nodeY: [118, 178, 286, 352, 366, 352, 286, 178, 122, 198],
      defaultId: "l1",
      locateLabel: "定位 L01 · 设计控制",
      exNode: { code: "MT-EX", tag: "习题", title: "32 道复习题", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#practice" },
      extraLinks: [
        { label: "跨专业导读起点", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#sema5110-start" },
      ],
      chapters: [
        { id: "l1", code: "L01", bookRange: "设计控制", shortTitle: "设计与验证确认", title: "Lecture 1 · 生物医学工程设计与设计控制", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l1", slides: ["L1"], hw: [], isPriority: true, note: "FDA 瀑布模型：设计输入、输出、验证 (Verification) 与确认 (Validation)。" },
        { id: "l2", code: "L02", bookRange: "生理", shortTitle: "心血管与 ECG", title: "Lecture 2 · 心血管、流体公式与 ECG", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l2", slides: ["L2"], hw: [], note: "Poiseuille 定律、心输出量与血压调节。" },
        { id: "l3", code: "L03", bookRange: "生理", shortTitle: "肾脏、肾单位与血压", title: "Lecture 3 · 肾脏、肾单位与血压", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l3", slides: ["L3"], hw: [], note: "GFR、肾小球滤过与 RAAS 调节。" },
        { id: "l4", code: "L04", bookRange: "免疫", shortTitle: "免疫与免疫干预", title: "Lecture 4 · 免疫与免疫干预", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l4", slides: ["L4"], hw: [], note: "先天与适应性免疫、生物相容性异物反应。" },
        { id: "l5", code: "L05", bookRange: "分子", shortTitle: "细胞与基因表达", title: "Lecture 5 · 细胞、分子和基因表达", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l5", slides: ["L5"], hw: [], note: "中心法则、PCR 与分子诊断靶点。" },
        { id: "l7", code: "L07", bookRange: "诊断", shortTitle: "样本信号与性能", title: "Lecture 7 · 医疗诊断：样本、信号和性能", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l7", slides: ["L7"], hw: [], note: "敏感度、特异度、PPV/NPV 与 ROC 曲线。" },
        { id: "l8", code: "L08", bookRange: "影像", shortTitle: "显微、X射线与 CT", title: "Lecture 8 · 显微、X 射线、超声与 CT", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l8", slides: ["L8"], hw: [], note: "射线衰减、CT 亨氏单位与超声声阻抗。" },
        { id: "l9", code: "L09", bookRange: "影像", shortTitle: "MRI 与核医学", title: "Lecture 9 · MRI、核医学与功能成像", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l9", slides: ["L9"], hw: [], note: "T1/T2 加权成像、PET 与 SPECT。" },
        { id: "l10", code: "L10", bookRange: "质控", shortTitle: "对比剂与质量保证", title: "Lecture 10 · 对比剂、定量图像、质量保证", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l10", slides: ["L10"], hw: [], note: "SNR/CNR、造影剂机制与图像质量保证。" },
        { id: "l11", code: "L11", bookRange: "法规", shortTitle: "监管、风险与质量", title: "Lecture 11 · 监管、风险、质量系统", href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html#l11", slides: ["L11"], hw: [], note: "ISO 14971 风险矩阵、FMEA、FDA Class I/II/III。" },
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

  // 全局明日方舟《众生行记》00:04–00:06 多层轮廓剪影＋飞鸟羽毛＋棱镜碎片＋星轨字母转场动画
  function initRouteTransitions() {
    if (typeof document === "undefined" || !document.head) return;
    const style = document.createElement("style");
    style.id = "sema-transit-style";
    style.textContent = `
      .sema-curtain{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;visibility:hidden;opacity:0}
      .sema-curtain.is-active{visibility:visible;opacity:1}
      .sema-curtain-wash{position:absolute;inset:0;background:radial-gradient(circle at 52% 48%,rgba(246,248,252,.98) 0%,rgba(229,236,247,.97) 52%,rgba(208,219,237,.96) 100%)}
      .sema-curtain-wash::before{content:"";position:absolute;inset:0;background-image:linear-gradient(to right,rgba(30,64,175,.055) 1px,transparent 1px),linear-gradient(to bottom,rgba(30,64,175,.055) 1px,transparent 1px);background-size:64px 64px}
      .sema-curtain-sil-back{position:absolute;left:50%;top:50%;width:min(62vw,760px);height:92vh;transform:translate(-56%,-48%);opacity:0;pointer-events:none}
      .sema-curtain-sil-back img{width:100%;height:100%;object-fit:contain;filter:brightness(0) saturate(100%) invert(56%) sepia(28%) saturate(900%) hue-rotate(192deg) opacity(.22)}
      .sema-curtain-sil-hero{position:absolute;left:50%;top:50%;width:min(44vw,520px);height:84vh;transform:translate(-44%,-46%);opacity:0;pointer-events:none}
      .sema-curtain-sil-hero .sil-glow{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:brightness(0) saturate(100%) invert(24%) sepia(84%) saturate(2200%) hue-rotate(214deg) drop-shadow(0 0 18px rgba(30,64,175,.38));transform:translate(8px,4px) scale(1.015);opacity:.48}
      .sema-curtain-sil-hero .sil-cut{position:relative;width:100%;height:100%;object-fit:contain;filter:brightness(0) invert(1) drop-shadow(0 0 2px #1E40AF)}
      .sema-curtain-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
      .sema-curtain-orbit{transform-origin:800px 450px}
      .sema-curtain-flock,.sema-curtain-shards{will-change:transform,opacity}
      .sema-curtain-core{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);display:flex;align-items:center;gap:.65rem;padding:.34rem 1rem;background:#111827;color:#F8FAFC;border-left:5px solid #C8A04A;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;box-shadow:8px 8px 0 rgba(30,64,175,.16)}
      .sema-curtain-label{font-size:.72rem;font-weight:800;letter-spacing:.22em;color:#FDE68A}
      .sema-curtain-sub{font-size:.66rem;letter-spacing:.14em;color:#E2E8F0;padding-left:.6rem;border-left:1px solid rgba(248,250,252,.22)}
      .sema-curtain.is-leaving{animation:semaWashIn .42s cubic-bezier(.22,1,.36,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-sil-back{animation:semaSilBackIn .44s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-sil-hero{animation:semaSilHeroIn .44s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-orbit{animation:semaOrbitLock .44s cubic-bezier(.16,1,.3,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-flock{animation:semaDovesSweepIn .44s cubic-bezier(.18,0,.15,1) forwards}
      .sema-curtain.is-leaving .sema-curtain-shards{animation:semaShardsRushIn .42s cubic-bezier(.18,0,.2,1) forwards}
      .sema-curtain.is-arriving{animation:semaWashOut .46s cubic-bezier(.22,1,.36,1) forwards}
      .sema-curtain.is-arriving .sema-curtain-sil-back{opacity:1;animation:semaSilOut .42s ease forwards}
      .sema-curtain.is-arriving .sema-curtain-sil-hero{opacity:1;animation:semaSilOut .38s ease forwards}
      .sema-curtain.is-arriving .sema-curtain-flock{animation:semaDovesSweepOut .44s cubic-bezier(.22,1,.36,1) forwards}
      .sema-curtain.is-arriving .sema-curtain-shards{animation:semaShardsRushOut .42s cubic-bezier(.22,1,.36,1) forwards}
      @keyframes semaWashIn{0%{opacity:0}26%{opacity:1}100%{opacity:1}}
      @keyframes semaWashOut{0%{opacity:1}55%{opacity:1}100%{opacity:0}}
      @keyframes semaSilBackIn{0%{opacity:0;transform:translate(-59%,-48%) scale(1.06)}45%{opacity:.85}100%{opacity:1;transform:translate(-56%,-48%) scale(1)}}
      @keyframes semaSilHeroIn{0%{opacity:0;transform:translate(-40%,-46%) scale(.94)}40%{opacity:1}100%{opacity:1;transform:translate(-44%,-46%) scale(1)}}
      @keyframes semaSilOut{0%{opacity:1}100%{opacity:0;transform:translate(-48%,-48%) scale(1.05)}}
      @keyframes semaOrbitLock{0%{transform:scale(1.16) rotate(-12deg);opacity:.15}100%{transform:scale(1) rotate(0deg);opacity:1}}
      @keyframes semaDovesSweepIn{0%{transform:translate3d(-220px,130px,0) scale(.86);opacity:0}30%{opacity:1}100%{transform:translate3d(25px,-15px,0) scale(1.02);opacity:1}}
      @keyframes semaDovesSweepOut{0%{transform:translate3d(25px,-15px,0) scale(1.02);opacity:1}100%{transform:translate3d(260px,-150px,0) scale(1.12);opacity:0}}
      @keyframes semaShardsRushIn{0%{transform:translate3d(180px,45px,0) scale(.9);opacity:0}100%{transform:translate3d(-10px,-8px,0) scale(1);opacity:1}}
      @keyframes semaShardsRushOut{0%{transform:translate3d(-10px,-8px,0) scale(1);opacity:1}100%{transform:translate3d(-220px,-70px,0) scale(1.08);opacity:0}}
      html[data-motion="reduce"] .sema-curtain{display:none!important}
    `;
    document.head.appendChild(style);

    const curtain = document.createElement("div");
    curtain.id = "sema-route-curtain";
    curtain.className = "sema-curtain";
    curtain.setAttribute("aria-hidden", "true");
    curtain.innerHTML =
      '<div class="sema-curtain-wash"></div>' +
      '<div class="sema-curtain-sil-back"><img src="sema-atlas/home-char-vignette.png" alt=""></div>' +
      '<div class="sema-curtain-sil-hero"><img class="sil-glow" src="sema-atlas/home-scholar-ark.png" alt=""><img class="sil-cut" src="sema-atlas/home-scholar-ark.png" alt=""></div>' +
      '<svg class="sema-curtain-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none">' +
        '<g class="sema-curtain-orbit">' +
          '<circle cx="800" cy="450" r="285" stroke="#1E40AF" stroke-width="1.6" stroke-dasharray="12 6" opacity="0.7"/>' +
          '<circle cx="800" cy="450" r="375" stroke="#2548A8" stroke-width="1" opacity="0.32"/>' +
          '<circle cx="800" cy="450" r="195" stroke="#C8A04A" stroke-width="1.4" opacity="0.72"/>' +
          '<path d="M800 50v800M260 450h1080" stroke="rgba(30,64,175,0.28)" stroke-width="1.2"/>' +
          '<circle cx="860" cy="365" r="22" stroke="#1E40AF" stroke-width="1.5"/>' +
          '<circle cx="745" cy="520" r="18" stroke="#1E40AF" stroke-width="1.4"/>' +
          '<line x1="745" y1="502" x2="860" y2="387" stroke="#2548A8" stroke-width="1.2"/>' +
          '<polygon points="800,115 1135,450 800,785 465,450" stroke="rgba(200,160,74,0.42)" stroke-width="1.2"/>' +
          '<rect x="520" y="210" width="18" height="18" stroke="#C8A04A" stroke-width="1.5" fill="#F6F8FC"/>' +
          '<line x1="538" y1="219" x2="652" y2="318" stroke="#C8A04A" stroke-width="1.2"/>' +
          '<text x="275" y="472" fill="#1E40AF" font-family="Georgia,serif" font-weight="700" font-size="112" opacity="0.9">E</text>' +
          '<text x="1025" y="295" fill="#1E40AF" font-family="Georgia,serif" font-weight="700" font-size="76" opacity="0.8">A</text>' +
          '<text x="1220" y="575" fill="#1E40AF" font-family="Georgia,serif" font-weight="700" font-size="88" opacity="0.88">S</text>' +
        '</g>' +
        '<g class="sema-curtain-shards">' +
          /* 双向折射晶体与飞溅水墨片 */
          '<polygon points="180,670 430,540 355,615" fill="#1E40AF" opacity="0.82"/>' +
          '<polygon points="180,670 355,615 310,655" fill="#93C5FD" opacity="0.85"/>' +
          '<polygon points="365,255 560,190 485,270" fill="#FFFFFF" stroke="#1E40AF" stroke-width="1.8"/>' +
          '<polygon points="485,270 560,190 520,282" fill="#CBD5E1" opacity="0.72"/>' +
          '<polygon points="1075,185 1315,120 1200,225" fill="#1E40AF" opacity="0.75"/>' +
          '<polygon points="1160,645 1410,515 1295,665" fill="#93C5FD" stroke="#1E40AF" stroke-width="1.4" opacity="0.84"/>' +
          '<polygon points="710,165 820,120 790,198" fill="#FFFFFF" stroke="#C8A04A" stroke-width="1.5"/>' +
        '</g>' +
        '<g class="sema-curtain-flock">' +
          /* 精细分羽飞鸽剪影（头颈朝右上↗、展开主羽翼与扇形尾羽） */
          '<g transform="translate(460,515) scale(1.05)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#1E40AF"/></g>' +
          '<g transform="translate(885,360) scale(1.38) rotate(-8)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#1E40AF"/></g>' +
          '<g transform="translate(655,255) scale(1.0) rotate(5)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#FFFFFF" stroke="#1E40AF" stroke-width="2.2"/></g>' +
          '<g transform="translate(1080,535) scale(1.12) rotate(-12)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#17223B"/></g>' +
          '<g transform="translate(335,310) scale(0.85) rotate(-4)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#FFFFFF" stroke="#1E40AF" stroke-width="2.2"/></g>' +
          '<g transform="translate(1165,245) scale(0.95) rotate(-6)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#93C5FD" stroke="#1E40AF" stroke-width="1.8"/></g>' +
          '<g transform="translate(970,615) scale(0.78) rotate(8)"><path d="M58 6c8-6 20-8 28-4-7 5-10 11-11 18 14 14 28 32 33 52-18-8-34-21-46-35-10 12-23 23-38 29-2-12 2-24 8-34-14 4-28 5-42 2 14-11 26-24 34-40-10-4-20-6-30-5 15-10 34-12 52-6 4 8 8 15 12 23Z" fill="#CBD5E1" stroke="#1E40AF" stroke-width="1.8"/></g>' +
        '</g>' +
      '</svg>' +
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
          }, 470);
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
      syncCurtainSprites();
      if (!curtain.parentNode && document.body) document.body.appendChild(curtain);
      const sub = curtain.querySelector(".sema-curtain-sub");
      if (sub) {
        const name = (a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 26);
        sub.textContent = name ? `ENTERING // ${name}` : "SYNCHRONIZING ARCHIVE VIEW";
      }
      try { sessionStorage.setItem("sema.transit.ts", String(Date.now())); } catch {}
      curtain.classList.remove("is-arriving");
      curtain.classList.add("is-active", "is-leaving");

      let navigated = false;
      const go = () => {
        if (navigated) return;
        navigated = true;
        location.href = targetUrl.href;
      };
      window.setTimeout(go, 420);
    });
  }

  initRouteTransitions();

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
    fetchWorkbenchData,
    fetchBME6145Topics,
  };
})();
