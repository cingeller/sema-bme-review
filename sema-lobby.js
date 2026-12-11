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

  // 点击立绘与圣所场景互动 + 周期性巡行踱步演艺
  const talkBtn = document.getElementById("char-talk-btn");
  const charRig = document.getElementById("char-rig");
  const charBackdrop = document.getElementById("char-backdrop");
  const talkBox = document.getElementById("char-dialogue");
  const talkText = document.getElementById("char-dialogue-text");
  const talkLive = document.getElementById("char-dialogue-live");
  const stateLabel = document.getElementById("scene-state-label");
  const patrolBtn = document.getElementById("scene-patrol-btn");

  const lines = [
    "圣所天体仪刚和掌里的黄铜星盘对上频道——先把 BME6145 CH04 p74 这道关拿下，剩下的我带你一路推进。",
    "暴雨后的观测长堤还挺凉快……别发呆，点右上「进入活动」，五门课的连续长卷已经挂在终端上了。",
    "这批数据推导先自己随手演一遍再去资料档案核对原页，放心，搞定之后有的是余裕。"
  ];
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

  function runPatrolSequence(showDialogue) {
    if (choreoBusy) clearChoreo();
    choreoBusy = true;

    setPose("resonate", "SEMA // SANCTUARY RESONANCE", true);
    if (showDialogue) triggerDialogueLine();

    choreoTimers.push(setTimeout(() => {
      setPose("contemplate", "SEMA // OBSERVING HORIZON", false);
    }, 3200));
    choreoTimers.push(setTimeout(() => {
      setPose("idle", "SEMA // SANCTUARY IDLE", false);
      choreoBusy = false;
    }, 6400));
  }

  function triggerDialogueLine() {
    if (!talkBox || !talkText) return;
    const msg = lines[lineIdx % lines.length];
    lineIdx++;
    talkText.textContent = msg;
    if (talkLive) talkLive.textContent = msg;
    talkBox.hidden = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { talkBox.hidden = true; }, 4200);
  }

  if (talkBtn) {
    talkBtn.addEventListener("click", () => {
      runPatrolSequence(true);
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
