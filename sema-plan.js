(() => {
  "use strict";
  if (!window.SEMA) return;

  const PREF_KEY = "sema.ui.planPrefs.v1";
  const OVERRIDE_KEY = "sema.ui.planDayOverride.v1";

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

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  let prefs = loadJson(PREF_KEY, { budget: 240, locks: {} });
  let overrides = loadJson(OVERRIDE_KEY, {});
  let prevOverrides = null;

  let planData = { courses: {}, days: {} };
  let selectedDay = "";
  let selectedTaskId = "";
  let courseFilter = "";

  const budgetInput = document.getElementById("plan-budget-min");
  const gapSummary = document.getElementById("plan-gap-summary");
  const dayListEl = document.getElementById("plan-day-list");
  const timelineListEl = document.getElementById("plan-timeline-list");
  const timelineDateEl = document.getElementById("plan-timeline-date");
  const detailBodyEl = document.getElementById("plan-detail-body");
  const rescheduleBtn = document.getElementById("plan-reschedule-btn");
  const undoBtn = document.getElementById("plan-undo-btn");
  const statusEl = document.getElementById("plan-reschedule-status");

  if (budgetInput) {
    budgetInput.value = String(prefs.budget || 240);
    budgetInput.addEventListener("change", () => {
      prefs.budget = Math.max(30, Math.min(720, Number(budgetInput.value) || 240));
      saveJson(PREF_KEY, prefs);
      render();
    });
  }

  document.querySelectorAll("#plan-course-filters [data-course]").forEach((btn) => {
    btn.addEventListener("click", () => {
      courseFilter = btn.dataset.course || "";
      document.querySelectorAll("#plan-course-filters [data-course]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      render();
    });
  });

  function getAllTasksWithEffectiveDay() {
    const rawDays = planData.days || {};
    const out = [];
    for (const [day, list] of Object.entries(rawDays)) {
      for (const item of list) {
        const effDay = overrides[item.id] || day;
        out.push({ ...item, origDay: day, effDay });
      }
    }
    return out;
  }

  function render() {
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const allTasks = getAllTasksWithEffectiveDay();
    const allDays = Object.keys(planData.days || {}).sort();

    if (!selectedDay || !allDays.includes(selectedDay)) {
      const todayISO = window.SEMA.getShanghaiDateISO();
      selectedDay = allDays.find((d) => d >= todayISO) || allDays[allDays.length - 1] || "";
    }

    const totalPending = allTasks.filter((t) => !mem.done[t.id] && statuses[t.id]?.state !== "skipped").length;
    const totalPendingMin = allTasks
      .filter((t) => !mem.done[t.id] && statuses[t.id]?.state !== "skipped")
      .reduce((acc, t) => acc + (t.minutes || 0), 0);

    const dayTasksAll = allTasks.filter((t) => t.effDay === selectedDay);
    const dayUsedMin = dayTasksAll
      .filter((t) => !mem.done[t.id])
      .reduce((acc, t) => acc + (t.minutes || 0), 0);
    const availMin = Math.max(0, (prefs.budget || 240) - dayUsedMin);
    if (gapSummary) {
      gapSummary.textContent = `待学 ${totalPending} 项 (${totalPendingMin}m) · 选定日余量 ${availMin}m`;
    }

    dayListEl.replaceChildren();
    allDays.forEach((d) => {
      const list = allTasks.filter((t) => t.effDay === d && (!courseFilter || t.course === courseFilter));
      const done = list.filter((t) => mem.done[t.id]).length;
      const mins = list.reduce((acc, t) => acc + (t.minutes || 0), 0);
      const exam = Object.entries(planData.courses || {}).find(([, v]) => v.exam === d)?.[0];

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dk-row-btn";
      btn.setAttribute("aria-current", String(d === selectedDay));
      const left = document.createElement("span");
      left.innerHTML = `<strong>${d.slice(5)}</strong>${exam ? ` <span class="dk-badge is-gold">${exam} 考</span>` : ""}`;
      const right = document.createElement("span");
      right.className = "dk-badge" + (list.length && done === list.length ? " is-blue" : "");
      right.textContent = `${done}/${list.length} · ${mins}m`;
      btn.append(left, right);
      btn.addEventListener("click", () => {
        selectedDay = d;
        selectedTaskId = "";
        render();
      });
      dayListEl.append(btn);
    });

    const visible = dayTasksAll.filter((t) => !courseFilter || t.course === courseFilter);
    if (timelineDateEl) timelineDateEl.textContent = selectedDay || "—";
    if (!visible.some((t) => t.id === selectedTaskId)) {
      selectedTaskId = visible[0]?.id || "";
    }

    timelineListEl.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "该日在此筛选条件下暂无排期事项。";
      timelineListEl.append(empty);
    } else {
      let cursorMin = 9 * 60;
      visible.forEach((t) => {
        const hh = String(Math.floor(cursorMin / 60)).padStart(2, "0");
        const mm = String(cursorMin % 60).padStart(2, "0");
        cursorMin += Number(t.minutes || 45);
        const isDone = Boolean(mem.done[t.id]);
        const isLocked = Boolean(prefs.locks[t.id]);
        const st = statuses[t.id]?.state || (isDone ? "done" : "planned");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dk-row-btn";
        btn.setAttribute("aria-current", String(t.id === selectedTaskId));
        const left = document.createElement("span");
        left.innerHTML = `<span style="font-family:monospace;color:var(--dk-cobalt);font-weight:800;margin-right:0.45rem;">${hh}:${mm}</span><strong>${t.topic}</strong><br><small style="color:var(--dk-muted);">${t.course} · ${t.kind || "主攻"}${t.origDay !== t.effDay ? ` · 原 ${t.origDay.slice(5)}` : ""}</small>`;
        const right = document.createElement("span");
        right.style.display = "inline-flex";
        right.style.gap = "0.25rem";
        right.style.flexShrink = "0";
        if (isLocked) {
          const lb = document.createElement("span");
          lb.className = "dk-badge is-gold";
          lb.textContent = "LOCK";
          right.append(lb);
        }
        const sb = document.createElement("span");
        sb.className = "dk-badge" + (isDone ? " is-blue" : "");
        sb.textContent = isDone ? "DONE" : st === "postponed" ? "顺延" : `${t.minutes || 45}m`;
        right.append(sb);
        btn.append(left, right);
        btn.addEventListener("click", () => {
          selectedTaskId = t.id;
          render();
        });
        timelineListEl.append(btn);
      });
    }

    const active = visible.find((t) => t.id === selectedTaskId);
    detailBodyEl.replaceChildren();
    if (!active) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "请选择时间轴上的任务以查看详情或锁定排期。";
      detailBodyEl.append(empty);
      return;
    }

    const isDone = Boolean(mem.done[active.id]);
    const isLocked = Boolean(prefs.locks[active.id]);
    const examDate = planData.courses?.[active.course]?.exam || "—";

    const specs = document.createElement("dl");
    specs.className = "spec-list";
    specs.innerHTML = `
      <dt>科目与性质</dt><dd>${active.course} · ${active.kind || "主攻"}</dd>
      <dt>计划日期</dt><dd>${active.effDay}${active.origDay !== active.effDay ? `（由 ${active.origDay} 重排）` : ""}</dd>
      <dt>预计用时</dt><dd>${active.minutes || 45} 分钟（考试 ${examDate}）</dd>
      <dt>完成条件</dt><dd>${active.prompt ? "合上资料回答：" + active.prompt : "按计划完成并合上资料复述核心要点"}</dd>
    `;

    const actionText = document.createElement("p");
    actionText.className = "inspector-note";
    actionText.textContent = active.action || "打开原课件与讲义，按计划步骤推进。";

    const btns = document.createElement("div");
    btns.className = "inspector-actions";
    btns.style.marginTop = "auto";

    const go = document.createElement("a");
    go.className = "dk-cta-bar";
    go.href = active.url || "today.html";
    go.innerHTML = "<span>打开对应章节 / 讲义</span><span aria-hidden='true'>→</span>";
    go.addEventListener("click", () => window.SEMA.saveLastRoute(go.href, `${active.course} · ${active.topic}`));

    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = "deck-btn";
    lockBtn.textContent = isLocked ? "解锁该项（允许重排）" : "锁定该项（固定当前日期）";
    lockBtn.addEventListener("click", () => {
      prefs.locks[active.id] = !isLocked;
      saveJson(PREF_KEY, prefs);
      render();
    });

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "deck-btn deck-btn-primary";
    doneBtn.textContent = isDone ? "取消完成" : "标记已完成";
    doneBtn.addEventListener("click", () => {
      window.SEMA.toggleTaskDone(active.id, !isDone);
      window.SEMA.setTaskStatus(active.id, !isDone ? "done" : "planned", "PLAN 手动同步");
      render();
    });

    const postBtn = document.createElement("button");
    postBtn.type = "button";
    postBtn.className = "deck-btn";
    postBtn.textContent = "顺延至下一日";
    postBtn.addEventListener("click", () => {
      const idx = allDays.indexOf(active.effDay);
      const nextDay = idx >= 0 && idx + 1 < allDays.length ? allDays[idx + 1] : active.effDay;
      prevOverrides = { ...overrides };
      overrides[active.id] = nextDay;
      saveJson(OVERRIDE_KEY, overrides);
      window.SEMA.setTaskStatus(active.id, "postponed", `顺延至 ${nextDay}`);
      if (undoBtn) undoBtn.disabled = false;
      if (statusEl) statusEl.textContent = `已将「${active.topic}」顺延至 ${nextDay}。`;
      selectedDay = nextDay;
      render();
    });

    btns.append(go, lockBtn, doneBtn, postBtn);
    detailBodyEl.append(specs, actionText, btns);
  }

  if (rescheduleBtn) {
    rescheduleBtn.addEventListener("click", () => {
      const mem = window.SEMA.getStudyMemory();
      const allDays = Object.keys(planData.days || {}).sort();
      if (!allDays.length) return;
      const idx = allDays.indexOf(selectedDay);
      const nextDay = idx >= 0 && idx + 1 < allDays.length ? allDays[idx + 1] : null;
      if (!nextDay) {
        if (statusEl) statusEl.textContent = "已是最后一日排期，无后续日期可顺延。";
        return;
      }
      const candidates = getAllTasksWithEffectiveDay().filter(
        (t) => t.effDay === selectedDay && !mem.done[t.id] && !prefs.locks[t.id]
      );
      let used = getAllTasksWithEffectiveDay()
        .filter((t) => t.effDay === selectedDay && !mem.done[t.id] && prefs.locks[t.id])
        .reduce((s, t) => s + (t.minutes || 45), 0);
      const budget = prefs.budget || 240;
      prevOverrides = { ...overrides };
      let moved = 0;
      for (const item of candidates) {
        const mins = item.minutes || 45;
        if (used + mins <= budget || used === 0) {
          used += mins;
        } else {
          overrides[item.id] = nextDay;
          window.SEMA.setTaskStatus(item.id, "postponed", `按预算重排至 ${nextDay}`);
          moved++;
        }
      }
      saveJson(OVERRIDE_KEY, overrides);
      if (undoBtn) undoBtn.disabled = false;
      if (statusEl) {
        statusEl.textContent = moved
          ? `已按 ${budget} 分钟预算将 ${moved} 项未锁定事项调至 ${nextDay}。`
          : `当前未锁定任务均在 ${budget} 分钟预算内，无需调往下一日。`;
      }
      render();
    });
  }

  if (undoBtn) {
    undoBtn.addEventListener("click", () => {
      if (!prevOverrides) return;
      overrides = { ...prevOverrides };
      prevOverrides = null;
      saveJson(OVERRIDE_KEY, overrides);
      undoBtn.disabled = true;
      if (statusEl) statusEl.textContent = "已撤销上一次重排，恢复原有日程。";
      render();
    });
  }

  window.SEMA.fetchWorkbenchData().then((wb) => {
    planData = wb.plan || { courses: {}, days: {} };
    render();
  });
})();
