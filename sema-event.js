(() => {
  "use strict";
  if (!window.SEMA) return;

  // 放在右侧星轨弧线上的五科徽章坐标（错落纵横分布，互不重叠且避开右上标题与右下简报卡）
  const HOTSPOT_COORDS = {
    BME6145: { x: "56%", y: "23%" },
    BME6111: { x: "78%", y: "37%" },
    BME6101: { x: "47%", y: "45%" },
    BME5110: { x: "75%", y: "58%" },
    BME6123: { x: "54%", y: "69%" },
  };

  const motionBtn = document.getElementById("motion-toggle");
  let evLive2D = null;
  function syncMotionBtn() {
    if (!motionBtn) return;
    const reduced = window.SEMA.isReducedMotion();
    motionBtn.setAttribute("aria-pressed", String(reduced));
    motionBtn.textContent = reduced ? "动效：已减弱" : "动效：标准";
  }
  if (motionBtn) {
    motionBtn.addEventListener("click", () => {
      window.SEMA.setMotionPreference(window.SEMA.isReducedMotion() ? "full" : "reduce");
      syncMotionBtn();
      if (evLive2D && window.SEMA.getAtelierState) {
        evLive2D.setEnabled(window.SEMA.getAtelierState().attire === "indigo");
      }
    });
    syncMotionBtn();
  }

  // 同步大厅选择的服装与背景（一一对应）
  const navRight = document.querySelector(".event-nav-right");
  let attireBtns = [];
  if (navRight && window.SEMA.getAtelierState) {
    const sw = document.createElement("div");
    sw.className = "event-attire-switch";
    sw.setAttribute("role", "group");
    sw.setAttribute("aria-label", "服饰同步切换");
    sw.innerHTML =
      '<button type="button" class="event-attire-btn" data-ev-attire="formal">I 溯海长袍</button>' +
      '<button type="button" class="event-attire-btn" data-ev-attire="strap">II 碎影潮服</button>' +
      '<button type="button" class="event-attire-btn" data-ev-attire="indigo">III 栖渊圣咏</button>';
    navRight.insertBefore(sw, navRight.firstChild);
    attireBtns = [...sw.querySelectorAll("[data-ev-attire]")];
    attireBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SEMA.setAtelierState({ attire: btn.dataset.evAttire });
        syncEventAtelier();
      });
    });
  }

  const EV_STAGE_BG = {
    formal: "sema-atlas/home-vignette-stage1.png?v=2",
    strap: "sema-atlas/home-vignette-stage2.png?v=2",
    indigo: "sema-atlas/home-vignette-stage3.png?v=1",
  };
  const EV_HALF_SIL = {
    formal: "sema-atlas/home-sil-e2.png?v=4",
    strap: "sema-atlas/home-sil-ark.png?v=3",
    indigo: "sema-atlas/home-sil-stage3.png?v=5",
  };

  function syncEventAtelier() {
    if (!window.SEMA.getAtelierState) return;
    const st = window.SEMA.getAtelierState();
    document.body.dataset.attire = st.attire;
    document.body.dataset.bgTheme = st.bg;
    const heroMain = document.querySelector(".event-hero-main");
    const evAvatar = document.getElementById("ev-avatar-img");
    const bgPhoto = document.querySelector(".event-bg-photo");
    const stageBackdrop = document.querySelector(".event-irene-backdrop");
    if (heroMain) { heroMain.hidden = false; heroMain.src = st.attireSrc; }
    if (evAvatar) { evAvatar.src = st.attireSrc; }
    if (bgPhoto) { bgPhoto.hidden = false; bgPhoto.src = st.bgSrc; }
    const bgStageKey = st.stageBg || st.attire;
    if (stageBackdrop && EV_STAGE_BG[bgStageKey]) {
      stageBackdrop.hidden = false;
      stageBackdrop.src = EV_STAGE_BG[bgStageKey];
    }
    attireBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.evAttire === st.attire));
    });
    const heroStack = document.querySelector(".event-hero-stack");
    if (!evLive2D && heroStack && window.SEMA?.Live2D) {
      evLive2D = window.SEMA.Live2D.mount({
        container: heroStack,
        fallbackImg: heroMain,
        extraClass: "event-live2d-canvas",
      });
    }
    if (evLive2D) evLive2D.setEnabled(st.attire === "indigo");
  }

  const evStage = document.querySelector(".event-stage");
  if (evStage) {
    evStage.addEventListener("pointermove", (e) => {
      if (!evLive2D || window.SEMA.getAtelierState?.().attire !== "indigo") return;
      const heroStack = document.querySelector(".event-hero-stack");
      if (!heroStack) return;
      const r = heroStack.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        evLive2D.setPointer(nx, ny, true);
      }
    }, { passive: true });

    evStage.addEventListener("click", (e) => {
      if (!evLive2D || window.SEMA.getAtelierState?.().attire !== "indigo") return;
      if (e.target.closest(".ark-medallion, .event-hud, .event-ep-pill, .mobile-course-panel, a, button")) return;
      const heroStack = document.querySelector(".event-hero-stack");
      if (!heroStack) return;
      const r = heroStack.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        const rx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        const ry = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
        evLive2D.triggerZone(evLive2D.classifyBodyZone(rx, ry), rx, ry);
      }
    });
  }

  syncEventAtelier();
  window.addEventListener("storage", syncEventAtelier);
  window.addEventListener("pageshow", syncEventAtelier);
  window.addEventListener("sema:atelier-change", syncEventAtelier);

  const hotspotsRoot = document.getElementById("event-hotspots");
  const mobileRoot = document.getElementById("mobile-course-items");
  const hudTitle = document.getElementById("hud-course-title");
  const hudMeta = document.getElementById("hud-course-meta");
  const hudActions = document.getElementById("event-hud-actions");

  function updateHud(course, doneCount, totalCount) {
    if (!hudTitle || !hudMeta || !hudActions) return;
    const mapCfg = window.SEMA.COURSE_MAPS?.[course.code];
    const modeEl = document.getElementById("hud-map-mode");
    const examBadge = document.getElementById("hud-exam-badge");
    const progBar = document.getElementById("hud-progress-bar");
    const isRadial = mapCfg?.mapVariant === "radial";
    if (modeEl) modeEl.textContent = isRadial ? "MAP // 圆形环绕转盘模式" : "MAP // 横向拖曳滑卷模式";
    const examLabel = course.examDate ? `${Number(course.examDate.slice(5, 7))}月${Number(course.examDate.slice(8, 10))}日考试` : "SEMESTER A";
    if (examBadge) examBadge.textContent = `${course.status} · ${examLabel}`;
    if (progBar) {
      const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
      progBar.style.width = `${pct}%`;
    }

    hudTitle.textContent = `${course.code} · ${course.name}`;
    const chCount = mapCfg?.chapters?.length || 0;
    const progressStr = totalCount ? `已完成 ${doneCount}/${totalCount}` : `${chCount} 讲/章`;
    hudMeta.textContent = `${progressStr} · ${course.landmarkTheme}`;

    hudActions.replaceChildren();
    const enter = document.createElement("a");
    enter.className = "hud-btn hud-btn-primary";
    enter.href = course.entryHref;
    enter.textContent = `进入 ${course.shortCode} 章节地图 →`;
    hudActions.append(enter);

    if (course.cheatSheetHref) {
      const sheet = document.createElement("a");
      sheet.className = "hud-btn";
      sheet.href = course.cheatSheetHref;
      sheet.textContent = `${course.shortCode} 考前速查页`;
      hudActions.append(sheet);
    }
  }

  function renderCourses(planDays) {
    const allTasks = Object.values(planDays || {}).flat();
    const mem = window.SEMA.getStudyMemory();

    hotspotsRoot.replaceChildren();
    mobileRoot.replaceChildren();

    window.SEMA.COURSES.forEach((course) => {
      const tasks = allTasks.filter((t) => t.course === course.code);
      const done = tasks.filter((t) => mem.done[t.id]).length;
      const total = tasks.length;
      const coords = HOTSPOT_COORDS[course.code] || { x: "65%", y: "50%" };
      const examText = `${Number(course.examDate.slice(5, 7))}月${Number(course.examDate.slice(8, 10))}日`;

      const a = document.createElement("a");
      a.className = "ark-medallion";
      if (course.code === "BME6145") a.classList.add("is-selected");
      a.dataset.kind = course.statusKind;
      a.style.setProperty("--hx", coords.x);
      a.style.setProperty("--hy", coords.y);
      a.href = course.entryHref;
      a.setAttribute("role", "listitem");

      const orb = document.createElement("span");
      orb.className = "medallion-orb";
      orb.innerHTML = `<span>${course.shortCode}</span>`;

      const tag = document.createElement("span");
      tag.className = "medallion-tag";
      const title = document.createElement("span");
      title.className = "medallion-title";
      title.textContent = `${course.name} · ${course.status}`;
      const sub = document.createElement("span");
      sub.className = "medallion-sub";
      sub.textContent = total ? `${examText} · ${done}/${total}` : examText;
      tag.append(title, sub);

      a.append(orb, tag);
      const previewCourse = () => {
        hotspotsRoot.querySelectorAll(".ark-medallion").forEach((n) => n.classList.remove("is-selected"));
        a.classList.add("is-selected");
        updateHud(course, done, total);
      };
      a.addEventListener("mouseenter", previewCourse);
      a.addEventListener("focus", previewCourse);
      hotspotsRoot.append(a);

      // 窄屏紧凑列表
      const m = document.createElement("a");
      m.className = "mobile-course-card";
      m.dataset.kind = course.statusKind;
      m.href = course.entryHref;
      const mInfo = document.createElement("span");
      const mTitle = document.createElement("strong");
      mTitle.textContent = `${course.code} · ${course.name}（${course.status}）`;
      const mSub = document.createElement("small");
      mSub.textContent = total ? `${examText}考试 · 已完成 ${done}/${total} 项` : `${examText}考试`;
      mInfo.append(mTitle, mSub);
      const mArrow = document.createElement("span");
      mArrow.className = "mobile-course-arrow";
      mArrow.setAttribute("aria-hidden", "true");
      mArrow.textContent = "进入 →";
      m.append(mInfo, mArrow);
      mobileRoot.append(m);

      if (course.code === "BME6145") {
        updateHud(course, done, total);
      }
    });
  }

  renderCourses({});
  window.SEMA.fetchWorkbenchData().then((wb) => {
    if (wb?.plan?.days) renderCourses(wb.plan.days);
  });
})();
