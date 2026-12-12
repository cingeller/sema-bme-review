(() => {
  "use strict";
  if (!window.SEMA) return;

  // 放在右侧放大轨道与留白上的五科徽章坐标
  const HOTSPOT_COORDS = {
    BME6145: { x: "63%", y: "31%" },
    BME6111: { x: "81%", y: "20%" },
    BME6101: { x: "59%", y: "58%" },
    BME5110: { x: "81%", y: "47%" },
    BME6123: { x: "75%", y: "72%" },
  };

  const motionBtn = document.getElementById("motion-toggle");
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
      '<button type="button" class="event-attire-btn" data-ev-attire="formal">I 正装</button>' +
      '<button type="button" class="event-attire-btn" data-ev-attire="strap">II 礼装</button>' +
      '<button type="button" class="event-attire-btn" data-ev-attire="indigo">III 圣袍</button>';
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
    formal: "sema-atlas/home-vignette-stage1.png?v=1",
    strap: "sema-atlas/home-vignette-stage2.png?v=1",
    indigo: "sema-atlas/home-vignette-stage3.png?v=1",
  };
  const EV_HALF_SIL = {
    formal: "sema-atlas/home-sil-e2.png?v=1",
    strap: "sema-atlas/home-sil-ark.png?v=1",
    indigo: "sema-atlas/home-sil-stage3.png?v=1",
  };

  function syncEventAtelier() {
    if (!window.SEMA.getAtelierState) return;
    const st = window.SEMA.getAtelierState();
    document.body.dataset.attire = st.attire;
    document.body.dataset.bgTheme = st.bg;
    const heroEcho = document.querySelector(".event-hero-echo");
    const heroMain = document.querySelector(".event-hero-main");
    const evAvatar = document.getElementById("ev-avatar-img");
    const bgPhoto = document.querySelector(".event-bg-photo");
    const stageBackdrop = document.querySelector(".event-irene-backdrop");
    if (heroEcho) { heroEcho.hidden = false; heroEcho.src = EV_HALF_SIL[st.attire] || st.attireSrc; }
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
    hudTitle.textContent = `${course.code} · ${course.name}`;
    const progressStr = totalCount ? `任务进度 ${doneCount}/${totalCount}` : "真实课程索引";
    const examLabel = course.examDate ? `${Number(course.examDate.slice(5, 7))}月${Number(course.examDate.slice(8, 10))}日` : "";
    hudMeta.textContent = `${course.status} · ${examLabel} · ${progressStr} · ${course.landmarkTheme}`;

    hudActions.replaceChildren();
    const enter = document.createElement("a");
    enter.className = "hud-btn hud-btn-primary";
    enter.href = course.entryHref;
    enter.textContent = course.code === "BME6145" ? "进入 6145 地图 →" : `进入 ${course.shortCode} 课程 →`;
    hudActions.append(enter);

    if (course.cheatSheetHref) {
      const sheet = document.createElement("a");
      sheet.className = "hud-btn";
      sheet.href = course.cheatSheetHref;
      sheet.textContent = "考前速查表 PDF";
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
