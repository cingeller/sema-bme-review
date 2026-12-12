(() => {
  "use strict";
  if (!window.SEMA) return;

  const viewport = document.getElementById("map-viewport");
  const canvas = document.getElementById("map-canvas");
  const l0 = document.getElementById("map-layer-l0");
  const l1 = document.getElementById("map-layer-l1");
  const l2 = document.getElementById("map-layer-l2");
  const l3 = document.getElementById("map-layer-l3");
  const l4 = document.getElementById("map-layer-l4");

  const mapWorkspace = document.getElementById("map-workspace");
  const listWorkspace = document.getElementById("list-workspace");
  const modeMapBtn = document.getElementById("mode-map-btn");
  const modeListBtn = document.getElementById("mode-list-btn");
  const motionBtn = document.getElementById("motion-toggle");
  const locateDropdown = document.getElementById("locate-dropdown");
  const locateBtn = document.getElementById("locate-priority-btn");
  const locateBtnText = document.getElementById("locate-btn-text");
  const locateMenu = document.getElementById("locate-menu");
  const scrubBtns = [...document.querySelectorAll(".scrub-btn")];
  const courseTabs = [...document.querySelectorAll(".course-tab")];

  const params = new URLSearchParams(location.search);
  let activeCourse = params.get("course") || "BME6145";
  if (!window.SEMA.COURSE_MAPS[activeCourse]) activeCourse = "BME6145";
  let currentView = params.get("view") === "list" ? "list" : "map";
  let selectedId = params.get("ch") || "";
  let topicsData = null;
  let canvasWidth = 3000;
  let nodePositions = {};
  let tailNodes = [];

  function getCourseCfg() {
    return window.SEMA.COURSE_MAPS[activeCourse] || window.SEMA.COURSE_MAPS.BME6145;
  }

  function syncMotionBtn() {
    if (!motionBtn) return;
    const reduced = window.SEMA.isReducedMotion();
    motionBtn.setAttribute("aria-pressed", String(reduced));
    motionBtn.textContent = reduced ? "动效：已减弱" : "动效：标准";
    if (reduced) {
      document.querySelectorAll(".l1-block,.l2-window,.l2-shard,.l3-branch-line").forEach((el) => {
        el.classList.add("is-instant", "is-revealed");
      });
    } else {
      document.querySelectorAll(".l1-block,.l2-window,.l2-shard,.l3-branch-line").forEach((el) => {
        el.classList.remove("is-instant");
      });
    }
  }

  if (motionBtn) {
    motionBtn.addEventListener("click", () => {
      window.SEMA.setMotionPreference(window.SEMA.isReducedMotion() ? "full" : "reduce");
      syncMotionBtn();
    });
    syncMotionBtn();
  }

  const hudRight = document.querySelector(".hud-right");
  let mapAttireBtns = [];
  if (hudRight && window.SEMA.getAtelierState) {
    const grp = document.createElement("div");
    grp.className = "hud-attire-group";
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", "随行立绘服饰切换");
    grp.innerHTML =
      '<button type="button" class="hud-attire-btn" data-map-attire="formal">I 正装</button>' +
      '<button type="button" class="hud-attire-btn" data-map-attire="strap">II 礼装</button>';
    hudRight.insertBefore(grp, hudRight.firstChild);
    mapAttireBtns = [...grp.querySelectorAll("[data-map-attire]")];
    mapAttireBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SEMA.setAtelierState({ attire: btn.dataset.mapAttire });
        syncMapAtelier();
      });
    });
  }

  function syncMapAtelier() {
    if (!window.SEMA.getAtelierState) return;
    const st = window.SEMA.getAtelierState();
    document.body.dataset.attire = st.attire;
    document.body.dataset.bgTheme = st.bg;
    document.querySelectorAll(".l0-bg-wash").forEach((img) => { img.src = st.bgSrc; });
    document.querySelectorAll(".l1-companion-echo,.l1-companion-main,#map-avatar-img").forEach((img) => { img.src = st.attireSrc; });
    mapAttireBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mapAttire === st.attire));
    });
  }

  window.addEventListener("storage", syncMapAtelier);
  window.addEventListener("pageshow", syncMapAtelier);
  window.addEventListener("sema:atelier-change", syncMapAtelier);

  function syncUrl() {
    const u = new URL(location.href);
    u.searchParams.set("course", activeCourse);
    u.searchParams.set("ch", selectedId);
    u.searchParams.set("view", currentView);
    history.replaceState(null, "", u.pathname + u.search);
  }

  function setViewMode(mode) {
    currentView = mode === "list" ? "list" : "map";
    const isList = currentView === "list";
    mapWorkspace.hidden = isList;
    listWorkspace.hidden = !isList;
    modeMapBtn.setAttribute("aria-pressed", String(!isList));
    modeListBtn.setAttribute("aria-pressed", String(isList));
    syncUrl();
    renderInspectorAndList();
  }

  modeMapBtn.addEventListener("click", () => setViewMode("map"));
  modeListBtn.addEventListener("click", () => setViewMode("list"));
  document.getElementById("ins-toggle-list")?.addEventListener("click", () => setViewMode("list"));

  function buildCourseSilhouettes(cfg, landmarkX) {
    const endX = canvasWidth - 940;
    const accents = {
      observatory: {
        left: `
          <circle cx="240" cy="222" r="168" stroke="#2548A8" stroke-width="1.1" stroke-dasharray="4 7" opacity="0.24"/>
          <circle cx="240" cy="222" r="112" stroke="#2548A8" stroke-width="1.4" opacity="0.32"/>
          <path d="M120 222V86l28-56 28 56v136M288 222V104l22-46 22 46v118" fill="rgba(37,72,168,0.09)"/>
          <path d="M120 222V358l28 56 28-56V222M288 222V340l22 46 22-46V222" fill="rgba(37,72,168,0.05)"/>
          <path d="M460 118c16-14 34-10 44 4c-12 2-20 8-28 18c-8-10-12-16-16-22Z" fill="#2548A8" opacity="0.28"/>
          <path d="M518 92c12-10 24-7 32 3c-9 1-16 6-22 13c-5-7-8-12-10-16Z" fill="#2548A8" opacity="0.2"/>`,
        right: `
          <circle cx="410" cy="222" r="176" stroke="#2548A8" stroke-width="1.1" stroke-dasharray="6 5" opacity="0.26"/>
          <path d="M140 222Q280 96 410 222T680 222" stroke="#2548A8" stroke-width="1.4" opacity="0.28"/>
          <path d="M140 222Q280 348 410 222T680 222" stroke="#1E293B" stroke-width="1" opacity="0.2"/>
          <rect x="360" y="172" width="100" height="100" stroke="#B8A06D" stroke-width="1.3" opacity="0.45" transform="rotate(45 410 222)"/>`,
      },
      telemetry: {
        left: `
          <circle cx="260" cy="222" r="170" stroke="#0E7490" stroke-width="1.2" stroke-dasharray="3 6" opacity="0.28"/>
          <circle cx="260" cy="222" r="96" stroke="#0E7490" stroke-width="1.6" opacity="0.34"/>
          <path d="M40 222h140l22-36 18 118 26-196 24 166 18-52h190" stroke="#0E7490" stroke-width="2.1" opacity="0.42"/>
          <path d="M40 222h140l22 36 18-118 26 196 24-166 18 52h190" stroke="#0E7490" stroke-width="1" opacity="0.16"/>`,
        right: `
          <path d="M90 222a160 160 0 0 1 320 0a160 160 0 0 1 320 0" stroke="#0E7490" stroke-width="1.4" opacity="0.3"/>
          <path d="M170 222a80 80 0 0 1 160 0a80 80 0 0 1 160 0" stroke="#0E7490" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.34"/>
          <path d="M90 222a160 160 0 0 0 320 0a160 160 0 0 0 320 0" stroke="#155E75" stroke-width="1" opacity="0.18"/>`,
      },
      mechanics: {
        left: `
          <circle cx="250" cy="222" r="154" stroke="#1E3A8A" stroke-width="2" stroke-dasharray="14 8" opacity="0.3"/>
          <circle cx="250" cy="222" r="92" stroke="#9A3412" stroke-width="1.4" opacity="0.36"/>
          <rect x="130" y="92" width="240" height="260" stroke="#1E3A8A" stroke-width="1.1" opacity="0.22"/>
          <path d="M130 310Q210 130 390 104" stroke="#1E3A8A" stroke-width="1.6" opacity="0.32"/>
          <path d="M130 134Q210 314 390 340" stroke="#9A3412" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.28"/>`,
        right: `
          <polygon points="410,64 560,222 410,380 260,222" fill="rgba(30,58,138,0.06)" stroke="#1E3A8A" stroke-width="1.4" opacity="0.35"/>
          <circle cx="410" cy="222" r="68" stroke="#9A3412" stroke-width="1.6" stroke-dasharray="8 6" opacity="0.4"/>
          <path d="M150 222h520M410 50v344" stroke="#1E3A8A" stroke-width="1" opacity="0.24"/>`,
      },
      flex: {
        left: `
          <path d="M30 172c70-56 140 56 210 0s140 56 210 0 140 56 210 0" stroke="#0284C7" stroke-width="2.4" opacity="0.36"/>
          <path d="M30 272c70 56 140-56 210 0s140-56 210 0 140-56 210 0" stroke="#B45309" stroke-width="1.6" opacity="0.32"/>
          <circle cx="240" cy="172" r="24" fill="rgba(2,132,199,0.1)" stroke="#0284C7" stroke-width="1.3"/>
          <circle cx="450" cy="272" r="24" fill="rgba(180,83,9,0.08)" stroke="#B45309" stroke-width="1.2"/>`,
        right: `
          <path d="M80 180c80-66 160 66 240 0s160 66 240 0 140 66 210 0" stroke="#0284C7" stroke-width="2" opacity="0.32"/>
          <path d="M80 264c80 66 160-66 240 0s160-66 240 0 140-66 210 0" stroke="#0369A1" stroke-width="1.3" stroke-dasharray="6 5" opacity="0.28"/>`,
      },
      vee: {
        left: `
          <polygon points="120,222 280,82 440,222" fill="rgba(49,46,129,0.07)" stroke="#312E81" stroke-width="1.3" opacity="0.34"/>
          <polygon points="120,222 280,362 440,222" fill="rgba(49,46,129,0.04)" stroke="#312E81" stroke-width="1" stroke-dasharray="4 4" opacity="0.28"/>
          <circle cx="280" cy="222" r="126" stroke="#B8A06D" stroke-width="1.3" opacity="0.4"/>`,
        right: `
          <path d="M120 96L410 348L700 96" stroke="#312E81" stroke-width="2" opacity="0.36"/>
          <path d="M220 182h380M290 244h240" stroke="#B8A06D" stroke-width="1.4" stroke-dasharray="5 5" opacity="0.45"/>
          <circle cx="410" cy="222" r="158" stroke="#312E81" stroke-width="1" opacity="0.24"/>`,
      },
    };
    const pack = accents[cfg.theme] || accents.observatory;
    return `
      <svg class="l1-block l1-silhouette" data-x="20" style="left:20px;width:740px;" viewBox="0 0 740 444" fill="none">${pack.left}</svg>
      <div class="l1-block l1-observatory-wrap" data-x="${landmarkX}" style="left:${landmarkX}px;">
        <img src="${cfg.landmarkImg}" alt="" class="l1-observatory-img" decoding="async" onerror="this.hidden=true">
      </div>
      <svg class="l1-block l1-silhouette" data-x="${endX}" style="left:${endX}px;width:820px;" viewBox="0 0 820 444" fill="none">${pack.right}</svg>
    `;
  }

  function buildCourseMap() {
    const cfg = getCourseCfg();
    const chs = cfg.chapters;
    if (!chs.some((c) => c.id === selectedId)) {
      selectedId = cfg.defaultId || chs[0].id;
    }

    document.body.dataset.courseTheme = cfg.theme || "observatory";
    document.body.dataset.mapVariant = cfg.mapVariant || "horizon";
    document.getElementById("map-course-code").textContent = cfg.code;
    document.getElementById("map-course-sub").textContent = cfg.subtitle;
    document.title = `SEMA · ${cfg.title}`;

    courseTabs.forEach((btn) => {
      if (btn.dataset.course === activeCourse) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    const spacing = 355;
    const startX = 240;
    const tailGap = 240;
    const extraLinks = cfg.extraLinks || [];
    const variant = cfg.mapVariant || "horizon";
    const isRadial = variant === "arena" || variant === "matrix";

    let exX = startX + chs.length * spacing + 40;
    let tailEndX = exX + extraLinks.length * tailGap;
    canvasWidth = isRadial ? 1180 : Math.max(3360, tailEndX + 360);
    canvas.classList.toggle("is-radial-canvas", isRadial);
    canvas.style.setProperty("--canvas-w", canvasWidth + "px");

    nodePositions = {};
    const radialTailCoords = [];
    if (isRadial) {
      const cx = 590;
      const cy = 240;
      const rx = 468;
      const ry = 192;
      const totalRing = chs.length + 1 + extraLinks.length;
      const angleAt = (i) => -Math.PI * 0.84 + (i / totalRing) * Math.PI * 2;
      chs.forEach((c, idx) => {
        const a = angleAt(idx);
        nodePositions[c.id] = {
          x: Math.round(cx + rx * Math.cos(a)),
          y: Math.round(cy + ry * Math.sin(a)),
          angle: a,
        };
      });
      const exA = angleAt(chs.length);
      radialTailCoords.push({ kind: "ex", x: Math.round(cx + rx * Math.cos(exA)), y: Math.round(cy + ry * Math.sin(exA)), angle: exA });
      extraLinks.forEach((_, tIdx) => {
        const a = angleAt(chs.length + 1 + tIdx);
        radialTailCoords.push({ kind: "res", x: Math.round(cx + rx * Math.cos(a)), y: Math.round(cy + ry * Math.sin(a)), angle: a });
      });
    } else {
      const yPattern = cfg.nodeY || [];
      chs.forEach((c, idx) => {
        nodePositions[c.id] = {
          x: startX + idx * spacing,
          y: yPattern[idx % yPattern.length] || (idx % 2 === 0 ? 148 : 328),
        };
      });
    }

    // 1. 构建 L0 众生行记项目书全景底纹
    const st = window.SEMA.getAtelierState ? window.SEMA.getAtelierState() : { bgSrc: "sema-atlas/home-flat-bg.jpg", attireSrc: "sema-atlas/home-scholar-ark.png" };
    const wm = cfg.watermarks || ["OBSERVATORY", "GLANCE // AI", "SHRINE +Y/-Y", "SWARM NET"];
    const letters = cfg.letters || ["R", "A", "S", "E"];
    if (isRadial) {
      l0.innerHTML = [
        `<img class="l0-bg-wash" src="${st.bgSrc}" alt="" decoding="async" onerror="this.hidden=true">`,
        `<div class="l0-grid"></div>`,
        `<div class="l0-big-letter" style="left:64px;top:38px;">${letters[0]}</div>`,
        `<div class="l0-big-letter" style="right:64px;bottom:34px;">${letters[1]}</div>`,
        `<div class="l0-watermark" style="left:590px;top:14px;transform:translateX(-50%);">${wm[0]} // RING ORBIT</div>`,
        `<div class="l0-axis-y" style="left:590px;"><span>+Y</span><span>0</span><span>-Y</span></div>`,
      ].join("");
    } else {
      const l0Parts = [
        `<img class="l0-bg-wash" src="${st.bgSrc}" alt="" decoding="async" onerror="this.hidden=true">`,
        `<img class="l0-mat-strip is-left" src="sema-atlas/mat-horizon-crowd.jpg" alt="" decoding="async" onerror="this.hidden=true">`,
        `<img class="l0-mat-strip is-mid" src="sema-atlas/mat-map-panorama.jpg" alt="" decoding="async" onerror="this.hidden=true">`,
        `<img class="l0-mat-strip is-right" src="sema-atlas/mat-telemetry-grid.jpg" alt="" decoding="async" onerror="this.hidden=true">`,
        `<div class="l0-grid"></div>`,
        `<div class="l0-infinity-tag" style="left:78px;"><span>&gt; ∞</span><i class="inf-slash"></i></div>`
      ];
      for (let i = 0; i < 4; i++) {
        const lx = Math.round(140 + i * (canvasWidth * 0.24));
        l0Parts.push(`<div class="l0-big-letter" style="left:${lx}px;top:${i % 2 === 0 ? 42 : 234}px;">${letters[i]}</div>`);
        l0Parts.push(`<div class="l0-watermark" style="left:${lx + 20}px;top:24px;">${wm[i % wm.length]}</div>`);
        l0Parts.push(`<div class="l0-axis-y" style="left:${lx + 340}px;"><span>+Y</span><span>0</span><span>-Y</span></div>`);
      }
      l0.innerHTML = l0Parts.join("");
    }

    // 2. 构建 L1 地标 / 围绕中心主视觉阵面：
    // - horizon (6145/6111/6123): 亮雾白滑块长卷 (01:02)，保持人物立绘与地标
    // - arena (6101) / matrix (5110): 居中圆形展开阵面 (01:20 剧场回廊 / 01:30 像素羽翼)，无正面碰撞人物立绘
    const landmarkX = Math.round(canvasWidth * 0.42 - 390);
    if (isRadial) {
      const stageImg = variant === "arena" ? "sema-atlas/mat-audience-rotunda.jpg" : "sema-atlas/mat-angel-wings.jpg";
      const stageCls = variant === "arena" ? "is-arena" : "is-matrix";
      l1.innerHTML = `
        <div class="l1-block l1-mat-stage ${stageCls} is-revealed is-radial-center" data-x="590">
          <img src="${stageImg}" alt="" decoding="async" onerror="this.hidden=true">
        </div>`;
    } else {
      const companionHtml = `
        <div class="l1-block l1-companion-wrap is-revealed" data-x="72" style="left:72px;">
          <img class="l1-companion-echo" src="${st.attireSrc}" alt="" decoding="async" onerror="this.hidden=true">
          <img class="l1-companion-main" src="${st.attireSrc}" alt="" decoding="async" onerror="this.hidden=true">
        </div>
        <div class="l1-block l1-companion-wrap" data-x="${landmarkX + 470}" style="left:${landmarkX + 470}px;">
          <img class="l1-companion-echo" src="${st.attireSrc}" alt="" decoding="async" onerror="this.hidden=true">
          <img class="l1-companion-main" src="${st.attireSrc}" alt="" decoding="async" onerror="this.hidden=true">
        </div>
        <div class="l1-block l1-mat-motif is-shrine" data-x="${canvasWidth - 780}" style="left:${canvasWidth - 780}px;">
          <img src="sema-atlas/mat-shrine-mirror.jpg" alt="" decoding="async" onerror="this.hidden=true">
        </div>`;
      l1.innerHTML = buildCourseSilhouettes(cfg, landmarkX) + companionHtml;
    }
    syncMapAtelier();

    // 3. 构建 L2 随地图向右拖动依次展开的「众生行记 2D 建筑/星轨/观测塔图窗」画框
    const ARCH_GALLERY = {
      observatory: [
        { img: "sema-atlas/mat-map-panorama.jpg", label: "ARCH-01 // LATERANO RADAR", pos: "36% 24%" },
        { img: "sema-atlas/home-flat-bg.jpg", label: "ARCH-02 // ROSE COLONNADE", pos: "68% 48%" },
        { img: "sema-atlas/mat-shrine-mirror.jpg", label: "ARCH-03 // SHRINE MIRROR AXIS", pos: "52% 28%" },
        { img: "sema-atlas/event-semester-bg.jpg", label: "ARCH-04 // TELEMETRY TOWER", pos: "52% 48%" },
        { img: "sema-atlas/mat-horizon-crowd.jpg", label: "ARCH-05 // SANCTUARY SILHOUETTE", pos: "58% 36%" },
        { img: "sema-atlas/map-6145-observatory.jpg", label: "ARCH-06 // INVERTED SPIRE", pos: "50% 68%" },
        { img: "sema-atlas/mat-telemetry-grid.jpg", label: "ARCH-07 // MATRIX DATUM", pos: "64% 32%" },
        { img: "sema-atlas/mat-map-panorama.jpg", label: "ARCH-08 // ORBITAL GLOBE", pos: "82% 24%" },
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "EX // CITADEL TERMINAL", pos: "50% 66%" },
      ],
      telemetry: [
        { img: "sema-atlas/map-6111-signal.jpg", label: "TELE-01 // WAVE SPIRE", pos: "50% 34%" },
        { img: "sema-atlas/mat-map-panorama.jpg", label: "TELE-02 // PARABOLIC DISH", pos: "36% 24%" },
        { img: "sema-atlas/specimen-instrument.jpg", label: "TELE-03 // COIL FOLIO", pos: "52% 52%" },
        { img: "sema-atlas/mat-telemetry-grid.jpg", label: "TELE-04 // HARMONIC STAR", pos: "68% 26%" },
        { img: "sema-atlas/map-6111-signal.jpg", label: "TELE-05 // BRIDGE REFLECTION", pos: "50% 66%" },
        { img: "sema-atlas/event-semester-bg.jpg", label: "TELE-06 // GANTRY DOME", pos: "22% 68%" },
        { img: "sema-atlas/mat-horizon-crowd.jpg", label: "TELE-07 // SANCTUARY SILHOUETTE", pos: "58% 36%" },
        { img: "sema-atlas/map-6145-observatory.jpg", label: "TELE-08 // ORBITAL SPIRE", pos: "50% 34%" },
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "EX // ANALOG BLUEPRINT", pos: "50% 34%" },
      ],
      mechanics: [
        { img: "sema-atlas/map-6101-relics.jpg", label: "MFG-01 // ACTUATOR SPIRE", pos: "50% 30%" },
        { img: "sema-atlas/mat-audience-rotunda.jpg", label: "MFG-02 // PRECISION ROTUNDA", pos: "50% 42%" },
        { img: "sema-atlas/event-semester-bg.jpg", label: "MFG-03 // GANTRY TRUSS", pos: "22% 68%" },
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "MFG-04 // CANTILEVER BAY", pos: "50% 34%" },
        { img: "sema-atlas/map-6101-relics.jpg", label: "MFG-05 // DATUM ARC -Y", pos: "50% 66%" },
        { img: "sema-atlas/mat-shrine-mirror.jpg", label: "MFG-06 // ARCHIVE ELEVATION", pos: "50% 34%" },
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "MFG-07 // QA PROJECTION", pos: "50% 66%" },
        { img: "sema-atlas/specimen-instrument.jpg", label: "MFG-08 // SPECIMEN MANUAL", pos: "58% 62%" },
        { img: "sema-atlas/mat-telemetry-grid.jpg", label: "EX // TOLERANCE AXIS", pos: "62% 38%" },
      ],
      flex: [
        { img: "sema-atlas/map-6123-flex.jpg", label: "FLEX-01 // LAMINATE PEEL", pos: "34% 28%" },
        { img: "sema-atlas/mat-shrine-mirror.jpg", label: "FLEX-02 // SERPENTINE AXIS", pos: "50% 44%" },
        { img: "sema-atlas/map-6123-flex.jpg", label: "FLEX-03 // VEIN TRACE", pos: "66% 32%" },
        { img: "sema-atlas/mat-horizon-crowd.jpg", label: "FLEX-04 // HALFTONE CITADEL", pos: "72% 42%" },
        { img: "sema-atlas/home-flat-bg.jpg", label: "FLEX-05 // LATERANO FILIGREE", pos: "68% 48%" },
        { img: "sema-atlas/specimen-instrument.jpg", label: "FLEX-06 // BENCH FOLIO", pos: "54% 56%" },
        { img: "sema-atlas/mat-map-panorama.jpg", label: "FLEX-07 // FLUID SUBSTRATE", pos: "82% 72%" },
        { img: "sema-atlas/map-6111-signal.jpg", label: "FLEX-08 // TRANSDUCER WAVE", pos: "50% 34%" },
        { img: "sema-atlas/map-6145-observatory.jpg", label: "EX // HYDROGEL SPIRE", pos: "50% 34%" },
      ],
      vee: [
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "VEE-01 // DRAFTING WING", pos: "50% 34%" },
        { img: "sema-atlas/mat-map-panorama.jpg", label: "VEE-02 // OBSERVATION DISH", pos: "36% 24%" },
        { img: "sema-atlas/map-5110-blueprint.jpg", label: "VEE-03 // VEE REFLECTION", pos: "50% 66%" },
        { img: "sema-atlas/mat-angel-wings.jpg", label: "VEE-04 // WING MATRIX", pos: "50% 42%" },
        { img: "sema-atlas/home-flat-bg.jpg", label: "VEE-05 // ROSE WINDOW", pos: "68% 48%" },
        { img: "sema-atlas/mat-shrine-mirror.jpg", label: "VEE-06 // SHRINE SYMMETRY", pos: "52% 28%" },
        { img: "sema-atlas/event-semester-bg.jpg", label: "VEE-07 // SYSTEM SPIRE", pos: "52% 48%" },
        { img: "sema-atlas/mat-telemetry-grid.jpg", label: "EX // CAPSTONE ELEVATION", pos: "68% 28%" },
      ],
    };
    const gallery = ARCH_GALLERY[cfg.theme] || ARCH_GALLERY.observatory;
    if (isRadial) {
      l2.innerHTML = "";
      l3.setAttribute("viewBox", `0 0 ${canvasWidth} 480`);
      l3.style.width = canvasWidth + "px";

      const accent = getComputedStyle(document.body).getPropertyValue("--mp-cobalt").trim() || "#1E3A8A";
      const ringColor = variant === "arena" ? "#8B2635" : accent;
      const cx = 590;
      const cy = 240;
      const ringPoints = [
        ...chs.map((c) => `${nodePositions[c.id].x},${nodePositions[c.id].y}`),
        ...radialTailCoords.map((t) => `${t.x},${t.y}`),
      ].join(" ");
      const svgParts = [
        `<ellipse cx="${cx}" cy="${cy}" rx="468" ry="192" fill="none" stroke="${ringColor}" stroke-width="1.3" stroke-dasharray="6 5" opacity="0.45"/>`,
        `<ellipse cx="${cx}" cy="${cy}" rx="205" ry="96" fill="none" stroke="${accent}" stroke-width="1.1" opacity="0.34"/>`,
        `<polygon points="${ringPoints}" fill="none" stroke="${variant === "arena" ? "#1E293B" : accent}" stroke-width="1.5" opacity="0.42"/>`,
        `<line x1="${cx - 520}" y1="${cy}" x2="${cx + 520}" y2="${cy}" stroke="#1E293B" stroke-width="0.9" stroke-dasharray="4 7" opacity="0.24"/>`,
      ];
      [...chs.map((c) => ({ ...nodePositions[c.id], stroke: accent })), ...radialTailCoords.map((t) => ({ ...t, stroke: t.kind === "ex" ? "#8B2635" : "#5C7496" }))].forEach((pt) => {
        const ix = Math.round(cx + 185 * Math.cos(pt.angle));
        const iy = Math.round(cy + 86 * Math.sin(pt.angle));
        svgParts.push(`<line class="l3-branch-line is-revealed" x1="${ix}" y1="${iy}" x2="${pt.x}" y2="${pt.y}" stroke="${pt.stroke}" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.58"/>`);
        svgParts.push(`<circle cx="${ix}" cy="${iy}" r="3" fill="${pt.stroke}" opacity="0.78"/>`);
      });
      l3.innerHTML = svgParts.join("");
    } else {
      const winPositions = chs.map((ch, idx) => {
        const p = nodePositions[ch.id];
        const item = gallery[idx % gallery.length];
        const nodeIsUpper = p.y < 240;
        const top = nodeIsUpper ? (316 + (idx % 2) * 18) : (26 + (idx % 2) * 20);
        const w = idx % 3 === 1 ? 236 : 208;
        const h = idx % 2 === 0 ? 114 : 102;
        const left = Math.max(210, p.x - Math.round(w * 0.42) + (idx % 2 === 0 ? 18 : -14));
        return { left, top, w, h, img: item.img, pos: item.pos, tag: `${item.label} · ${ch.code}`, altDir: idx % 2 === 0 ? "top" : "bot" };
      });
      const exGalleryItem = gallery[chs.length % gallery.length];
      winPositions.push({
        left: Math.min(canvasWidth - 280, startX + chs.length * spacing - 90),
        top: 30,
        w: 232,
        h: 112,
        img: exGalleryItem.img,
        pos: exGalleryItem.pos,
        tag: `${exGalleryItem.label}`,
        altDir: "top",
      });

      extraLinks.forEach((ext, tIdx) => {
        const tx = exX + (tIdx + 1) * tailGap;
        const item = gallery[(chs.length + 1 + tIdx) % gallery.length];
        const upperNode = tIdx % 2 === 0;
        const top = upperNode ? 316 : 28;
        winPositions.push({
          left: Math.max(210, tx - 94),
          top,
          w: 204,
          h: 102,
          img: item.img,
          pos: item.pos,
          tag: `${item.label} · ARC-0${tIdx + 1}`,
          altDir: upperNode ? "bot" : "top",
        });
      });

      const l2Html = winPositions.map((w, idx) => `
        <div class="l2-window l2-dir-${w.altDir}" data-x="${w.left}" style="left:${w.left}px;top:${w.top}px;width:${w.w}px;height:${w.h}px;--l2-p:1;">
          <div class="l2-cel-fill is-tone-${idx % 4}" aria-hidden="true"></div>
          <img src="${w.img}" alt="" decoding="async" style="object-position:${w.pos};" onerror="this.hidden=true">
          <span class="l2-crosshair" aria-hidden="true"></span>
          <span class="l2-win-tag">${w.tag}</span>
        </div>
        <div class="l2-shard" data-x="${w.left - 24}" style="left:${w.left - 24}px;top:${w.top + 14}px;width:16px;height:16px;--l2-p:1;"></div>
      `).join("");
      l2.innerHTML = l2Html;

      const railY = 240;
      const railEndX = tailEndX + 110;
      l3.setAttribute("viewBox", `0 0 ${canvasWidth} 480`);
      l3.style.width = canvasWidth + "px";

      const accent = getComputedStyle(document.body).getPropertyValue("--mp-cobalt").trim() || "#2548A8";
      let mainRailSvg = `<line x1="90" y1="${railY}" x2="${railEndX}" y2="${railY}" stroke="#1E293B" stroke-width="1.8" opacity="0.48"/>`;
      if (cfg.railMode === "pulse") {
        const mid = Math.round(canvasWidth * 0.44);
        mainRailSvg = `<polyline points="90,${railY} ${mid - 160},${railY} ${mid - 135},${railY - 14} ${mid - 110},${railY} ${mid - 86},${railY + 18} ${mid - 64},${railY - 128} ${mid - 42},${railY + 92} ${mid - 20},${railY} ${mid + 20},${railY - 22} ${mid + 56},${railY} ${railEndX},${railY}" fill="none" stroke="${accent}" stroke-width="2" opacity="0.62"/>`;
      } else if (cfg.railMode === "serpentine") {
        const segs = [];
        for (let x = 90; x < railEndX - 50; x += 240) {
          segs.push(`Q ${x + 60},${railY - 28} ${x + 120},${railY} T ${x + 240},${railY}`);
        }
        mainRailSvg = `<path d="M 90,${railY} ${segs.join(" ")}" fill="none" stroke="${accent}" stroke-width="2" opacity="0.52"/>`;
      } else if (cfg.railMode === "vee") {
        const midX = Math.round(startX + ((chs.length - 1) * spacing) / 2);
        mainRailSvg += `<polyline points="${startX},${railY} ${midX},366 ${startX + (chs.length - 1) * spacing},${railY}" fill="none" stroke="${accent}" stroke-width="1.4" stroke-dasharray="6 5" opacity="0.42"/>`;
      }

      const svgParts = [
        mainRailSvg,
        `<line x1="90" y1="${railY - 5}" x2="${railEndX}" y2="${railY - 5}" stroke="${accent}" stroke-width="0.9" stroke-dasharray="5 8" opacity="0.3"/>`,
        `<circle cx="90" cy="${railY}" r="4.5" fill="#1E293B"/>`,
      ];

      for (const c of chs) {
        const p = nodePositions[c.id];
        const dy = p.y < railY ? -1 : 1;
        const elbowY = railY + dy * 38;
        svgParts.push(`<polyline class="l3-branch-line" data-x="${p.x}" points="${p.x - 28},${railY} ${p.x},${elbowY} ${p.x},${p.y}" fill="none" stroke="${accent}" stroke-width="1.7" opacity="0.74"/>`);
        svgParts.push(`<circle cx="${p.x - 28}" cy="${railY}" r="3.5" fill="${accent}"/>`);
      }

      svgParts.push(`<polyline class="l3-branch-line" data-x="${exX}" points="${exX - 55},${railY} ${exX},${railY + 45} ${exX},335" fill="none" stroke="#8B2635" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.82"/>`);
      svgParts.push(`<circle cx="${exX - 55}" cy="${railY}" r="4" fill="#8B2635"/>`);

      extraLinks.forEach((_, tIdx) => {
        const tx = exX + (tIdx + 1) * tailGap;
        const upperNode = tIdx % 2 === 0;
        const ty = upperNode ? 138 : 336;
        const elbowY = railY + (upperNode ? -38 : 38);
        svgParts.push(`<polyline class="l3-branch-line" data-x="${tx}" points="${tx - 26},${railY} ${tx},${elbowY} ${tx},${ty}" fill="none" stroke="#5C7496" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.78"/>`);
        svgParts.push(`<circle cx="${tx - 26}" cy="${railY}" r="3.5" fill="#B9A372" stroke="#1E293B" stroke-width="0.8"/>`);
      });
      l3.innerHTML = svgParts.join("");
    }

    // 5. 构建 L4 真实章节节点 + EX 节点
    l4.replaceChildren();
    for (const ch of chs) {
      const p = nodePositions[ch.id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-node";
      btn.dataset.ch = ch.id;
      btn.dataset.state = ch.id === selectedId ? "selected" : "normal";
      btn.style.left = p.x + "px";
      btn.style.top = p.y + "px";
      btn.setAttribute("role", "listitem");

      const pin = document.createElement("span");
      pin.className = "node-pin-wrap";
      pin.setAttribute("aria-hidden", "true");
      pin.innerHTML = `<span class="node-dot"></span>`;

      const plate = document.createElement("span");
      plate.className = "node-plate";

      const head = document.createElement("span");
      head.className = "node-head";
      head.innerHTML = `<span class="node-code">${ch.code}</span><span class="node-range">${ch.bookRange}</span>`;

      const body = document.createElement("span");
      body.className = "node-body";
      const name = document.createElement("span");
      name.className = "node-name";
      name.textContent = ch.shortTitle;
      body.append(name);

      if (ch.isPriority) {
        const flag = document.createElement("span");
        flag.className = "node-flag";
        flag.textContent = "考试核心节点";
        body.append(flag);
      }

      plate.append(head, body);
      btn.append(pin, plate);

      btn.addEventListener("click", () => {
        selectedId = ch.id;
        syncUrl();
        updateNodeStates();
        renderInspectorAndList();
        syncLocateDropdownUI();
        window.SEMA.saveLastRoute({
          label: `${cfg.code} · ${ch.code}`,
          href: ch.href,
          course: cfg.code,
          chapterId: ch.id,
        });
      });
      l4.append(btn);
    }

    tailNodes = [];
    const exCoord = isRadial ? radialTailCoords[0] : { x: exX, y: 335 };
    const ex = document.createElement("a");
    ex.className = "map-node is-branch-ex";
    ex.href = cfg.exNode.href;
    ex.dataset.tailId = "tail-ex";
    ex.style.left = exCoord.x + "px";
    ex.style.top = exCoord.y + "px";
    ex.setAttribute("role", "listitem");
    ex.innerHTML = `
      <span class="node-pin-wrap" aria-hidden="true"><span class="node-dot"></span></span>
      <span class="node-plate">
        <span class="node-head"><span class="node-code">${cfg.exNode.code}</span><span class="node-range">${cfg.exNode.tag}</span></span>
        <span class="node-body"><span class="node-name">${cfg.exNode.title} →</span></span>
      </span>`;
    l4.append(ex);
    tailNodes.push({ id: "tail-ex", code: cfg.exNode.code, title: cfg.exNode.title, tag: cfg.exNode.tag, kind: "ex", x: exCoord.x, el: ex });

    extraLinks.forEach((ext, tIdx) => {
      const coord = isRadial
        ? radialTailCoords[tIdx + 1]
        : { x: exX + (tIdx + 1) * tailGap, y: tIdx % 2 === 0 ? 138 : 336 };
      const resCode = `ARC-0${tIdx + 1}`;
      const tailId = `tail-arc-${tIdx + 1}`;
      const res = document.createElement("a");
      res.className = "map-node is-branch-res";
      res.href = ext.href;
      res.dataset.tailId = tailId;
      res.style.left = coord.x + "px";
      res.style.top = coord.y + "px";
      res.setAttribute("role", "listitem");
      res.innerHTML = `
        <span class="node-pin-wrap" aria-hidden="true"><span class="node-dot"></span></span>
        <span class="node-plate">
          <span class="node-head"><span class="node-code">${resCode}</span><span class="node-range">配套资料</span></span>
          <span class="node-body"><span class="node-name">${ext.label} →</span></span>
        </span>`;
      l4.append(res);
      tailNodes.push({ id: tailId, code: resCode, title: ext.label, tag: "配套资料", kind: "res", x: coord.x, el: res });
    });

    buildLocateDropdownMenu();
    syncMotionBtn();
  }

  function updateNodeStates() {
    l4.querySelectorAll(".map-node[data-ch]").forEach((btn) => {
      btn.dataset.state = btn.dataset.ch === selectedId ? "selected" : "normal";
    });
  }

  function getTopicRange(chId) {
    if (activeCourse !== "BME6145" || !topicsData?.sets) return null;
    return topicsData.sets.find((s) => s.id === chId) || null;
  }

  function renderInspectorAndList() {
    const cfg = getCourseCfg();
    const ch = cfg.chapters.find((c) => c.id === selectedId) || cfg.chapters[0];
    const tSet = getTopicRange(ch.id);
    const bookText = tSet?.book ? `教材 p${tSet.book[0]}–${tSet.book[1]}` : ch.bookRange;
    const slidesText = tSet?.slides?.length
      ? tSet.slides.map((s) => `${s[0]} (p${s[1]}–${s[2]})`).join(" · ")
      : ch.slides.join(" · ");
    const hwText = (tSet?.hw?.length ? tSet.hw : ch.hw).join(", ") || "本章无独立 HW";

    document.getElementById("ins-code").textContent = ch.code;
    document.getElementById("ins-range").textContent = bookText;
    document.getElementById("ins-slides").textContent = slidesText;
    document.getElementById("ins-title").textContent = ch.title;
    document.getElementById("ins-note").textContent = ch.note;

    document.getElementById("ins-open-chapter").href = ch.href;
    const openSample = document.getElementById("ins-open-sample");
    if (openSample) openSample.hidden = true;
    const extraWrap = document.getElementById("ins-extra-links");
    if (extraWrap) extraWrap.replaceChildren();

    const ul = document.getElementById("chapter-list-ul");
    ul.replaceChildren();
    for (const item of cfg.chapters) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "list-ch-btn";
      btn.setAttribute("aria-current", String(item.id === ch.id));
      btn.innerHTML = `<span>${item.title}</span><small>${item.bookRange}</small>`;
      btn.addEventListener("click", () => {
        selectedId = item.id;
        syncUrl();
        updateNodeStates();
        renderInspectorAndList();
      });
      li.append(btn);
      ul.append(li);
    }

    document.getElementById("list-course-note").textContent = `${cfg.code} 真实目录`;
    document.getElementById("list-ch-code").textContent = ch.code;
    document.getElementById("list-ch-title").textContent = ch.title;
    document.getElementById("list-ch-specs").innerHTML = `
      <dt>真实章名</dt><dd>${ch.title}</dd>
      <dt>范围 / 讲次</dt><dd>${bookText} · ${slidesText}</dd>
      <dt>关联练习</dt><dd>${hwText}</dd>
      <dt>说明</dt><dd>${ch.note}</dd>
    `;

    const actions = document.getElementById("list-ch-actions");
    actions.replaceChildren();
    const a1 = document.createElement("a");
    a1.className = "ins-btn ins-btn-primary";
    a1.href = ch.href;
    a1.textContent = `打开 ${ch.code} 本章精讲 →`;
    actions.append(a1);
    const sep = document.createElement("span");
    sep.className = "list-actions-divider";
    sep.textContent = "全课通用：";
    actions.append(sep);
    const a3 = document.createElement("a");
    a3.className = "ins-btn";
    a3.href = cfg.exNode.href;
    a3.textContent = `${cfg.exNode.title} (EX)`;
    actions.append(a3);
    for (const ex of cfg.extraLinks || []) {
      const ax = document.createElement("a");
      ax.className = "ins-btn";
      ax.href = ex.href;
      ax.textContent = ex.label;
      actions.append(ax);
    }
  }

  // 滑入视口渐进动画调度（0-120ms L1 -> 120-480ms L2 建筑画框展开 -> 280-520ms L3）
  let parallaxQueued = false;

  function updateParallaxAndReveal() {
    parallaxQueued = false;
    const sx = viewport.scrollLeft;
    const maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    const ratio = sx / maxScroll;

    l1.style.setProperty("--parallax-x", Math.round(sx * 0.22) + "px");
    l2.style.setProperty("--parallax-l2", Math.round(sx * 0.08) + "px");

    const segIdx = ratio < 0.32 ? 0 : ratio < 0.68 ? 1 : 2;
    scrubBtns.forEach((b, i) => b.classList.toggle("is-active", i === segIdx));

    const reduceMotion = window.SEMA.isReducedMotion();
    const vw = viewport.clientWidth || 1280;
    const viewLeft = sx - 140;
    const viewRight = sx + vw - 16;

    // 随地图横向拖动持续计算每个画框从无到有（--l2-p: 0 -> 1）渐进放大的实时比例
    document.querySelectorAll(".l2-window,.l2-shard").forEach((el) => {
      const ex = Number(el.dataset.x || el.offsetLeft || 0);
      const screenLeft = ex - sx * 0.92;
      let p = 0;
      if (reduceMotion) {
        p = screenLeft <= vw * 0.95 && screenLeft + (el.offsetWidth || 220) >= -80 ? 1 : 0;
        el.classList.add("is-instant");
      } else {
        el.classList.remove("is-instant");
        const startEdge = vw * 0.97;
        const fullEdge = vw * 0.54;
        if (screenLeft >= startEdge) p = 0;
        else if (screenLeft <= fullEdge) p = 1;
        else p = (startEdge - screenLeft) / Math.max(1, startEdge - fullEdge);
      }
      el.style.setProperty("--l2-p", p.toFixed(3));
      el.classList.toggle("is-revealed", p >= 0.08);
    });

    document.querySelectorAll(".l1-block,.l3-branch-line").forEach((el) => {
      const ex = Number(el.dataset.x || el.offsetLeft || 0);
      const ew = el.offsetWidth || 220;
      if (ex + ew >= viewLeft && ex <= viewRight) {
        if (reduceMotion) el.classList.add("is-instant");
        else el.classList.remove("is-instant");
        el.classList.add("is-revealed");
      }
    });
  }

  viewport.addEventListener("scroll", () => {
    if (!parallaxQueued) {
      parallaxQueued = true;
      requestAnimationFrame(updateParallaxAndReveal);
    }
  }, { passive: true });

  let pointerDown = false;
  let startX = 0;
  let startScroll = 0;
  let dragged = false;

  viewport.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".map-node")) return;
    pointerDown = true;
    dragged = false;
    startX = e.clientX;
    startScroll = viewport.scrollLeft;
    viewport.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!pointerDown) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) dragged = true;
    if (dragged) viewport.scrollLeft = startScroll - dx;
  });

  window.addEventListener("pointerup", () => {
    if (!pointerDown) return;
    pointerDown = false;
    viewport.classList.remove("is-dragging");
  });

  viewport.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      viewport.scrollLeft += e.deltaY * 1.15;
    }
  }, { passive: false });

  viewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      viewport.scrollBy({ left: 260, behavior: window.SEMA.isReducedMotion() ? "auto" : "smooth" });
    } else if (e.key === "ArrowLeft") {
      viewport.scrollBy({ left: -260, behavior: window.SEMA.isReducedMotion() ? "auto" : "smooth" });
    }
  });

  const PRIORITY_CYCLES = {
    BME6145: ["c4", "c2", "c5", "c7"],
    BME6111: ["n07", "n03", "n08"],
    BME6101: ["l09iii", "l04i", "l11"],
    BME6123: ["l03", "l07", "l04"],
    BME5110: ["l1", "l7", "l9", "l11"],
  };

  function pulseNodePing(chId) {
    const node = l4.querySelector(`.map-node[data-ch="${chId}"], .map-node[data-tail-id="${chId}"]`);
    if (!node) return;
    node.classList.remove("is-locate-ping");
    void node.offsetWidth;
    node.classList.add("is-locate-ping");
    window.setTimeout(() => node.classList.remove("is-locate-ping"), 950);
  }

  function setLocateOpen(open) {
    if (!locateMenu || !locateBtn) return;
    locateMenu.hidden = !open;
    locateBtn.setAttribute("aria-expanded", String(open));
  }

  function syncLocateDropdownUI() {
    const cfg = getCourseCfg();
    const cur = cfg.chapters.find((c) => c.id === selectedId) || cfg.chapters[0];
    if (locateBtnText && cur) {
      locateBtnText.textContent = `章节定位 · ${cur.code} ${cur.shortTitle}`;
    }
    if (locateMenu) {
      locateMenu.querySelectorAll(".locate-menu-item[data-ch-id]").forEach((btn) => {
        btn.setAttribute("aria-current", String(btn.dataset.chId === cur?.id));
      });
    }
  }

  function scrollToTailNode(tailItem) {
    if (!tailItem) return;
    setLocateOpen(false);
    if (currentView === "list") setViewMode("map");
    const targetLeft = Math.max(0, tailItem.x - viewport.clientWidth * 0.52);
    viewport.scrollTo({
      left: targetLeft,
      behavior: window.SEMA.isReducedMotion() ? "auto" : "smooth",
    });
    pulseNodePing(tailItem.id);
  }

  function buildLocateDropdownMenu() {
    if (!locateMenu) return;
    const cfg = getCourseCfg();
    const prioritySet = new Set(PRIORITY_CYCLES[activeCourse] || [cfg.defaultId]);
    locateMenu.replaceChildren();

    const head = document.createElement("div");
    head.className = "locate-menu-head";
    head.textContent = `${cfg.code} // 点击章节滑动定位`;
    locateMenu.append(head);

    cfg.chapters.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "locate-menu-item";
      btn.setAttribute("role", "menuitem");
      btn.dataset.chId = ch.id;
      const isPrio = ch.isPriority || prioritySet.has(ch.id);
      const tagClass = isPrio ? "locate-item-tag is-priority" : "locate-item-tag";
      const tagText = isPrio ? "重点" : ch.bookRange;
      btn.innerHTML =
        `<span class="locate-item-code">${ch.code}</span>` +
        `<span class="locate-item-title">${ch.shortTitle}</span>` +
        `<span class="${tagClass}">${tagText}</span>`;
      btn.addEventListener("click", () => {
        setLocateOpen(false);
        scrollToChapter(ch.id, true, true);
      });
      locateMenu.append(btn);
    });

    if (tailNodes.length) {
      const subHead = document.createElement("div");
      subHead.className = "locate-menu-group";
      subHead.textContent = "末端支线与配套资料";
      locateMenu.append(subHead);

      tailNodes.forEach((tn) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `locate-menu-item ${tn.kind === "ex" ? "is-tail-ex" : "is-tail-res"}`;
        btn.setAttribute("role", "menuitem");
        btn.dataset.tailId = tn.id;
        btn.innerHTML =
          `<span class="locate-item-code">${tn.code}</span>` +
          `<span class="locate-item-title">${tn.title}</span>` +
          `<span class="locate-item-tag">${tn.tag}</span>`;
        btn.addEventListener("click", () => scrollToTailNode(tn));
        locateMenu.append(btn);
      });
    }

    syncLocateDropdownUI();
  }

  function scrollToChapter(chId, smooth = true, ping = false) {
    const cfg = getCourseCfg();
    const ch = cfg.chapters.find((c) => c.id === chId) || cfg.chapters[0];
    const pos = nodePositions[ch.id];
    if (!ch || !pos) return;
    selectedId = ch.id;
    syncUrl();
    updateNodeStates();
    renderInspectorAndList();
    syncLocateDropdownUI();
    if (currentView === "list") setViewMode("map");
    const targetLeft = Math.max(0, pos.x - viewport.clientWidth * 0.45);
    viewport.scrollTo({
      left: targetLeft,
      behavior: (!smooth || window.SEMA.isReducedMotion()) ? "auto" : "smooth",
    });
    if (ping) pulseNodePing(ch.id);
  }

  if (locateBtn) {
    locateBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setLocateOpen(locateMenu ? locateMenu.hidden : false);
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (locateDropdown && !locateDropdown.contains(e.target)) {
      setLocateOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && locateMenu && !locateMenu.hidden) {
      setLocateOpen(false);
      locateBtn?.focus();
    }
  });

  scrubBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const seg = Number(btn.dataset.seg);
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const target = seg === 0 ? 0 : seg === 1 ? Math.round(maxScroll * 0.44) : maxScroll;
      viewport.scrollTo({
        left: target,
        behavior: window.SEMA.isReducedMotion() ? "auto" : "smooth",
      });
    });
  });

  // 底部五科切换：取消旧动画并直接重绘对应科目的横向长卷与专属地标
  courseTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextCourse = btn.dataset.course;
      if (!nextCourse || nextCourse === activeCourse || !window.SEMA.COURSE_MAPS[nextCourse]) return;
      activeCourse = nextCourse;
      selectedId = window.SEMA.COURSE_MAPS[activeCourse].defaultId || "";
      buildCourseMap();
      setViewMode(currentView);
      requestAnimationFrame(() => {
        scrollToChapter(selectedId, false);
        updateParallaxAndReveal();
      });
    });
  });

  buildCourseMap();
  setViewMode(currentView);
  requestAnimationFrame(() => {
    scrollToChapter(selectedId, false);
    updateParallaxAndReveal();
  });

  window.SEMA.fetchBME6145Topics().then((data) => {
    topicsData = data;
    renderInspectorAndList();
  });
})();
