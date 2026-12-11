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

  // 点击立绘互动对话
  const talkBtn = document.getElementById("char-talk-btn");
  const talkBox = document.getElementById("char-dialogue");
  const talkText = document.getElementById("char-dialogue-text");
  const talkLive = document.getElementById("char-dialogue-live");
  const lines = [
    "先从 BME6145 CH04 p74 闭环打通，再按科目地图依次推进。",
    "点击右上方进入活动，五门课都有各自的连续章节长卷。",
    "公式与数值先自己手算一遍，再去资料档案核对原页。"
  ];
  let lineIdx = 0;
  let hideTimer = 0;
  if (talkBtn && talkBox && talkText) {
    talkBtn.addEventListener("click", () => {
      const msg = lines[lineIdx % lines.length];
      lineIdx++;
      talkText.textContent = msg;
      if (talkLive) talkLive.textContent = msg;
      talkBox.hidden = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { talkBox.hidden = true; }, 3800);
    });
  }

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
})();
