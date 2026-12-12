(() => {
  "use strict";

  const workbenchAnchors = new Set([
    "today", "progress", "review", "materials", "recall", "summary",
    "study-plan", "all-courses", "catalog", "storage-note",
    "bme6123", "bme6145", "bme6111", "bme6101", "bme5110",
  ]);
  const anchor = location.hash.slice(1);
  if (workbenchAnchors.has(anchor) || new URLSearchParams(location.search).has("day")) {
    location.replace("study-workbench.html" + location.search + location.hash);
    return;
  }

  const time = document.getElementById("lobby-time");
  function updateTime() {
    const now = new Date();
    if (!time) return;
    time.dateTime = now.toISOString();
    time.textContent = window.SEMA
      ? window.SEMA.formatShanghaiDateTime()
      : new Intl.DateTimeFormat("zh-CN", {
          timeZone: "Asia/Shanghai",
          month: "numeric",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now);
  }
  updateTime();
  window.setInterval(updateTime, 30000);

  if (!window.SEMA) return;

  const motionBtn = document.getElementById("motion-toggle");
  let lobbyLive2D = null;
  function syncMotionBtn() {
    const reduced = window.SEMA.isReducedMotion();
    if (!motionBtn) return;
    motionBtn.setAttribute("aria-pressed", String(reduced));
    motionBtn.textContent = reduced ? "动效：已减弱" : "动效：标准";
  }
  if (motionBtn) {
    motionBtn.addEventListener("click", () => {
      const next = window.SEMA.isReducedMotion() ? "full" : "reduce";
      window.SEMA.setMotionPreference(next);
      syncMotionBtn();
      if (lobbyLive2D) lobbyLive2D.setEnabled(currentAttire === "indigo");
    });
    syncMotionBtn();
  }

  // 三层独立鼠标视差（远景拱廊 -> 立绘专属背景 -> 人物姿势/风衣）
  let parallaxRaf = 0;
  window.addEventListener("pointermove", (e) => {
    if (window.SEMA.isReducedMotion() || e.pointerType !== "mouse") return;
    if (parallaxRaf) return;
    const cx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const cy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    parallaxRaf = requestAnimationFrame(() => {
      parallaxRaf = 0;
      document.documentElement.style.setProperty("--px", cx.toFixed(3));
      document.documentElement.style.setProperty("--py", cy.toFixed(3));
    });
  }, { passive: true });

  // 点击立绘与圣所场景互动 + 周期性巡行踱步演艺
  const talkBtn = document.getElementById("char-talk-btn");
  const charRig = document.getElementById("char-rig");
  const charBackdrop = document.getElementById("char-backdrop");
  const talkBox = document.getElementById("char-dialogue");
  const talkText = document.getElementById("char-dialogue-text");
  const talkLive = document.getElementById("char-dialogue-live");
  const stateLabel = document.getElementById("scene-state-label");
  const patrolBtn = document.getElementById("scene-patrol-btn");

  const linesByAttire = {
    formal: [
      "初见态 · 仪表和沙漏都按规范校好了。先通读 BME6145 CH04 p74，再按章节图依次展开。",
      "每完成一组今日复习任务，好感度与着装阶段都会随之推进，先从手头的推导题开始吧。",
      "公式先自己手算一遍，再去资料档案核对原页，流程越严密越不易出错。"
    ],
    strap: [
      "默契态 · 任务推进了这么多，风衣搭在肩上也没关系吧？先把 CH04 p74 拿稳，其余的长卷我带你顺过去。",
      "暴雨后的观测长堤风刚好……别只盯着看，点右上「进入活动」，五门课的蓝图已经挂在终端上了。",
      "掌中的黄铜星盘与圣所共振了——把难点拆开逐个击破，搞定之后有的是余裕。"
    ],
    indigo: [
      "信赖态 · 透明凝胶顺着肩臂慢了下来……既然站得这么近，不如过来看看它贴在胸前勒出的轮廓？",
      "深海的水汽和圣所的暖风交缠着，脸有些发烫——别光站在那儿看，点一下试试？",
      "夜还很长，题刷不完也没关系——先把今晚的注意力交给我吧。"
    ],
  };

  const stage3ZoneLines = {
    head: [
      "……耳根都烫起来了。你再凑这么近，半眯着眼看清的就只有你脸上的温度了。",
      "肩颈被微凉的透明凝胶漫上来了一点……呼吸有点乱，帮我把颈环解松一寸吧？",
    ],
    chest: [
      "唔……透明史莱姆慢慢漫过胸肌下缘了，一勒紧就跟着起伏、连乳钉都在微颤……别故意往这处按！",
      "胸口又紧又滑，金链和乳钉都隔着液膜看得一清二楚……再盯着看，我可拉你一起过来了。",
    ],
    waist: [
      "腰腹被透明凝胶一层层裹住，贴着侧腰慢慢滑落……呼吸都要喘不匀了。",
      "腰侧丝带滑下来了。既然史莱姆替你把腰线勾勒得这么清楚，不打算亲自碰一碰？",
    ],
    thighs: [
      "微凉的透明液膜顺着大腿内侧漫过来了……腿环边缘沾湿得厉害，帮我理一下好吗？",
      "双腿已经敞到这种程度了——别只在腿环边缘打转，再靠近些也没关系。",
    ],
    ankles: [
      "脚踝的银链和湿润水光缠成一团……再拽下去，整片白纱都要滑落了。",
      "长纱被潮气托起来了。顺着脚踝往上看吧，我可一点都没躲。",
    ],
  };

  const ATTIRE_KEY = "sema.ui.attireStage";
  const ATELIER_KEY = "sema.ui.atelier.v1";
  const attireImgs = [...document.querySelectorAll("[data-attire-img]")];
  const attireBtns = [...document.querySelectorAll("[data-attire-btn]")];
  const bondLabel = document.getElementById("bond-level-label");
  const dialogueTag = document.getElementById("char-dialogue-tag");
  const bgImgEl = document.querySelector(".lobby-bg-img");
  const vignetteImg = document.getElementById("char-vignette-img");
  const halfSilImg = document.getElementById("char-half-silhouette");

  const ATTIRE_SRC = {
    formal: "sema-atlas/home-scholar-e2.png?v=9",
    strap: "sema-atlas/home-scholar-ark.png?v=6",
    indigo: "sema-atlas/home-scholar-stage3.png?v=7",
  };
  const VIGNETTE_SRC = {
    formal: "sema-atlas/home-vignette-stage1.png?v=2",
    strap: "sema-atlas/home-vignette-stage2.png?v=2",
    indigo: "sema-atlas/home-vignette-stage3.png?v=1",
  };
  const SILHOUETTE_SRC = {
    formal: "sema-atlas/home-sil-e2.png?v=4",
    strap: "sema-atlas/home-sil-ark.png?v=3",
    indigo: "sema-atlas/home-sil-stage3.png?v=5",
  };
  const BG_SRC = {
    "flat-editorial": "sema-atlas/home-flat-bg.jpg",
  };
  [...Object.values(ATTIRE_SRC), ...Object.values(VIGNETTE_SRC), ...Object.values(SILHOUETTE_SRC)].forEach((src) => {
    const img = new Image();
    img.src = src;
  });

  const CHARACTER_CATALOG = {
    thorns: { key: "thorns", name: "棘刺", skins: ["formal", "strap", "indigo"] },
  };
  const legacyAttire = ATTIRE_SRC[localStorage.getItem(ATTIRE_KEY)] ? localStorage.getItem(ATTIRE_KEY) : "strap";
  let savedAtelier = { siteTheme: "saints-travels", character: "thorns", bg: "flat-editorial", attire: legacyAttire, stageBg: legacyAttire, poseMode: "standard" };
  try {
    const raw = JSON.parse(localStorage.getItem(ATELIER_KEY) || "null");
    if (raw && typeof raw === "object") {
      const nextAttire = ATTIRE_SRC[raw.attire] ? raw.attire : legacyAttire;
      savedAtelier = {
        siteTheme: "saints-travels",
        character: CHARACTER_CATALOG[raw.character] ? raw.character : "thorns",
        bg: "flat-editorial",
        attire: nextAttire,
        stageBg: VIGNETTE_SRC[raw.stageBg] ? raw.stageBg : nextAttire,
        poseMode: ["standard", "resonate", "reduce"].includes(raw.poseMode) ? raw.poseMode : "standard",
      };
    }
  } catch {}

  let currentAttire = savedAtelier.attire;
  let draftAtelier = { ...savedAtelier };

  function applyStageBg(stageKey) {
    const bgKey = VIGNETTE_SRC[stageKey] ? stageKey : currentAttire;
    draftAtelier.stageBg = bgKey;
    if (vignetteImg && vignetteImg.getAttribute("src") !== VIGNETTE_SRC[bgKey]) {
      vignetteImg.hidden = false;
      vignetteImg.src = VIGNETTE_SRC[bgKey];
    }
  }

  function applyAttire(stage, saveManual, syncBg = true) {
    currentAttire = ATTIRE_SRC[stage] ? stage : "strap";
    draftAtelier.attire = currentAttire;
    if (syncBg) draftAtelier.stageBg = currentAttire;
    if (saveManual) {
      savedAtelier.attire = currentAttire;
      if (syncBg) savedAtelier.stageBg = currentAttire;
      try {
        localStorage.setItem(ATTIRE_KEY, currentAttire);
        localStorage.setItem(ATELIER_KEY, JSON.stringify(savedAtelier));
      } catch {}
    }
    if (charRig) charRig.setAttribute("data-attire", currentAttire);
    attireImgs.forEach((img) => {
      if (img.getAttribute("src") !== ATTIRE_SRC[currentAttire]) {
        img.src = ATTIRE_SRC[currentAttire];
      }
    });
    applyStageBg(syncBg ? currentAttire : draftAtelier.stageBg);
    if (halfSilImg && SILHOUETTE_SRC[currentAttire] && halfSilImg.getAttribute("src") !== SILHOUETTE_SRC[currentAttire]) {
      halfSilImg.hidden = false;
      halfSilImg.src = SILHOUETTE_SRC[currentAttire];
    }
    attireBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.attireBtn === currentAttire));
    });
    if (dialogueTag) {
      dialogueTag.textContent = currentAttire === "formal"
        ? "SCHOLAR // I · 溯海长袍"
        : currentAttire === "indigo"
        ? "SCHOLAR // III · 栖渊圣咏"
        : "SCHOLAR // II · 碎影潮服";
    }
    if (!lobbyLive2D && talkBtn && window.SEMA?.Live2D) {
      lobbyLive2D = window.SEMA.Live2D.mount({
        container: talkBtn,
        fallbackImg: charRig ? charRig.querySelector(".char-torso") : null,
      });
    }
    if (lobbyLive2D) lobbyLive2D.setEnabled(currentAttire === "indigo");
  }

  function applyBackground() {
    draftAtelier.siteTheme = "saints-travels";
    draftAtelier.bg = "flat-editorial";
    document.body.dataset.siteTheme = "saints-travels";
    document.body.dataset.bgTheme = "flat-editorial";
    if (bgImgEl && bgImgEl.getAttribute("src") !== BG_SRC["flat-editorial"]) {
      bgImgEl.src = BG_SRC["flat-editorial"];
    }
  }

  function applyPoseMode(mode) {
    const m = ["standard", "resonate", "reduce"].includes(mode) ? mode : "standard";
    draftAtelier.poseMode = m;
    if (m === "reduce") {
      window.SEMA.setMotionPreference("reduce");
      syncMotionBtn();
      clearChoreo();
      setPose("idle", "SEMA // STATIC EXHIBITION", false);
    } else {
      window.SEMA.setMotionPreference("full");
      syncMotionBtn();
      if (m === "resonate") {
        clearChoreo();
        setPose("resonate", "SEMA // SANCTUARY RESONANCE", true);
      } else {
        setPose("idle", "SEMA // SANCTUARY IDLE", false);
      }
    }
  }

  const atelierDrawer = document.getElementById("atelier-drawer");
  const atelierOpenBtn = document.getElementById("atelier-open-btn");
  const atelierCloseBtn = document.getElementById("atelier-close-btn");
  const atelierApplyBtn = document.getElementById("atelier-apply-btn");
  const atelierRevertBtn = document.getElementById("atelier-revert-btn");
  const atelierNote = document.getElementById("atelier-status-note");

  const skinLabelEl = document.getElementById("atelier-skin-label");

  function syncAtelierUi() {
    document.querySelectorAll("[data-site-theme-opt]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.siteThemeOpt === (draftAtelier.siteTheme || "saints-travels")));
    });
    const curChar = CHARACTER_CATALOG[draftAtelier.character] || CHARACTER_CATALOG.thorns;
    document.querySelectorAll("[data-character-opt]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.characterOpt === curChar.key));
    });
    if (skinLabelEl) {
      skinLabelEl.textContent = `${curChar.name}皮肤 / OUTFITS`;
    }
    document.querySelectorAll("[data-attire-opt]").forEach((b) => {
      b.hidden = !curChar.skins.includes(b.dataset.attireOpt);
      b.setAttribute("aria-pressed", String(b.dataset.attireOpt === draftAtelier.attire));
    });
    document.querySelectorAll("[data-stagebg-opt]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.stagebgOpt === draftAtelier.stageBg));
    });
  }

  let snapshotAtelier = { ...savedAtelier };

  if (atelierOpenBtn && atelierDrawer) {
    atelierOpenBtn.addEventListener("click", () => {
      const opening = atelierDrawer.hidden;
      atelierDrawer.hidden = !opening;
      atelierOpenBtn.setAttribute("aria-expanded", String(opening));
      if (opening) {
        snapshotAtelier = { ...savedAtelier };
        syncAtelierUi();
      }
    });
  }
  if (atelierCloseBtn && atelierDrawer) {
    atelierCloseBtn.addEventListener("click", () => {
      atelierDrawer.hidden = true;
      if (atelierOpenBtn) atelierOpenBtn.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("pointerdown", (e) => {
    if (!atelierDrawer || atelierDrawer.hidden) return;
    if (atelierDrawer.contains(e.target) || atelierOpenBtn?.contains(e.target)) return;
    atelierDrawer.hidden = true;
    if (atelierOpenBtn) atelierOpenBtn.setAttribute("aria-expanded", "false");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && atelierDrawer && !atelierDrawer.hidden) {
      atelierDrawer.hidden = true;
      if (atelierOpenBtn) {
        atelierOpenBtn.setAttribute("aria-expanded", "false");
        atelierOpenBtn.focus();
      }
    }
  });

  function persistAtelierDraft() {
    savedAtelier = { ...draftAtelier };
    try {
      localStorage.setItem(ATTIRE_KEY, savedAtelier.attire);
      localStorage.setItem(ATELIER_KEY, JSON.stringify(savedAtelier));
      if (window.SEMA?.setAtelierState) window.SEMA.setAtelierState(savedAtelier);
    } catch {}
  }

  document.querySelectorAll("[data-site-theme-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyBackground();
      persistAtelierDraft();
      syncAtelierUi();
      if (atelierNote) atelierNote.textContent = "已应用全局主题：众生行记（全站页面同步）";
    });
  });
  document.querySelectorAll("[data-character-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const charCfg = CHARACTER_CATALOG[btn.dataset.characterOpt];
      if (!charCfg) return;
      draftAtelier.character = charCfg.key;
      if (!charCfg.skins.includes(draftAtelier.attire)) {
        applyAttire(charCfg.skins[0], true, false);
      }
      persistAtelierDraft();
      syncAtelierUi();
      if (atelierNote) atelierNote.textContent = `已选定角色：${charCfg.name}，可在下方切换服装皮肤`;
    });
  });
  document.querySelectorAll("[data-attire-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyAttire(btn.dataset.attireOpt, true, false);
      persistAtelierDraft();
      syncAtelierUi();
      if (atelierNote) atelierNote.textContent = "已独立切换人物立绘，舞台背景保持不变";
    });
  });
  document.querySelectorAll("[data-stagebg-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyStageBg(btn.dataset.stagebgOpt);
      persistAtelierDraft();
      syncAtelierUi();
      if (atelierNote) atelierNote.textContent = "已自由更换舞台背景，人物立绘保持不变";
    });
  });

  if (atelierApplyBtn) {
    atelierApplyBtn.addEventListener("click", () => {
      persistAtelierDraft();
      snapshotAtelier = { ...savedAtelier };
      if (atelierNote) atelierNote.textContent = "✓ 皮肤与专属背景已应用保存";
    });
  }
  if (atelierRevertBtn) {
    atelierRevertBtn.addEventListener("click", () => {
      draftAtelier = { ...snapshotAtelier };
      applyBackground();
      applyAttire(snapshotAtelier.attire, true, false);
      applyStageBg(snapshotAtelier.stageBg || snapshotAtelier.attire);
      persistAtelierDraft();
      syncAtelierUi();
      if (atelierNote) atelierNote.textContent = "已撤销更改并恢复打开前配置";
    });
  }

  attireBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyAttire(btn.dataset.attireBtn, true);
      syncAtelierUi();
      triggerDialogueLine();
    });
  });

  let lineIdx = 0;
  let hideTimer = 0;
  let choreoTimers = [];
  let choreoBusy = false;

  function clearChoreo() {
    choreoTimers.forEach((t) => clearTimeout(t));
    choreoTimers = [];
    choreoBusy = false;
  }

  function setPose(pose, labelText, resonate) {
    if (charRig) charRig.setAttribute("data-pose", pose);
    if (stateLabel && labelText) stateLabel.textContent = labelText;
    if (charBackdrop) charBackdrop.classList.toggle("is-resonating", Boolean(resonate));
  }

  function runPatrolSequence(showDialogue, zoneOverride) {
    if (choreoBusy) clearChoreo();
    choreoBusy = true;

    let label = "SEMA // SANCTUARY RESONANCE";
    if (currentAttire === "indigo" && lobbyLive2D && showDialogue) {
      const zCycle = ["thighs", "waist", "chest", "head", "ankles"];
      const zone = zoneOverride?.zone || zCycle[lineIdx % zCycle.length];
      const meta = lobbyLive2D.triggerZone(zone, zoneOverride?.rx, zoneOverride?.ry);
      if (meta?.hud) label = meta.hud;
    }

    setPose("resonate", label, true);
    if (showDialogue) triggerDialogueLine(zoneOverride?.zone);

    choreoTimers.push(setTimeout(() => {
      setPose("contemplate", "SEMA // OBSERVING HORIZON", false);
    }, 3600));
    choreoTimers.push(setTimeout(() => {
      setPose("idle", "SEMA // SANCTUARY IDLE", false);
      choreoBusy = false;
    }, 6800));
  }

  const zoneDeckState = {};

  function pickNonRepeatingLine(poolKey, sourceArr) {
    if (!Array.isArray(sourceArr) || !sourceArr.length) return "";
    let st = zoneDeckState[poolKey];
    if (!st || st.idx >= st.order.length) {
      const order = sourceArr.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      st = { order, idx: 0 };
      zoneDeckState[poolKey] = st;
    }
    const line = sourceArr[st.order[st.idx]];
    st.idx++;
    return line;
  }

  function triggerDialogueLine(zone) {
    if (!talkBox || !talkText) return;
    let msg = "";
    if (currentAttire === "indigo") {
      const bank = window.SEMA?.STAGE3_LINES;
      if (zone && bank?.zones?.[zone]?.length) {
        msg = pickNonRepeatingLine(`s3_${zone}`, [...bank.zones[zone], ...(stage3ZoneLines[zone] || [])]);
      } else if (bank?.indigo?.length) {
        const allZones = Object.values(bank.zones || {}).flat();
        msg = pickNonRepeatingLine("s3_all", [...bank.indigo, ...linesByAttire.indigo, ...allZones]);
      } else {
        const fallback = (zone && stage3ZoneLines[zone]) ? stage3ZoneLines[zone] : linesByAttire.indigo;
        msg = pickNonRepeatingLine(`s3_fb_${zone || "g"}`, fallback);
      }
    } else {
      const pool = linesByAttire[currentAttire] || linesByAttire.strap;
      msg = pool[lineIdx % pool.length];
      lineIdx++;
    }
    talkText.textContent = msg;
    if (talkLive) talkLive.textContent = msg;
    talkBox.hidden = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { talkBox.hidden = true; }, 4800);
  }

  applyBackground();
  applyAttire(savedAtelier.attire, false, false);
  applyStageBg(savedAtelier.stageBg || savedAtelier.attire);
  if (savedAtelier.poseMode !== "standard") applyPoseMode(savedAtelier.poseMode);
  syncAtelierUi();

  if (talkBtn) {
    talkBtn.addEventListener("pointermove", (e) => {
      if (!lobbyLive2D || currentAttire !== "indigo") return;
      const r = talkBtn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      lobbyLive2D.setPointer(nx, ny, true);
    }, { passive: true });

    talkBtn.addEventListener("click", (e) => {
      if (currentAttire === "indigo" && lobbyLive2D && e.clientX > 0 && e.clientY > 0) {
        const r = talkBtn.getBoundingClientRect();
        const rx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        const ry = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
        const zone = lobbyLive2D.classifyBodyZone(rx, ry);
        runPatrolSequence(true, { zone, rx, ry });
      } else {
        runPatrolSequence(true);
      }
    });
  }

  if (patrolBtn) {
    patrolBtn.addEventListener("click", () => {
      runPatrolSequence(true);
    });
  }

  // 页面静置时偶尔触发自然的凝视/圣所星轨共鸣演出（不平移人物）
  setTimeout(() => {
    if (!choreoBusy && !window.SEMA.isReducedMotion()) {
      setPose("contemplate", "SEMA // OBSERVING HORIZON", false);
      setTimeout(() => { if (!choreoBusy) setPose("idle", "SEMA // SANCTUARY IDLE", false); }, 3400);
    }
  }, 4200);
  setInterval(() => {
    if (!choreoBusy && !document.hidden && !window.SEMA.isReducedMotion()) {
      runPatrolSequence(false);
    }
  }, 16000);

  // 叠卡背面「学术研究工作台」鼠标滑过卡片主区/右缘即自动 3D 翻转，移开平滑翻回
  const flipStage = document.getElementById("activity-flip-stage");
  const flipPeek = document.getElementById("wb-flip-peek");
  const flipHoverBtn = document.getElementById("wb-flip-hover");
  const flipBackBtn = document.getElementById("wb-flip-back");
  if (flipStage) {
    let flipPinned = false;
    let suppressAutoUntilLeave = false;
    const showBack = () => {
      flipStage.classList.add("is-flipped");
    };
    const showFront = () => {
      suppressAutoUntilLeave = false;
      if (flipPinned) return;
      flipStage.classList.remove("is-flipped");
    };
    const handleAutoFlipMove = (e) => {
      if (suppressAutoUntilLeave || flipStage.classList.contains("is-flipped")) return;
      if (e.target.closest("#wb-flip-peek, #wb-flip-hover, .activity-top-row")) {
        showBack();
        return;
      }
      if (e.target.closest(".lobby-activity-entry")) return;
      const rect = flipStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const rx = (e.clientX - rect.left) / rect.width;
      const ry = (e.clientY - rect.top) / rect.height;
      // 左下角留给 ENTER 按钮点击，其余上区及右侧整体区域鼠标滑过即自动翻转
      if (rx >= 0.36 || ry <= 0.44) {
        showBack();
      }
    };
    flipStage.addEventListener("pointerenter", handleAutoFlipMove);
    flipStage.addEventListener("pointermove", handleAutoFlipMove);
    flipStage.addEventListener("mouseleave", showFront);
    if (flipPeek) {
      flipPeek.addEventListener("mouseenter", () => {
        suppressAutoUntilLeave = false;
        showBack();
      });
      flipPeek.addEventListener("click", () => {
        window.location.href = "academic.html";
      });
    }
    if (flipHoverBtn) {
      flipHoverBtn.addEventListener("mouseenter", () => {
        suppressAutoUntilLeave = false;
        showBack();
      });
      flipHoverBtn.addEventListener("click", () => {
        suppressAutoUntilLeave = false;
        flipPinned = true;
        showBack();
      });
    }
    if (flipBackBtn) {
      flipBackBtn.addEventListener("click", () => {
        flipPinned = false;
        suppressAutoUntilLeave = true;
        flipStage.classList.remove("is-flipped");
      });
    }
  }
  try {
    const journal = JSON.parse(localStorage.getItem("sema.research.local.journal.v1") || "[]");
    const acadStatus = document.getElementById("lobby-academic-status");
    if (acadStatus && Array.isArray(journal)) {
      acadStatus.textContent = `专注计时 25:00 · 7 个前沿期刊来源 · 已存简记 ${journal.length} 篇`;
    }
  } catch {}

  const resumeLink = document.getElementById("lobby-resume-link");
  const resumeLabel = document.getElementById("lobby-resume-label");
  const last = window.SEMA.getLastRoute();
  if (resumeLink && resumeLabel && last) {
    resumeLink.href = last.href;
    resumeLabel.textContent = last.label;
  }

  window.SEMA.fetchWorkbenchData().then((wb) => {
    const days = wb?.plan?.days || {};
    const allTasks = Object.values(days).flat();
    const mem = window.SEMA.getStudyMemory();
    const doneCount = allTasks.filter((t) => mem.done[t.id]).length;
    const todayMeta = document.getElementById("today-module-meta");
    if (todayMeta && allTasks.length) {
      todayMeta.textContent = `TODAY · ${doneCount}/${allTasks.length}`;
    }
    const sanityVal = document.getElementById("hud-sanity-val");
    const sanityFill = document.getElementById("hud-sanity-fill");
    if (sanityVal && sanityFill && allTasks.length) {
      sanityVal.textContent = `${doneCount}/${allTasks.length}`;
      const pct = Math.max(8, Math.round((doneCount / allTasks.length) * 100));
      sanityFill.style.width = `${pct}%`;
      if (bondLabel) {
        const trustLv = doneCount >= Math.ceil(allTasks.length * 0.5) ? 3 : doneCount >= 5 ? 2 : 1;
        bondLabel.textContent = `TRUST · LV.${trustLv}`;
      }
    }

    const examMeta = document.getElementById("lobby-exam-meta");
    if (examMeta) {
      const todayISO = window.SEMA.getShanghaiDateISO();
      const upcoming = window.SEMA.COURSES
        .filter((c) => c.examDate >= todayISO)
        .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
      if (upcoming) {
        const diff = window.SEMA.daysUntil(upcoming.examDate, todayISO);
        const dayText = diff === 0 ? "今日考试" : `距考试 ${diff} 天`;
        examMeta.textContent = `${upcoming.code} ${upcoming.name} · ${dayText} · 五科通道`;
      } else {
        examMeta.textContent = "主攻 BME6145 · 五科复习与归档通道";
      }
    }
  });

  function syncFromStorage() {
    try {
      const latest = window.SEMA?.getAtelierState ? window.SEMA.getAtelierState() : null;
      if (!latest) return;
      savedAtelier = { bg: "flat-editorial", attire: latest.attire, stageBg: latest.stageBg || latest.attire, poseMode: latest.poseMode };
      draftAtelier = { ...savedAtelier };
      applyBackground();
      applyAttire(savedAtelier.attire, false, false);
      applyStageBg(savedAtelier.stageBg);
      syncAtelierUi();
    } catch {}
  }
  window.addEventListener("pageshow", syncFromStorage);
  window.addEventListener("storage", syncFromStorage);
})();
