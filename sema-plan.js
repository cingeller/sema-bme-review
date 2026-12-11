(() => {
  "use strict";
  if (!window.SEMA) return;

  const PREF_KEY = "sema.ui.planPrefs.v1";
  const OVERRIDE_KEY = "sema.ui.planDayOverride.v1";
  const EDITS_KEY = "sema.ui.planTaskEdits.v1";
  const SPLITS_KEY = "sema.ui.planTaskSplits.v1";
  const ORDER_KEY = "sema.ui.planDayOrder.v1";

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

  let prefs = loadJson(PREF_KEY, { budget: 240, locks: {}, calView: "week" });
  if (!["week", "month", "list"].includes(prefs.calView)) prefs.calView = "week";
  let overrides = loadJson(OVERRIDE_KEY, {});
  let taskEdits = loadJson(EDITS_KEY, {});
  let taskSplits = loadJson(SPLITS_KEY, {});
  let dayOrders = loadJson(ORDER_KEY, {});
  let undoStack = null;

  let planData = { courses: {}, days: {} };
  let recallQueue = [];
  let selectedDay = "";
  let selectedTaskId = "";
  let courseFilter = "";

  const budgetInput = document.getElementById("plan-budget-min");
  const gapSummary = document.getElementById("plan-gap-summary");
  const examStripEl = document.getElementById("plan-exam-strip");
  const calViewEl = document.getElementById("plan-calendar-view");
  const calSwitchBtns = [...document.querySelectorAll("#plan-view-switch [data-cal-view]")];
  const timelineListEl = document.getElementById("plan-timeline-list");
  const retestListEl = document.getElementById("plan-retest-list");
  const timelineDateEl = document.getElementById("plan-timeline-date");
  const detailBodyEl = document.getElementById("plan-detail-body");
  const rescheduleBtn = document.getElementById("plan-reschedule-btn");
  const undoBtn = document.getElementById("plan-undo-btn");
  const statusEl = document.getElementById("plan-reschedule-status");

  function snapshotUndo() {
    undoStack = {
      overrides: { ...overrides },
      taskEdits: JSON.parse(JSON.stringify(taskEdits)),
      taskSplits: JSON.parse(JSON.stringify(taskSplits)),
      dayOrders: JSON.parse(JSON.stringify(dayOrders)),
    };
    if (undoBtn) undoBtn.disabled = false;
    const inlineUndo = document.getElementById("plan-detail-undo-btn");
    if (inlineUndo) inlineUndo.disabled = false;
  }

  function applyUndo() {
    if (!undoStack) return;
    overrides = undoStack.overrides;
    taskEdits = undoStack.taskEdits;
    taskSplits = undoStack.taskSplits;
    dayOrders = undoStack.dayOrders;
    undoStack = null;
    saveJson(OVERRIDE_KEY, overrides);
    saveJson(EDITS_KEY, taskEdits);
    saveJson(SPLITS_KEY, taskSplits);
    saveJson(ORDER_KEY, dayOrders);
    if (undoBtn) undoBtn.disabled = true;
    if (statusEl) statusEl.textContent = "已撤销上一次重排 / 编辑，恢复原有日程。";
    render();
  }

  if (budgetInput) {
    budgetInput.value = String(prefs.budget || 240);
    budgetInput.addEventListener("change", () => {
      prefs.budget = Math.max(30, Math.min(720, Number(budgetInput.value) || 240));
      saveJson(PREF_KEY, prefs);
      render();
    });
  }

  calSwitchBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.calView === prefs.calView));
    btn.addEventListener("click", () => {
      prefs.calView = btn.dataset.calView || "week";
      saveJson(PREF_KEY, prefs);
      calSwitchBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    });
  });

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
        if (taskSplits[item.id]) {
          taskSplits[item.id].forEach((part) => {
            const effDay = overrides[part.id] || day;
            const edit = taskEdits[part.id] || {};
            out.push({
              ...item,
              id: part.id,
              parentSplitId: item.id,
              topic: part.topic,
              minutes: edit.minutes || part.minutes,
              origDay: day,
              effDay,
            });
          });
        } else {
          const effDay = overrides[item.id] || day;
          const edit = taskEdits[item.id] || {};
          out.push({
            ...item,
            minutes: edit.minutes || item.minutes,
            origDay: day,
            effDay,
          });
        }
      }
    }
    return out;
  }

  function sortDayTasks(day, list) {
    const order = dayOrders[day];
    if (!Array.isArray(order) || !order.length) return list;
    const rank = new Map(order.map((id, i) => [id, i]));
    return [...list].sort((a, b) => (rank.has(a.id) ? rank.get(a.id) : 999) - (rank.has(b.id) ? rank.get(b.id) : 999));
  }

  function moveTaskInDay(day, taskId, delta) {
    const allTasks = sortDayTasks(day, getAllTasksWithEffectiveDay().filter((t) => t.effDay === day));
    const idx = allTasks.findIndex((t) => t.id === taskId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= allTasks.length) return;
    snapshotUndo();
    const ids = allTasks.map((t) => t.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, moved);
    dayOrders[day] = ids;
    saveJson(ORDER_KEY, dayOrders);
    if (statusEl) statusEl.textContent = "已更新当日时间轴顺序。";
    render();
  }

  function renderCalendar(allDays, allTasks, mem) {
    if (!calViewEl) return;
    calViewEl.replaceChildren();
    const examByDay = {};
    window.SEMA.COURSES.forEach((c) => {
      if (c.examDate) examByDay[c.examDate] = c.shortCode;
    });

    if (prefs.calView === "list") {
      const ul = document.createElement("ul");
      ul.className = "dk-row-list";
      allDays.forEach((d) => {
        const list = allTasks.filter((t) => t.effDay === d && (!courseFilter || t.course === courseFilter));
        const done = list.filter((t) => mem.done[t.id]).length;
        const mins = list.reduce((acc, t) => acc + (t.minutes || 45), 0);
        const exam = examByDay[d];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dk-row-btn";
        btn.setAttribute("aria-current", String(d === selectedDay));
        btn.innerHTML = `<span><strong>${d.slice(5)}</strong>${exam ? ` <span class="dk-badge is-gold">${exam} 考</span>` : ""}</span><span class="dk-badge${list.length && done === list.length ? " is-blue" : ""}">${done}/${list.length} · ${mins}m</span>`;
        btn.addEventListener("click", () => {
          selectedDay = d;
          selectedTaskId = "";
          render();
        });
        ul.append(btn);
      });
      calViewEl.append(ul);
      return;
    }

    if (prefs.calView === "week") {
      const idx = Math.max(0, allDays.indexOf(selectedDay));
      const startIdx = Math.max(0, Math.min(allDays.length - 7, Math.floor(idx / 7) * 7));
      const slice = allDays.slice(startIdx, startIdx + 7);
      const grid = document.createElement("div");
      grid.className = "plan-week-grid";
      slice.forEach((d) => {
        const list = allTasks.filter((t) => t.effDay === d && (!courseFilter || t.course === courseFilter));
        const mins = list.reduce((s, t) => s + (t.minutes || 45), 0);
        const exam = examByDay[d];
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "plan-cal-cell" + (exam ? " has-exam" : "");
        cell.setAttribute("aria-current", String(d === selectedDay));
        cell.innerHTML = `<strong>${d.slice(8)}</strong><small>${d.slice(5, 7)}月</small><small>${list.length}项/${mins}m</small>${exam ? `<small class="plan-cal-cell-exam">${exam}考</small>` : ""}`;
        cell.addEventListener("click", () => {
          selectedDay = d;
          selectedTaskId = "";
          render();
        });
        grid.append(cell);
      });
      calViewEl.append(grid);
      return;
    }

    // 月视图：2026年12月完整网格
    const head = document.createElement("div");
    head.className = "plan-month-head";
    head.innerHTML = "<span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>";
    const grid = document.createElement("div");
    grid.className = "plan-month-grid";
    // 2026-12-01 是星期二 (offset = 1 empty slot before Tue if Mon=0)
    const empty = document.createElement("div");
    empty.setAttribute("aria-hidden", "true");
    grid.append(empty);
    for (let dayNum = 1; dayNum <= 21; dayNum++) {
      const iso = `2026-12-${String(dayNum).padStart(2, "0")}`;
      const list = allTasks.filter((t) => t.effDay === iso && (!courseFilter || t.course === courseFilter));
      const exam = examByDay[iso];
      const hasPlan = allDays.includes(iso);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "plan-cal-cell" + (exam ? " has-exam" : "") + (!hasPlan && !list.length ? " is-muted" : "");
      cell.setAttribute("aria-current", String(iso === selectedDay));
      cell.innerHTML = `<strong>${dayNum}</strong><small>${list.length ? `${list.length}项` : (exam ? `${exam}考` : "—")}</small>`;
      cell.addEventListener("click", () => {
        if (!allDays.includes(iso)) {
          planData.days[iso] = planData.days[iso] || [];
        }
        selectedDay = iso;
        selectedTaskId = "";
        render();
      });
      grid.append(cell);
    }
    calViewEl.append(head, grid);
  }

  function render() {
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const allTasks = getAllTasksWithEffectiveDay();
    const allDays = Object.keys(planData.days || {}).sort();

    if (!selectedDay || !allDays.includes(selectedDay)) {
      const todayISO = window.SEMA.getShanghaiDateISO();
      selectedDay = allDays.find((d) => d >= todayISO) || allDays[0] || "";
    }

    if (examStripEl) {
      examStripEl.replaceChildren();
      window.SEMA.COURSES.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "plan-exam-chip";
        b.setAttribute("aria-current", String(selectedDay === c.examDate));
        b.textContent = `${c.shortCode} ${c.examDate.slice(5)}`;
        b.title = `${c.code} ${c.name} · 考试 ${c.examDate}`;
        b.addEventListener("click", () => {
          selectedDay = allDays.includes(c.examDate) ? c.examDate : selectedDay;
          courseFilter = c.code;
          document.querySelectorAll("#plan-course-filters [data-course]").forEach((btn) => {
            btn.setAttribute("aria-pressed", String(btn.dataset.course === courseFilter));
          });
          render();
        });
        examStripEl.append(b);
      });
    }

    const totalPending = allTasks.filter((t) => !mem.done[t.id] && statuses[t.id]?.state !== "skipped").length;
    const totalPendingMin = allTasks
      .filter((t) => !mem.done[t.id] && statuses[t.id]?.state !== "skipped")
      .reduce((acc, t) => acc + (t.minutes || 45), 0);

    const dayTasksAll = sortDayTasks(selectedDay, allTasks.filter((t) => t.effDay === selectedDay));
    const dayUsedMin = dayTasksAll
      .filter((t) => !mem.done[t.id])
      .reduce((acc, t) => acc + (t.minutes || 45), 0);
    const budget = prefs.budget || 240;
    const gapDelta = budget - dayUsedMin;

    if (gapSummary) {
      const gapText = gapDelta >= 0 ? `余量 ${gapDelta}m` : `超额缺口 ${Math.abs(gapDelta)}m`;
      gapSummary.textContent = `待学 ${totalPending}项(${totalPendingMin}m) · 本日 ${dayUsedMin}m / ${gapText}`;
    }

    renderCalendar(allDays, allTasks, mem);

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
      visible.forEach((t, idx) => {
        const hh = String(Math.floor(cursorMin / 60)).padStart(2, "0");
        const mm = String(cursorMin % 60).padStart(2, "0");
        const dur = Number(t.minutes || 45);
        cursorMin += dur;
        const isDone = Boolean(mem.done[t.id]);
        const isLocked = Boolean(prefs.locks[t.id]);
        const st = statuses[t.id]?.state || (isDone ? "done" : "planned");

        const row = document.createElement("div");
        row.className = "dk-row-btn";
        row.draggable = true;
        row.setAttribute("aria-current", String(t.id === selectedTaskId));
        row.tabIndex = 0;

        row.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", String(idx));
        });
        row.addEventListener("dragover", (e) => e.preventDefault());
        row.addEventListener("drop", (e) => {
          e.preventDefault();
          const fromIdx = Number(e.dataTransfer?.getData("text/plain"));
          if (!Number.isNaN(fromIdx) && fromIdx !== idx) {
            moveTaskInDay(selectedDay, visible[fromIdx].id, idx - fromIdx);
          }
        });
        row.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          selectedTaskId = t.id;
          render();
        });
        row.addEventListener("keydown", (e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            moveTaskInDay(selectedDay, t.id, -1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            moveTaskInDay(selectedDay, t.id, 1);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectedTaskId = t.id;
            render();
          }
        });

        const left = document.createElement("span");
        left.innerHTML = `<span style="font-family:monospace;color:var(--dk-cobalt);font-weight:800;margin-right:0.45rem;">${hh}:${mm}</span><strong>${t.topic}</strong><br><small style="color:var(--dk-muted);">${t.course} · ${t.kind || "精读"}${t.origDay !== t.effDay ? ` · 原 ${t.origDay.slice(5)}` : ""}</small>`;

        const right = document.createElement("span");
        right.className = "plan-timeline-actions";

        const up = document.createElement("button");
        up.type = "button";
        up.className = "plan-mini-btn";
        up.textContent = "↑";
        up.title = "提前顺位";
        up.disabled = idx === 0;
        up.addEventListener("click", () => moveTaskInDay(selectedDay, t.id, -1));

        const dn = document.createElement("button");
        dn.type = "button";
        dn.className = "plan-mini-btn";
        dn.textContent = "↓";
        dn.title = "延后顺位";
        dn.disabled = idx === visible.length - 1;
        dn.addEventListener("click", () => moveTaskInDay(selectedDay, t.id, 1));

        if (isLocked) {
          const lb = document.createElement("span");
          lb.className = "dk-badge is-gold";
          lb.textContent = "LOCK";
          right.append(lb);
        }
        const sb = document.createElement("span");
        sb.className = "dk-badge" + (isDone ? " is-blue" : "");
        sb.textContent = isDone ? "DONE" : st === "postponed" ? "顺延" : `${dur}m`;
        right.append(sb, up, dn);

        row.append(left, right);
        timelineListEl.append(row);
      });
    }

    // 待安排：复测（从真实错题/复测队列和逾期未学项提取）
    if (retestListEl) {
      retestListEl.replaceChildren();
      const retestItems = recallQueue.filter((q) => !mem.done[q.id]).slice(0, 3);
      if (!retestItems.length) {
        const item = document.createElement("div");
        item.className = "dk-row-item";
        item.innerHTML = `<span style="color:var(--dk-muted);">暂无额外待安排复测项</span><a href="recall.html" class="dk-badge is-blue">去自测 →</a>`;
        retestListEl.append(item);
      } else {
        retestItems.forEach((r) => {
          const row = document.createElement("div");
          row.className = "dk-row-item";
          const txt = document.createElement("span");
          txt.innerHTML = `<strong>待安排：${r.course}</strong> · ${r.topic || r.prompt}`;
          const go = document.createElement("a");
          go.className = "dk-badge is-gold";
          go.style.whiteSpace = "nowrap";
          go.style.flexShrink = "0";
          go.href = `recall.html`;
          go.textContent = "进入复测";
          row.append(txt, go);
          retestListEl.append(row);
        });
      }
    }

    // 右栏：严格对照图 17 四块结构渲染
    const active = visible.find((t) => t.id === selectedTaskId);
    detailBodyEl.replaceChildren();
    if (!active) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "请选择中间时间轴上的任意事项查看详情与编辑选项。";
      detailBodyEl.append(empty);
      return;
    }

    const isDone = Boolean(mem.done[active.id]);
    const isLocked = Boolean(prefs.locks[active.id]);
    const examDate = planData.courses?.[active.course]?.exam || "—";

    // Row 1: 完成条件
    const b1 = document.createElement("div");
    b1.className = "plan-detail-block";
    b1.innerHTML = `
      <h3><span>完成条件</span><span class="dk-badge is-blue">${active.course} · 考 ${examDate.slice(5)}</span></h3>
      <p style="margin:0;font-size:0.84rem;color:var(--dk-ink);">${active.prompt ? "合上资料回答：" + active.prompt : active.action || "按计划完成本章精读并合上资料复述核心推导。"}</p>
      <a class="dk-cta-bar" href="${active.url || "today.html"}"><span>打开对应章节 / 讲义</span><span aria-hidden="true">→</span></a>
    `;
    b1.querySelector("a").addEventListener("click", () => window.SEMA.saveLastRoute(active.url || "today.html", `${active.course} · ${active.topic}`));

    // Row 2: 锁定 / 拆分
    const b2 = document.createElement("div");
    b2.className = "plan-detail-block";
    b2.innerHTML = `<h3><span>锁定 / 拆分</span><span class="dk-badge ${isLocked ? "is-gold" : ""}">${isLocked ? "已锁定" : "可重排"}</span></h3>`;
    const b2Row = document.createElement("div");
    b2Row.className = "plan-edit-inline";
    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = "deck-btn";
    lockBtn.textContent = isLocked ? "解锁该项" : "锁定当前日期";
    lockBtn.addEventListener("click", () => {
      prefs.locks[active.id] = !isLocked;
      saveJson(PREF_KEY, prefs);
      render();
    });

    const splitBtn = document.createElement("button");
    splitBtn.type = "button";
    splitBtn.className = "deck-btn";
    const isSplitPart = Boolean(active.parentSplitId);
    splitBtn.textContent = isSplitPart ? "合并还原" : "拆分为两半";
    splitBtn.addEventListener("click", () => {
      snapshotUndo();
      if (isSplitPart) {
        delete taskSplits[active.parentSplitId];
        saveJson(SPLITS_KEY, taskSplits);
        selectedTaskId = active.parentSplitId;
        if (statusEl) statusEl.textContent = "已合并还原该任务。";
      } else {
        const halfA = Math.max(15, Math.ceil((active.minutes || 45) / 2 / 5) * 5);
        const halfB = Math.max(15, (active.minutes || 45) - halfA);
        taskSplits[active.id] = [
          { id: `${active.id}__a`, topic: `${active.topic}（上半段）`, minutes: halfA },
          { id: `${active.id}__b`, topic: `${active.topic}（下半段）`, minutes: halfB },
        ];
        saveJson(SPLITS_KEY, taskSplits);
        selectedTaskId = `${active.id}__a`;
        if (statusEl) statusEl.textContent = `已将「${active.topic}」拆分为 ${halfA}m + ${halfB}m。`;
      }
      render();
    });
    b2Row.append(lockBtn, splitBtn);
    b2.append(b2Row);

    // Row 3: 改日期 / 时长
    const b3 = document.createElement("div");
    b3.className = "plan-detail-block";
    b3.innerHTML = `<h3><span>改日期 / 时长</span><span style="font-size:0.74rem;color:var(--dk-muted);">即时保存同步</span></h3>`;
    const b3Row = document.createElement("div");
    b3Row.className = "plan-edit-inline";
    const daySelect = document.createElement("select");
    daySelect.setAttribute("aria-label", "修改目标日期");
    allDays.forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      opt.selected = d === active.effDay;
      daySelect.append(opt);
    });
    const durInput = document.createElement("input");
    durInput.type = "number";
    durInput.min = "15";
    durInput.max = "300";
    durInput.step = "15";
    durInput.value = String(active.minutes || 45);
    durInput.style.width = "72px";
    durInput.setAttribute("aria-label", "修改预计时长（分钟）");

    const applyEditBtn = document.createElement("button");
    applyEditBtn.type = "button";
    applyEditBtn.className = "deck-btn deck-btn-primary";
    applyEditBtn.textContent = "应用修改";
    applyEditBtn.addEventListener("click", () => {
      snapshotUndo();
      const targetDay = daySelect.value || active.effDay;
      const newMin = Math.max(15, Math.min(300, Number(durInput.value) || 45));
      if (targetDay !== active.effDay) {
        overrides[active.id] = targetDay;
        saveJson(OVERRIDE_KEY, overrides);
        window.SEMA.setTaskStatus(active.id, "postponed", `手动调整至 ${targetDay}`);
        selectedDay = targetDay;
      }
      taskEdits[active.id] = { ...(taskEdits[active.id] || {}), minutes: newMin };
      saveJson(EDITS_KEY, taskEdits);
      if (statusEl) statusEl.textContent = `已更新「${active.topic}」为 ${targetDay} · ${newMin} 分钟。`;
      render();
    });
    b3Row.append(daySelect, durInput, applyEditBtn);
    b3.append(b3Row);

    // Row 4: 撤销重排 / 完成同步
    const b4 = document.createElement("div");
    b4.className = "plan-detail-block";
    b4.style.borderBottom = "0";
    b4.innerHTML = `<h3><span>撤销重排 / 状态同步</span></h3>`;
    const b4Row = document.createElement("div");
    b4Row.className = "plan-edit-inline";

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "deck-btn deck-btn-primary";
    doneBtn.textContent = isDone ? "取消完成" : "标记已完成";
    doneBtn.addEventListener("click", () => {
      window.SEMA.toggleTaskDone(active.id, !isDone);
      window.SEMA.setTaskStatus(active.id, !isDone ? "done" : "planned", "PLAN 手动同步");
      render();
    });

    const detailUndoBtn = document.createElement("button");
    detailUndoBtn.id = "plan-detail-undo-btn";
    detailUndoBtn.type = "button";
    detailUndoBtn.className = "deck-btn";
    detailUndoBtn.disabled = !undoStack;
    detailUndoBtn.textContent = "撤销重排";
    detailUndoBtn.addEventListener("click", applyUndo);

    b4Row.append(doneBtn, detailUndoBtn);
    b4.append(b4Row);

    detailBodyEl.append(b1, b2, b3, b4);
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
      const candidates = sortDayTasks(selectedDay, getAllTasksWithEffectiveDay().filter(
        (t) => t.effDay === selectedDay && !mem.done[t.id] && !prefs.locks[t.id]
      ));
      let used = getAllTasksWithEffectiveDay()
        .filter((t) => t.effDay === selectedDay && !mem.done[t.id] && prefs.locks[t.id])
        .reduce((s, t) => s + (t.minutes || 45), 0);
      const budget = prefs.budget || 240;
      snapshotUndo();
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
      if (statusEl) {
        statusEl.textContent = moved
          ? `重排差异：已按 ${budget}m 预算将 ${moved} 项未锁定事项从 ${selectedDay.slice(5)} 调至 ${nextDay.slice(5)}（可点撤销）。`
          : `当前未锁定任务均在 ${budget} 分钟预算内，无需调往下一日。`;
      }
      render();
    });
  }

  if (undoBtn) {
    undoBtn.addEventListener("click", applyUndo);
  }

  window.SEMA.fetchWorkbenchData().then((wb) => {
    planData = wb.plan || { courses: {}, days: {} };
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const allItems = Object.values(planData.days || {}).flat();
    recallQueue = allItems.filter((item) => item.prompt && (!mem.done[item.id] || statuses[item.id]?.state === "postponed"));
    render();
  });
})();
