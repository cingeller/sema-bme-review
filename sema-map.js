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
  const locateBtn = document.getElementById("locate-priority-btn");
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
  document.getElementById("ins-toggle-list").addEventListener("click", () => setViewMode("list"));

  function buildCourseMap() {
    const cfg = getCourseCfg();
    const chs = cfg.chapters;
    if (!chs.some((c) => c.id === selectedId)) {
      selectedId = cfg.defaultId || chs[0].id;
    }

    document.getElementById("map-course-code").textContent = cfg.code;
    document.getElementById("map-course-sub").textContent = cfg.subtitle;
    locateBtn.textContent = cfg.locateLabel;
    document.title = `SEMA · ${cfg.title}`;

    courseTabs.forEach((btn) => {
      if (btn.dataset.course === activeCourse) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    // 动态计算宽画布尺寸（每章约 310px 间距，保留充足留白与三段连续视口）
    const spacing = 310;
    const startX = 240;
    canvasWidth = Math.max(2900, startX + chs.length * spacing + 280);
    canvas.style.setProperty("--canvas-w", canvasWidth + "px");

    nodePositions = {};
    chs.forEach((c, idx) => {
      nodePositions[c.id] = {
        x: startX + idx * spacing,
        y: idx % 2 === 0 ? 152 : 326,
      };
    });

    // 1. 构建丰富 L0 制图背景层（R01-R03 大字母水印 + 纵轴 + 分区标题）
    const wm = cfg.watermarks || ["SEMA", "EXPEDITION", "AXIS +Y/-Y", "ARCHIVE"];
    const letters = ["R", "A", "S", "E"];
    const l0Parts = [`<div class="l0-grid"></div>`];
    for (let i = 0; i < 4; i++) {
      const lx = Math.round(140 + i * (canvasWidth * 0.24));
      l0Parts.push(`<div class="l0-big-letter" style="left:${lx}px;top:${i % 2 === 0 ? 48 : 240}px;">${letters[i]}</div>`);
      l0Parts.push(`<div class="l0-watermark" style="left:${lx + 20}px;top:30px;">${wm[i % wm.length]}</div>`);
      l0Parts.push(`<div class="l0-axis-y" style="left:${lx + 340}px;"><span>+Y</span><span>0</span><span>-Y</span></div>`);
    }
    l0.innerHTML = l0Parts.join("");

    // 2. 构建丰富 L1 镜像建筑地标层（主地标 + 前后结构剪影，随滑入揭示）
    const landmarkX = Math.round(canvasWidth * 0.42 - 390);
    l1.innerHTML = `
      <svg class="l1-block l1-silhouette" data-x="20" style="left:20px;width:740px;" viewBox="0 0 740 444" fill="none">
        <circle cx="260" cy="222" r="164" stroke="#1E293B" stroke-width="1" stroke-dasharray="4 6" opacity="0.22"/>
        <circle cx="260" cy="222" r="108" stroke="#2548A8" stroke-width="1.3" opacity="0.28"/>
        <path d="M40 296h460M130 296l56-134 48 64 62-104 54 174" stroke="#1E293B" stroke-width="1.4" opacity="0.25"/>
        <rect x="470" y="74" width="175" height="106" stroke="#B8A06D" stroke-width="1.3" opacity="0.4"/>
      </svg>
      <div class="l1-block l1-observatory-wrap" data-x="${landmarkX}" style="left:${landmarkX}px;">
        <img src="${cfg.landmarkImg}" alt="" class="l1-observatory-img" decoding="async" onerror="this.hidden=true">
      </div>
      <svg class="l1-block l1-silhouette" data-x="${canvasWidth - 940}" style="left:${canvasWidth - 940}px;width:820px;" viewBox="0 0 820 444" fill="none">
        <circle cx="410" cy="222" r="176" stroke="#2548A8" stroke-width="1.1" stroke-dasharray="6 5" opacity="0.26"/>
        <path d="M90 120 260 222 440 138 610 258 750 155" stroke="#2548A8" stroke-width="1.4" opacity="0.32"/>
        <path d="M90 324 260 222 440 306 610 186 750 315" stroke="#1E293B" stroke-width="1.1" opacity="0.22"/>
        <rect x="355" y="167" width="110" height="110" stroke="#B8A06D" stroke-width="1.3" opacity="0.42" transform="rotate(45 410 222)"/>
      </svg>
    `;

    // 3. 构建丰富 L2 分段局部图窗 + 棱形碎片（向右滑动时渐进揭示）
    const winPositions = [
      { left: 380, top: 36, w: 225, h: 78, pos: "12% 35%", tag: `SEG-01 // ${cfg.code}` },
      { left: 790, top: 365, w: 215, h: 74, pos: "32% 62%", tag: `AXIS // TELEMETRY` },
      { left: Math.round(canvasWidth * 0.44), top: 34, w: 245, h: 84, pos: "52% 45%", tag: `LANDMARK // CORE` },
      { left: Math.round(canvasWidth * 0.56), top: 364, w: 220, h: 74, pos: "68% 58%", tag: `PRISM // DETAIL` },
      { left: canvasWidth - 960, top: 36, w: 240, h: 82, pos: "84% 48%", tag: `END // SYNTHESIS` },
      { left: canvasWidth - 460, top: 38, w: 215, h: 76, pos: "92% 35%", tag: `EX // TERMINAL` },
    ];
    const l2Html = winPositions.map((w) => `
      <div class="l2-window" data-x="${w.left}" style="left:${w.left}px;top:${w.top}px;width:${w.w}px;height:${w.h}px;">
        <img src="${cfg.windowImg}" alt="" decoding="async" style="object-position:${w.pos};" onerror="this.hidden=true">
        <span class="l2-win-tag">${w.tag}</span>
      </div>
      <div class="l2-shard" data-x="${w.left - 34}" style="left:${w.left - 34}px;top:${w.top + 14}px;width:26px;height:26px;"></div>
    `).join("");
    l2.innerHTML = l2Html;

    // 4. 构建 L3 1:1 SVG 正交水平基线 + 45° 折角引线
    const railY = 240;
    const exX = startX + chs.length * spacing + 40;
    l3.setAttribute("viewBox", `0 0 ${canvasWidth} 480`);
    l3.style.width = canvasWidth + "px";

    const svgParts = [
      `<line x1="90" y1="${railY}" x2="${exX + 90}" y2="${railY}" stroke="#1E293B" stroke-width="2" opacity="0.52"/>`,
      `<line x1="90" y1="${railY - 4}" x2="${exX + 90}" y2="${railY - 4}" stroke="#2548A8" stroke-width="0.9" stroke-dasharray="6 8" opacity="0.35"/>`,
      `<circle cx="90" cy="${railY}" r="5" fill="#1E293B"/>`,
    ];

    for (const c of chs) {
      const p = nodePositions[c.id];
      const dy = p.y < railY ? -1 : 1;
      const elbowY = railY + dy * 38;
      svgParts.push(`<polyline class="l3-branch-line" data-x="${p.x}" points="${p.x - 28},${railY} ${p.x},${elbowY} ${p.x},${p.y}" fill="none" stroke="#2548A8" stroke-width="1.8" opacity="0.74"/>`);
      svgParts.push(`<circle cx="${p.x - 28}" cy="${railY}" r="3.5" fill="#2548A8"/>`);
    }

    svgParts.push(`<polyline class="l3-branch-line" data-x="${exX}" points="${exX - 55},${railY} ${exX},${railY + 45} ${exX},335" fill="none" stroke="#8B2635" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.82"/>`);
    svgParts.push(`<circle cx="${exX - 55}" cy="${railY}" r="4" fill="#8B2635"/>`);
    l3.innerHTML = svgParts.join("");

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
        flag.textContent = ch.sampleLabel ? `重点 · ${ch.sampleLabel}` : "考试核心节点";
        body.append(flag);
      }

      plate.append(head, body);
      btn.append(pin, plate);

      btn.addEventListener("click", () => {
        selectedId = ch.id;
        syncUrl();
        updateNodeStates();
        renderInspectorAndList();
        window.SEMA.saveLastRoute({
          label: `${cfg.code} · ${ch.code}${ch.sampleHref ? " · 重点" : ""}`,
          href: ch.sampleHref || ch.href,
          course: cfg.code,
          chapterId: ch.id,
        });
      });
      l4.append(btn);
    }

    const ex = document.createElement("a");
    ex.className = "map-node is-branch-ex";
    ex.href = cfg.exNode.href;
    ex.style.left = exX + "px";
    ex.style.top = "335px";
    ex.setAttribute("role", "listitem");
    ex.innerHTML = `
      <span class="node-pin-wrap" aria-hidden="true"><span class="node-dot"></span></span>
      <span class="node-plate">
        <span class="node-head"><span class="node-code">${cfg.exNode.code}</span><span class="node-range">${cfg.exNode.tag}</span></span>
        <span class="node-body"><span class="node-name">${cfg.exNode.title} →</span></span>
      </span>`;
    l4.append(ex);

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
    if (ch.sampleHref) {
      openSample.hidden = false;
      openSample.href = ch.sampleHref;
      openSample.textContent = ch.sampleLabel || "直达重点";
    } else {
      openSample.hidden = true;
    }

    const extraWrap = document.getElementById("ins-extra-links");
    extraWrap.replaceChildren();
    for (const ex of cfg.extraLinks || []) {
      const a = document.createElement("a");
      a.className = "ins-btn";
      a.href = ex.href;
      a.textContent = ex.label;
      extraWrap.append(a);
    }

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
    a1.textContent = "打开本章精讲 →";
    actions.append(a1);
    if (ch.sampleHref) {
      const a2 = document.createElement("a");
      a2.className = "ins-btn ins-btn-gold";
      a2.href = ch.sampleHref;
      a2.textContent = ch.sampleLabel || "直达重点";
      actions.append(a2);
    }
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

  // 滑入视口渐进动画调度（0-120ms L1 -> 120-280ms L2 -> 280-480ms L3）
  let lastScrollLeft = 0;
  let lastScrollTime = 0;
  let parallaxQueued = false;

  function updateParallaxAndReveal() {
    parallaxQueued = false;
    const sx = viewport.scrollLeft;
    const maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    const ratio = sx / maxScroll;

    l1.style.setProperty("--parallax-x", Math.round(sx * 0.22) + "px");

    const segIdx = ratio < 0.32 ? 0 : ratio < 0.68 ? 1 : 2;
    scrubBtns.forEach((b, i) => b.classList.toggle("is-active", i === segIdx));

    const now = performance.now();
    const dt = Math.max(16, now - lastScrollTime);
    const speed = Math.abs(sx - lastScrollLeft) / dt;
    lastScrollLeft = sx;
    lastScrollTime = now;
    const isFastDrag = speed > 1.6 || window.SEMA.isReducedMotion();

    const viewLeft = sx - 120;
    const viewRight = sx + viewport.clientWidth + 140;

    document.querySelectorAll(".l1-block,.l2-window,.l2-shard,.l3-branch-line").forEach((el) => {
      const ex = Number(el.dataset.x || el.offsetLeft || 0);
      const ew = el.offsetWidth || 260;
      if (ex + ew >= viewLeft && ex <= viewRight) {
        if (isFastDrag) el.classList.add("is-instant");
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

  function scrollToChapter(chId, smooth = true) {
    const cfg = getCourseCfg();
    const ch = cfg.chapters.find((c) => c.id === chId) || cfg.chapters[0];
    const pos = nodePositions[ch.id];
    if (!ch || !pos) return;
    selectedId = ch.id;
    syncUrl();
    updateNodeStates();
    renderInspectorAndList();
    if (currentView === "list") setViewMode("map");
    const targetLeft = Math.max(0, pos.x - viewport.clientWidth * 0.45);
    viewport.scrollTo({
      left: targetLeft,
      behavior: (!smooth || window.SEMA.isReducedMotion()) ? "auto" : "smooth",
    });
  }

  locateBtn.addEventListener("click", () => {
    const cfg = getCourseCfg();
    scrollToChapter(cfg.defaultId || cfg.chapters[0].id);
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
