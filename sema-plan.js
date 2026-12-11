(() => {
  "use strict";
  if (!window.SEMA) return;

  const PREF_KEY = "sema.ui.planPrefs.v1";
  const OVERRIDE_KEY = "sema.ui.planDayOverride.v1";
  const EDITS_KEY = "sema.ui.planTaskEdits.v1";
  const SPLITS_KEY = "sema.ui.planTaskSplits.v1";
  const ORDER_KEY = "sema.ui.planDayOrder.v1";
  const CUSTOM_KEY = "sema.ui.planCustomTasks.v1";
  const CRITERIA_KEY = "sema.ui.planCriteria.v1";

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

  function syncAvatar() {
    const img = document.getElementById("pc-avatar-img");
    if (!img || !window.SEMA.getAtelierState) return;
    const st = window.SEMA.getAtelierState();
    if (st.attireSrc && img.getAttribute("src") !== st.attireSrc) {
      img.src = st.attireSrc;
    }
  }
  syncAvatar();
  window.addEventListener("storage", syncAvatar);
  window.addEventListener("sema:atelier-change", syncAvatar);

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  let prefs = loadJson(PREF_KEY, { budget: 240, locks: {}, calView: "month" });
  if (!["month", "week", "list"].includes(prefs.calView)) prefs.calView = "month";
  let overrides = loadJson(OVERRIDE_KEY, {});
  let taskEdits = loadJson(EDITS_KEY, {});
  let taskSplits = loadJson(SPLITS_KEY, {});
  let dayOrders = loadJson(ORDER_KEY, {});
  let customTasks = loadJson(CUSTOM_KEY, []);
  let criteriaChecks = loadJson(CRITERIA_KEY, {});
  let undoStack = null;

  let planData = { courses: {}, days: {} };
  let recallQueue = [];
  let selectedDay = "";
  let selectedTaskId = "";
  let courseFilter = "";

  const WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const WEEKDAYS_ZH = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

  const heroDayNum = document.getElementById("pc-hero-daynum");
  const heroWeekday = document.getElementById("pc-hero-weekday");
  const budgetInput = document.getElementById("plan-budget-min");
  const gapSummary = document.getElementById("plan-gap-summary");
  const calViewEl = document.getElementById("plan-calendar-view");
  const calSwitchBtns = [...document.querySelectorAll("#plan-view-switch [data-cal-view]")];
  const courseSelect = document.getElementById("plan-course-select");
  const timelineListEl = document.getElementById("plan-timeline-list");
  const retestListEl = document.getElementById("plan-retest-list");
  const timelineDateEl = document.getElementById("plan-timeline-date");
  const detailBodyEl = document.getElementById("plan-detail-body");
  const rescheduleBtn = document.getElementById("plan-reschedule-btn");
  const undoBtn = document.getElementById("plan-undo-btn");
  const statusEl = document.getElementById("plan-reschedule-status");
  const quickAddForm = document.getElementById("pc-quick-add-form");
  const startNextLink = document.getElementById("pc-start-next-link");

  function snapshotUndo() {
    undoStack = {
      overrides: { ...overrides },
      taskEdits: JSON.parse(JSON.stringify(taskEdits)),
      taskSplits: JSON.parse(JSON.stringify(taskSplits)),
      dayOrders: JSON.parse(JSON.stringify(dayOrders)),
      customTasks: JSON.parse(JSON.stringify(customTasks)),
    };
    if (undoBtn) undoBtn.disabled = false;
  }

  function applyUndo() {
    if (!undoStack) return;
    overrides = undoStack.overrides;
    taskEdits = undoStack.taskEdits;
    taskSplits = undoStack.taskSplits;
    dayOrders = undoStack.dayOrders;
    customTasks = undoStack.customTasks;
    undoStack = null;
    saveJson(OVERRIDE_KEY, overrides);
    saveJson(EDITS_KEY, taskEdits);
    saveJson(SPLITS_KEY, taskSplits);
    saveJson(ORDER_KEY, dayOrders);
    saveJson(CUSTOM_KEY, customTasks);
    if (undoBtn) undoBtn.disabled = true;
    if (statusEl) statusEl.textContent = "已撤销上一次编辑 / 重排";
    render();
  }

  if (budgetInput) {
    budgetInput.value = String(prefs.budget || 240);
    budgetInput.addEventListener("change", () => {
      prefs.budget = Math.max(60, Math.min(720, Number(budgetInput.value) || 240));
      saveJson(PREF_KEY, prefs);
      render();
    });
  }

  if (courseSelect) {
    courseSelect.addEventListener("change", () => {
      courseFilter = courseSelect.value || "";
      render();
    });
  }

  calSwitchBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.calView === prefs.calView));
    btn.addEventListener("click", () => {
      prefs.calView = btn.dataset.calView || "month";
      saveJson(PREF_KEY, prefs);
      calSwitchBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    });
  });

  const openQuickAdd = () => {
    if (!quickAddForm) return;
    quickAddForm.hidden = false;
    const topicIn = document.getElementById("pc-add-topic");
    if (topicIn) topicIn.focus();
  };
  document.getElementById("pc-add-task-btn")?.addEventListener("click", openQuickAdd);
  document.getElementById("pc-foot-add")?.addEventListener("click", openQuickAdd);
  document.getElementById("pc-add-cancel")?.addEventListener("click", () => {
    if (quickAddForm) quickAddForm.hidden = true;
  });

  if (quickAddForm) {
    quickAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const course = document.getElementById("pc-add-course")?.value || "BME6145";
      const topic = (document.getElementById("pc-add-topic")?.value || "").trim();
      const minutes = Math.max(15, Math.min(180, Number(document.getElementById("pc-add-mins")?.value) || 30));
      if (!topic) return;
      snapshotUndo();
      const id = `custom-${Date.now()}`;
      const newTask = {
        id,
        course,
        day: selectedDay,
        minutes,
        kind: "新增任务",
        topic,
        action: `自主补充复习：${topic}，结束后复述重点并在右侧保存完成。`,
        url: `map-6145.html?course=${course}`,
      };
      customTasks.push(newTask);
      saveJson(CUSTOM_KEY, customTasks);
      selectedTaskId = id;
      quickAddForm.reset();
      quickAddForm.hidden = true;
      if (statusEl) statusEl.textContent = `已加入「${topic}」到 ${selectedDay.slice(5)}`;
      render();
    });
  }

  function shiftDayISO(iso, delta) {
    const dt = new Date(`${iso}T12:00:00Z`);
    if (Number.isNaN(dt.getTime())) return iso;
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().slice(0, 10);
  }
  document.getElementById("pc-prev-day")?.addEventListener("click", () => {
    if (!selectedDay) return;
    const next = shiftDayISO(selectedDay, -1);
    if (next >= "2026-11-30" && next <= "2027-01-03") {
      selectedDay = next;
      selectedTaskId = "";
      render();
    }
  });
  document.getElementById("pc-next-day")?.addEventListener("click", () => {
    if (!selectedDay) return;
    const next = shiftDayISO(selectedDay, 1);
    if (next >= "2026-11-30" && next <= "2027-01-03") {
      selectedDay = next;
      selectedTaskId = "";
      render();
    }
  });
  document.getElementById("pc-today-btn")?.addEventListener("click", () => {
    const todayISO = window.SEMA.getShanghaiDateISO();
    selectedDay = todayISO >= "2026-12-01" && todayISO <= "2026-12-31" ? todayISO : "2026-12-12";
    selectedTaskId = "";
    render();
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
    for (const ct of customTasks) {
      const effDay = overrides[ct.id] || ct.day || selectedDay;
      const edit = taskEdits[ct.id] || {};
      out.push({
        ...ct,
        minutes: edit.minutes || ct.minutes,
        origDay: ct.day || selectedDay,
        effDay,
        isCustom: true,
      });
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
    if (statusEl) statusEl.textContent = "已调整任务时间顺序";
    render();
  }

  function formatHourMin(mins) {
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  function buildDecMonthDates() {
    // 2026-12-01 是星期二，因此 Mon..Sun 网格从 2026-11-30 开始共 35 格到 2027-01-03
    const dates = [];
    for (let i = 0; i < 35; i++) {
      dates.push(shiftDayISO("2026-11-30", i));
    }
    return dates;
  }

  function renderCalendar(allDays, allTasks, mem) {
    if (!calViewEl) return;
    calViewEl.replaceChildren();
    const examByDay = {};
    window.SEMA.COURSES.forEach((c) => {
      if (c.examDate) examByDay[c.examDate] = c;
    });

    if (prefs.calView === "list") {
      // 考试视图：按五科考试优先顺序排列
      const wrap = document.createElement("div");
      wrap.className = "pc-exam-view-list";
      window.SEMA.COURSES.forEach((c) => {
        const courseTasks = allTasks.filter((t) => t.course === c.code);
        const done = courseTasks.filter((t) => mem.done[t.id]).length;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pc-exam-row" + (selectedDay === c.examDate ? " is-selected" : "");
        btn.innerHTML =
          `<div><strong>${c.code} · ${c.name}</strong><small>${c.examDate} 考试 · ${c.landmarkTheme}</small></div>` +
          `<span class="dk-badge ${c.statusKind === "active" ? "is-blue" : "is-gold"}">${done}/${courseTasks.length}</span>`;
        btn.addEventListener("click", () => {
          selectedDay = c.examDate;
          selectedTaskId = "";
          render();
        });
        wrap.append(btn);
      });
      calViewEl.append(wrap);
      return;
    }

    if (prefs.calView === "week") {
      const monthDates = buildDecMonthDates();
      const idx = Math.max(0, monthDates.indexOf(selectedDay));
      const weekStart = Math.floor(idx / 7) * 7;
      const slice = monthDates.slice(weekStart, weekStart + 7);
      const head = document.createElement("div");
      head.className = "pc-cal-weekdays";
      head.innerHTML = "<span><em>MON</em>一</span><span><em>TUE</em>二</span><span><em>WED</em>三</span><span><em>THU</em>四</span><span><em>FRI</em>五</span><span><em>SAT</em>六</span><span><em>SUN</em>日</span>";
      const grid = document.createElement("div");
      grid.className = "pc-week-rows";
      slice.forEach((iso) => {
        const list = allTasks.filter((t) => t.effDay === iso && (!courseFilter || t.course === courseFilter));
        const exam = examByDay[iso];
        const mins = list.reduce((s, t) => s + (t.minutes || 45), 0);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "pc-week-card" + (iso === selectedDay ? " is-selected" : "");
        const dayNum = Number(iso.slice(8));
        row.innerHTML =
          `<div class="pc-wk-left"><strong>${iso.slice(5, 7)}/${dayNum}</strong><span>${WEEKDAYS_ZH[new Date(iso + "T12:00:00Z").getUTCDay()]}</span></div>` +
          `<div class="pc-wk-mid">${list.length ? `${list.length} 项任务 · ${mins} min` : (exam ? `${exam.shortCode} 考试日` : "空闲缓冲时段")}</div>` +
          (exam ? `<span class="dk-badge is-gold">${exam.shortCode} 考</span>` : "");
        row.addEventListener("click", () => {
          selectedDay = iso;
          selectedTaskId = "";
          render();
        });
        grid.append(row);
      });
      calViewEl.append(head, grid);
      return;
    }

    // 默认月视图：2026 年 12 月 7×5 网格（含 11/30 及 1/1–1/3 边界与三角/圆点标注）
    const head = document.createElement("div");
    head.className = "pc-cal-weekdays";
    head.innerHTML = "<span><em>MON</em>一</span><span><em>TUE</em>二</span><span><em>WED</em>三</span><span><em>THU</em>四</span><span><em>FRI</em>五</span><span><em>SAT</em>六</span><span><em>SUN</em>日</span>";
    const grid = document.createElement("div");
    grid.className = "pc-month-matrix";

    buildDecMonthDates().forEach((iso) => {
      const list = allTasks.filter((t) => t.effDay === iso && (!courseFilter || t.course === courseFilter));
      const exam = examByDay[iso];
      const inDec = iso.startsWith("2026-12-");
      const dayText = inDec ? String(Number(iso.slice(8))) : `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
      const isSelected = iso === selectedDay;

      let microLabel = "";
      if (exam) microLabel = `${exam.shortCode} 考`;
      else if (list.length) {
        const first = list[0];
        microLabel = `${first.course.replace("BME", "")} ${first.kind === "闭卷自检" ? "自测" : first.kind === "隔日复测" ? "复测" : "复习"}`;
      }

      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "pc-day-cell" + (isSelected ? " is-selected" : "") + (!inDec ? " is-out" : "") + (exam ? " has-exam" : "");
      cell.setAttribute("aria-pressed", String(isSelected));
      cell.innerHTML =
        `<span class="pc-day-num">${dayText}</span>` +
        `<span class="pc-day-marks">${list.length ? '<i class="mk-dot"></i>' : ""}${exam ? '<i class="mk-tri"></i>' : ""}</span>` +
        (microLabel ? `<span class="pc-day-note">${microLabel}</span>` : "");
      cell.addEventListener("click", () => {
        selectedDay = iso;
        selectedTaskId = "";
        render();
      });
      grid.append(cell);
    });
    calViewEl.append(head, grid);
  }

  function renderDetailPanel(active, allDays, mem, isLocked) {
    detailBodyEl.replaceChildren();
    if (!active) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "今日在此筛选条件下暂无选中任务，可在中间点击「+ 新增任务」或从下方未安排列表加入。";
      detailBodyEl.append(empty);
      return;
    }

    const isDone = Boolean(mem.done[active.id]);
    const isSplitPart = Boolean(active.parentSplitId);
    const examDate = planData.courses?.[active.course]?.exam || "—";
    const checks = criteriaChecks[active.id] || [false, false, false];

    const titleWrap = document.createElement("div");
    titleWrap.className = "pc-detail-title";
    titleWrap.innerHTML =
      `<span class="pc-detail-icon" aria-hidden="true">📄</span>` +
      `<div><strong>${active.course} / ${active.kind || "专题复习"}</strong><span>${active.topic}</span></div>`;
    detailBodyEl.append(titleWrap);

    const specGrid = document.createElement("div");
    specGrid.className = "pc-spec-table";

    const addRow = (k, contentNodeOrHtml) => {
      const row = document.createElement("div");
      row.className = "pc-spec-row";
      const label = document.createElement("span");
      label.className = "pc-spec-k";
      label.textContent = k;
      const val = document.createElement("div");
      val.className = "pc-spec-v";
      if (typeof contentNodeOrHtml === "string") val.innerHTML = contentNodeOrHtml;
      else val.append(contentNodeOrHtml);
      row.append(label, val);
      specGrid.append(row);
    };

    const srcAnchor = document.createElement("a");
    srcAnchor.className = "pc-source-link";
    srcAnchor.href = active.url || `map-6145.html?course=${active.course}`;
    srcAnchor.textContent = `${active.course} 对应讲义 / 题解 (${examDate.slice(5)} 考) ↗`;
    srcAnchor.addEventListener("click", () => window.SEMA.saveLastRoute({ label: `${active.course} · ${active.topic}`, href: srcAnchor.href, course: active.course }));
    addRow("资料来源", srcAnchor);

    const goalP = document.createElement("p");
    goalP.className = "pc-goal-text";
    goalP.textContent = active.action || active.prompt || "合上资料独立写出关键公式、约束条件或解题步骤。";
    addRow("任务目标", goalP);

    const durWrap = document.createElement("div");
    durWrap.className = "pc-inline-input";
    const durInput = document.createElement("input");
    durInput.type = "number";
    durInput.min = "15";
    durInput.max = "240";
    durInput.step = "15";
    durInput.value = String(active.minutes || 45);
    durInput.setAttribute("aria-label", "预计时长");
    const durUnit = document.createElement("span");
    durUnit.textContent = "min";
    durWrap.append(durInput, durUnit);
    addRow("预计时长", durWrap);

    const critWrap = document.createElement("div");
    critWrap.className = "pc-criteria-list";
    const critLabels = [
      active.prompt ? `闭卷答出：${active.prompt.slice(0, 26)}` : "独立完成全部关键推导",
      "核对标准答案并标注易错点",
      "整理核心公式、单位与边界条件",
    ];
    critLabels.forEach((txt, idx) => {
      const lb = document.createElement("label");
      lb.className = "pc-crit-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(checks[idx]);
      cb.addEventListener("change", () => {
        const nextArr = [...(criteriaChecks[active.id] || [false, false, false])];
        nextArr[idx] = cb.checked;
        criteriaChecks[active.id] = nextArr;
        saveJson(CRITERIA_KEY, criteriaChecks);
      });
      const sp = document.createElement("span");
      sp.textContent = txt;
      lb.append(cb, sp);
      critWrap.append(lb);
    });
    addRow("完成条件", critWrap);

    addRow(
      "优先级",
      `<strong class="${active.kind === "主攻" ? "is-prio-high" : ""}">${active.kind === "主攻" ? "高 ///" : active.kind || "常规"}</strong>`
    );

    const statusBtn = document.createElement("button");
    statusBtn.type = "button";
    statusBtn.className = "pc-status-toggle" + (isDone ? " is-done" : "");
    statusBtn.textContent = isDone ? "已完成（点击撤销）" : isLocked ? "未完成 · 已锁定" : "未完成（点击标为完成）";
    statusBtn.addEventListener("click", () => {
      window.SEMA.toggleTaskDone(active.id, !isDone);
      window.SEMA.setTaskStatus(active.id, !isDone ? "done" : "planned", "PLAN 切换完成");
      render();
    });
    addRow("任务状态", statusBtn);

    const daySelect = document.createElement("select");
    daySelect.className = "pc-day-select";
    daySelect.setAttribute("aria-label", "时间安排日期");
    const dayOpts = new Set([...allDays, ...buildDecMonthDates().slice(1, 31)]);
    [...dayOpts].sort().forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      opt.selected = d === active.effDay;
      daySelect.append(opt);
    });
    addRow("时间安排", daySelect);

    detailBodyEl.append(specGrid);

    // 4 格图标动作条：锁定 / 拆分 / 改期延后 / 撤销
    const iconBar = document.createElement("div");
    iconBar.className = "pc-icon-actions";

    const mkIconBtn = (svgPath, labelText, activeFlag, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pc-icon-btn" + (activeFlag ? " is-active" : "");
      b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${svgPath}</svg><span>${labelText}</span>`;
      b.addEventListener("click", onClick);
      return b;
    };

    iconBar.append(
      mkIconBtn(
        '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        isLocked ? "已锁定" : "锁定",
        isLocked,
        () => {
          prefs.locks[active.id] = !isLocked;
          saveJson(PREF_KEY, prefs);
          render();
        }
      ),
      mkIconBtn(
        '<path d="M4 7h6l4 10h6M20 7h-6l-1.5 3.5M10 17H4"/>',
        isSplitPart ? "合并" : "拆分",
        isSplitPart,
        () => {
          snapshotUndo();
          if (isSplitPart) {
            delete taskSplits[active.parentSplitId];
            saveJson(SPLITS_KEY, taskSplits);
            selectedTaskId = active.parentSplitId;
            if (statusEl) statusEl.textContent = "已合并还原拆分子项";
          } else {
            const halfA = Math.max(15, Math.ceil((active.minutes || 45) / 2 / 5) * 5);
            const halfB = Math.max(15, (active.minutes || 45) - halfA);
            taskSplits[active.id] = [
              { id: `${active.id}__a`, topic: `${active.topic}（上半）`, minutes: halfA },
              { id: `${active.id}__b`, topic: `${active.topic}（下半）`, minutes: halfB },
            ];
            saveJson(SPLITS_KEY, taskSplits);
            selectedTaskId = `${active.id}__a`;
            if (statusEl) statusEl.textContent = `已拆分为 ${halfA}m + ${halfB}m`;
          }
          render();
        }
      ),
      mkIconBtn(
        '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M8 3v4M16 3v4M4 10h16M10 14h4"/>',
        "改期/延后",
        false,
        () => {
          snapshotUndo();
          const nextD = shiftDayISO(active.effDay, 1);
          overrides[active.id] = nextD;
          saveJson(OVERRIDE_KEY, overrides);
          window.SEMA.setTaskStatus(active.id, "postponed", `改期至 ${nextD}`);
          selectedDay = nextD;
          if (statusEl) statusEl.textContent = `已改期延后至 ${nextD.slice(5)}`;
          render();
        }
      ),
      mkIconBtn(
        '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
        "撤销",
        false,
        applyUndo
      )
    );
    detailBodyEl.append(iconBar);

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "pc-save-cta";
    saveBtn.innerHTML = '<span>保存安排</span><span lang="en">/ SAVE</span>';
    saveBtn.addEventListener("click", () => {
      snapshotUndo();
      const targetDay = daySelect.value || active.effDay;
      const newMin = Math.max(15, Math.min(240, Number(durInput.value) || 45));
      if (targetDay !== active.effDay) {
        overrides[active.id] = targetDay;
        saveJson(OVERRIDE_KEY, overrides);
        window.SEMA.setTaskStatus(active.id, "postponed", `调整至 ${targetDay}`);
        selectedDay = targetDay;
      }
      taskEdits[active.id] = { ...(taskEdits[active.id] || {}), minutes: newMin };
      saveJson(EDITS_KEY, taskEdits);
      if (statusEl) statusEl.textContent = `已保存：${targetDay.slice(5)} · ${newMin} min`;
      render();
    });
    detailBodyEl.append(saveBtn);
  }

  function render() {
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const allTasks = getAllTasksWithEffectiveDay();
    const allDays = Object.keys(planData.days || {}).sort();

    if (!selectedDay) {
      const todayISO = window.SEMA.getShanghaiDateISO();
      selectedDay = allDays.find((d) => d >= todayISO) || allDays[0] || "2026-12-12";
    }

    if (heroDayNum) heroDayNum.textContent = String(Number(selectedDay.slice(8)));
    if (heroWeekday) {
      const wd = new Date(`${selectedDay}T12:00:00Z`).getUTCDay();
      heroWeekday.textContent = `当前选择 ${WEEKDAYS_EN[wd]} / ${WEEKDAYS_ZH[wd]}`;
    }

    const totalPending = allTasks.filter((t) => !mem.done[t.id] && statuses[t.id]?.state !== "skipped").length;
    const dayTasksAll = sortDayTasks(selectedDay, allTasks.filter((t) => t.effDay === selectedDay));
    const dayUsedMin = dayTasksAll.filter((t) => !mem.done[t.id]).reduce((acc, t) => acc + (t.minutes || 45), 0);
    const budget = prefs.budget || 240;
    const gapDelta = budget - dayUsedMin;
    if (gapSummary) {
      gapSummary.textContent = gapDelta >= 0
        ? `待学 ${totalPending} 项 · 今日余量 ${gapDelta}m`
        : `待学 ${totalPending} 项 · 超出预算 ${Math.abs(gapDelta)}m`;
    }

    renderCalendar(allDays, allTasks, mem);

    const visible = dayTasksAll.filter((t) => !courseFilter || t.course === courseFilter);
    if (timelineDateEl) timelineDateEl.textContent = selectedDay;
    if (!visible.some((t) => t.id === selectedTaskId)) {
      selectedTaskId = visible[0]?.id || "";
    }

    // 渲染时间轴条目（附左侧整点刻度柱与可用时间槽）
    timelineListEl.replaceChildren();
    let cursorMin = 9 * 60;

    if (!visible.length) {
      const freeSlot = document.createElement("div");
      freeSlot.className = "pc-tl-row is-free";
      freeSlot.innerHTML =
        `<span class="pc-tl-hour">09:00</span>` +
        `<span class="pc-tl-axis"><i class="tl-circle"></i></span>` +
        `<button type="button" class="pc-tl-card is-free-slot"><span>可用时间 (${Math.round(budget / 60)} h)</span><strong>+ 新增或安排任务</strong></button>`;
      freeSlot.querySelector("button").addEventListener("click", openQuickAdd);
      timelineListEl.append(freeSlot);
    } else {
      visible.forEach((t, idx) => {
        const dur = Number(t.minutes || 45);
        const startLabel = formatHourMin(cursorMin);
        const endLabel = formatHourMin(cursorMin + dur);
        cursorMin += dur;

        const isDone = Boolean(mem.done[t.id]);
        const isLocked = Boolean(prefs.locks[t.id]);
        const isSelected = t.id === selectedTaskId;

        const row = document.createElement("div");
        row.className = "pc-tl-row";
        row.draggable = true;
        row.addEventListener("dragstart", (e) => e.dataTransfer?.setData("text/plain", String(idx)));
        row.addEventListener("dragover", (e) => e.preventDefault());
        row.addEventListener("drop", (e) => {
          e.preventDefault();
          const fromIdx = Number(e.dataTransfer?.getData("text/plain"));
          if (!Number.isNaN(fromIdx) && fromIdx !== idx) moveTaskInDay(selectedDay, visible[fromIdx].id, idx - fromIdx);
        });

        const hourSpan = document.createElement("span");
        hourSpan.className = "pc-tl-hour";
        hourSpan.textContent = startLabel;

        const axisSpan = document.createElement("span");
        axisSpan.className = "pc-tl-axis";
        axisSpan.innerHTML = `<i class="tl-circle${isSelected ? " is-active" : ""}"></i>`;

        const card = document.createElement("div");
        card.className = "pc-tl-card" + (isSelected ? " is-selected" : "") + (isDone ? " is-done" : "");
        card.tabIndex = 0;
        card.innerHTML =
          `<div class="pc-tl-card-main">` +
            `<span class="pc-tl-time">${startLabel}–${endLabel} <em>(${dur} min)</em></span>` +
            `<strong class="pc-tl-title">${t.course} · ${t.topic}</strong>` +
          `</div>` +
          `<div class="pc-tl-card-ctrl">` +
            (isLocked ? '<span class="pc-lock-pip" title="已锁定">🔒</span>' : "") +
            `<button type="button" class="pc-sort-btn" data-mv="-1" title="提前" ${idx === 0 ? "disabled" : ""}>↑</button>` +
            `<button type="button" class="pc-sort-btn" data-mv="1" title="延后" ${idx === visible.length - 1 ? "disabled" : ""}>↓</button>` +
          `</div>`;

        card.addEventListener("click", (e) => {
          const mv = e.target.closest("[data-mv]");
          if (mv) {
            e.stopPropagation();
            moveTaskInDay(selectedDay, t.id, Number(mv.dataset.mv));
            return;
          }
          selectedTaskId = t.id;
          render();
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "ArrowUp") { e.preventDefault(); moveTaskInDay(selectedDay, t.id, -1); }
          else if (e.key === "ArrowDown") { e.preventDefault(); moveTaskInDay(selectedDay, t.id, 1); }
          else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectedTaskId = t.id; render(); }
        });

        row.append(hourSpan, axisSpan, card);
        timelineListEl.append(row);
      });

      if (gapDelta > 15) {
        const freeSlot = document.createElement("div");
        freeSlot.className = "pc-tl-row is-free";
        freeSlot.innerHTML =
          `<span class="pc-tl-hour">${formatHourMin(cursorMin)}</span>` +
          `<span class="pc-tl-axis"><i class="tl-circle"></i></span>` +
          `<button type="button" class="pc-tl-card is-free-slot"><span>可用余量 (${gapDelta} min)</span><strong>+ 安排任务</strong></button>`;
        freeSlot.querySelector("button").addEventListener("click", openQuickAdd);
        timelineListEl.append(freeSlot);
      }
    }

    // 底部 20:00 到期复测提示槽（直达 RECALL）
    const recallPending = recallQueue.filter((q) => !mem.done[q.id]);
    if (recallPending.length) {
      const revRow = document.createElement("div");
      revRow.className = "pc-tl-row is-review";
      revRow.innerHTML =
        `<span class="pc-tl-hour">20:00</span>` +
        `<span class="pc-tl-axis"><i class="tl-circle"></i></span>` +
        `<a href="recall.html" class="pc-tl-card is-review-slot"><span>20:00–20:15 <em>(15 min)</em></span><strong>到期复测（${recallPending.length} 题待回顾）</strong><span aria-hidden="true">↻</span></a>`;
      timelineListEl.append(revRow);
    }

    // 未安排任务队列：把非当日但未完成的任务列在下方（点一下加入今日）
    if (retestListEl) {
      retestListEl.replaceChildren();
      const unscheduled = allTasks
        .filter((t) => !mem.done[t.id] && t.effDay !== selectedDay && (!courseFilter || t.course === courseFilter))
        .slice(0, 4);
      if (!unscheduled.length) {
        retestListEl.innerHTML = '<div class="pc-unsch-empty">当前未安排待办已清空，或可切换日期浏览。</div>';
      } else {
        unscheduled.forEach((u) => {
          const item = document.createElement("div");
          item.className = "pc-unsch-item";
          item.innerHTML =
            `<button type="button" class="pc-unsch-add" title="排入当前选定日期">+</button>` +
            `<span class="pc-unsch-title">${u.course} · ${u.topic}</span>` +
            `<span class="pc-unsch-dur">(预计 ${u.minutes || 45} min)</span>`;
          item.querySelector("button").addEventListener("click", () => {
            snapshotUndo();
            overrides[u.id] = selectedDay;
            saveJson(OVERRIDE_KEY, overrides);
            selectedTaskId = u.id;
            if (statusEl) statusEl.textContent = `已将「${u.topic}」排入 ${selectedDay.slice(5)}`;
            render();
          });
          retestListEl.append(item);
        });
      }
    }

    const active = visible.find((t) => t.id === selectedTaskId) || visible[0] || null;
    if (startNextLink) {
      const nextTodo = visible.find((t) => !mem.done[t.id]) || active;
      startNextLink.href = nextTodo?.url || "today.html";
    }
    renderDetailPanel(active, allDays, mem, active ? Boolean(prefs.locks[active.id]) : false);
  }

  if (rescheduleBtn) {
    rescheduleBtn.addEventListener("click", () => {
      const mem = window.SEMA.getStudyMemory();
      const allDays = Object.keys(planData.days || {}).sort();
      const nextDay = shiftDayISO(selectedDay, 1);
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
        if (used + mins <= budget || used === 0) used += mins;
        else {
          overrides[item.id] = allDays.includes(nextDay) ? nextDay : shiftDayISO(selectedDay, 1);
          window.SEMA.setTaskStatus(item.id, "postponed", `预算重排至 ${overrides[item.id]}`);
          moved++;
        }
      }
      saveJson(OVERRIDE_KEY, overrides);
      if (statusEl) statusEl.textContent = moved ? `已重排 ${moved} 项至次日` : `未锁定任务均在 ${budget}m 预算内`;
      render();
    });
  }

  if (undoBtn) undoBtn.addEventListener("click", applyUndo);

  window.SEMA.fetchWorkbenchData().then((wb) => {
    planData = wb.plan || { courses: {}, days: {} };
    const mem = window.SEMA.getStudyMemory();
    const allItems = Object.values(planData.days || {}).flat();
    recallQueue = allItems.filter((item) => item.prompt && !mem.done[item.id]);
    render();
  });
})();
