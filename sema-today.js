(() => {
  "use strict";
  if (!window.SEMA) return;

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

  let planData = null;
  let catalogGroups = [];
  let activeDay = new URLSearchParams(location.search).get("day") || "";
  let activeGroup = "all";
  let selectedTaskId = "";
  let activeCallout = "action";

  const dayPicker = document.getElementById("day-picker");
  const listRoot = document.getElementById("today-task-list");
  const groupBtns = [...document.querySelectorAll("#group-tabs .rail-tab")];

  function resolveRelatedMaterials(task) {
    if (!task) return [];
    const seen = new Set();
    const out = [];
    const pushItem = (label, url) => {
      if (!label || !url) return;
      const cleanUrl = String(url).trim();
      if (!cleanUrl || seen.has(cleanUrl)) return;
      seen.add(cleanUrl);
      out.push({ label: String(label).trim(), url: cleanUrl });
    };

    for (const r of task.related || []) {
      pushItem(r.label, r.url);
    }

    const shortTopic = String(task.topic || "").split("·")[0].trim() || "本节主讲义";
    if (task.url) {
      pushItem(`主入口 · ${shortTopic}`, task.url);
    }

    const hay = `${task.topic || ""} ${task.action || ""} ${task.kind || ""}`;
    const cfg = window.SEMA?.COURSE_MAPS?.[task.course];
    if (cfg) {
      for (const ch of cfg.chapters || []) {
        const kw = String(ch.shortTitle || "").replace(/[与、\s]/g, "");
        if (kw && (hay.includes(ch.code) || hay.includes(ch.shortTitle) || (kw.length >= 2 && hay.includes(kw.slice(0, 2))))) {
          pushItem(`${ch.code} · ${ch.shortTitle}`, ch.sampleHref || ch.href);
        }
      }
      for (const ex of cfg.extraLinks || []) {
        pushItem(ex.label, ex.href);
      }
      if (cfg.exNode) {
        pushItem(`${cfg.exNode.title} (${cfg.exNode.tag || "自测"})`, cfg.exNode.href);
      }
      pushItem(`${cfg.code} 连续章节地图`, `map-6145.html?course=${cfg.code}`);
    }

    const catGroup = catalogGroups.find((g) => g.course === task.course);
    if (catGroup) {
      for (const item of catGroup.items || []) {
        if (out.length >= 6) break;
        if (!item.localOnly && item.href) {
          pushItem(item.title, item.href);
        }
      }
    }

    return out.slice(0, 6);
  }

  function getDayTasks() {
    if (!planData?.days) return [];
    return planData.days[activeDay] || [];
  }

  function filterTasks(tasks, mem) {
    if (activeGroup === "focus") return tasks.filter((t) => t.kind === "主攻");
    if (activeGroup === "other") return tasks.filter((t) => t.kind !== "主攻");
    if (activeGroup === "done") return tasks.filter((t) => Boolean(mem.done[t.id]));
    return tasks;
  }

  function renderInspector(task, mem, statuses) {
    if (!task) {
      document.getElementById("ins-eyebrow").textContent = "NO TASK";
      document.getElementById("ins-title").textContent = "当前分组下暂无任务";
      document.getElementById("ins-specs").innerHTML = "";
      document.getElementById("ins-action-text").textContent = "请切换日期或任务分组。";
      document.getElementById("ins-actions").replaceChildren();
      document.getElementById("ins-recall-box").hidden = true;
      return;
    }

    const isDone = Boolean(mem.done[task.id]);
    const st = statuses[task.id]?.status || "normal";
    const statusLabel = isDone ? "已完成" : st === "postponed" ? "已顺延" : st === "skipped" ? "已跳过" : "待执行";

    document.getElementById("stage-task-id").textContent = `ID: ${task.id}`;
    document.getElementById("stage-course-badge").textContent = `${task.course} // ${task.minutes} MIN`;

    const calloutsRoot = document.getElementById("stage-callouts");
    const calloutBox = document.getElementById("stage-callout-box");
    const relatedList = resolveRelatedMaterials(task);
    const callouts = [
      { key: "action", label: "任务目标", text: task.action },
      { key: "related", label: `相关资料 (${relatedList.length})`, items: relatedList },
      { key: "prompt", label: "自检问题", text: task.prompt || "完成后合上资料口头复述要点。" },
    ];
    calloutsRoot.replaceChildren();
    callouts.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "callout-chip";
      b.textContent = c.label;
      b.setAttribute("aria-pressed", String(c.key === activeCallout));
      b.addEventListener("click", () => {
        activeCallout = c.key;
        renderInspector(task, mem, statuses);
      });
      calloutsRoot.append(b);
    });
    const currentCallout = callouts.find((c) => c.key === activeCallout) || callouts[0];
    if (currentCallout.key === "related") {
      calloutBox.replaceChildren();
      if (currentCallout.items.length) {
        const listEl = document.createElement("div");
        listEl.className = "callout-link-list";
        currentCallout.items.forEach((item) => {
          const link = document.createElement("a");
          link.className = "callout-link";
          link.href = item.url;
          link.innerHTML = `<span>${item.label}</span><span aria-hidden="true">↗</span>`;
          listEl.append(link);
        });
        calloutBox.append(listEl);
      } else {
        calloutBox.textContent = "该任务主入口即对应讲义/题解页。";
      }
    } else {
      calloutBox.textContent = currentCallout.text;
    }

    document.getElementById("ins-eyebrow").textContent = `${task.course} · ${task.kind} · ${statusLabel}`;
    document.getElementById("ins-title").textContent = task.topic;
    document.getElementById("ins-specs").innerHTML = `
      <dt>taskId</dt><dd><code>${task.id}</code></dd>
      <dt>预计时长</dt><dd>${task.minutes} 分钟</dd>
      <dt>状态</dt><dd>${statusLabel}</dd>
      <dt>完成条件</dt><dd>读完并能合上资料独立说出关键步骤或算出一题</dd>
    `;
    document.getElementById("ins-action-text").textContent = task.action;

    const recallBox = document.getElementById("ins-recall-box");
    recallBox.hidden = !task.prompt;
    recallBox.open = false;
    document.getElementById("ins-recall-prompt").textContent = task.prompt || "";
    document.getElementById("ins-recall-answer").textContent = task.answer || "";

    const actions = document.getElementById("ins-actions");
    actions.replaceChildren();

    const start = document.createElement("a");
    start.className = "deck-btn deck-btn-primary";
    start.href = task.url;
    start.textContent = "开始学习 →";
    start.addEventListener("click", () => {
      window.SEMA.saveLastRoute({
        label: `${task.course} · ${task.topic.split("·")[0].trim()}`,
        href: task.url,
        course: task.course,
      });
    });
    actions.append(start);

    const toggleDone = document.createElement("button");
    toggleDone.type = "button";
    toggleDone.className = "deck-btn";
    toggleDone.textContent = isDone ? "撤销完成" : "标记完成";
    toggleDone.setAttribute("aria-pressed", String(isDone));
    toggleDone.addEventListener("click", () => {
      window.SEMA.toggleTaskDone(task.id);
      render();
    });
    actions.append(toggleDone);

    const postpone = document.createElement("button");
    postpone.type = "button";
    postpone.className = "deck-btn";
    postpone.textContent = st === "postponed" ? "取消顺延" : "顺延";
    postpone.addEventListener("click", () => {
      window.SEMA.setTaskStatus(task.id, st === "postponed" ? "normal" : "postponed");
      render();
    });
    actions.append(postpone);

    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "deck-btn";
    skip.textContent = st === "skipped" ? "取消跳过" : "跳过";
    skip.addEventListener("click", () => {
      window.SEMA.setTaskStatus(task.id, st === "skipped" ? "normal" : "skipped");
      render();
    });
    actions.append(skip);
  }

  function render() {
    const dayTasks = getDayTasks();
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const filtered = filterTasks(dayTasks, mem);

    const doneTotal = dayTasks.filter((t) => mem.done[t.id]).length;
    const minsTotal = dayTasks.reduce((s, t) => s + (t.minutes || 0), 0);
    document.getElementById("today-count-text").textContent = `${activeDay} · 已完成 ${doneTotal} / ${dayTasks.length}`;
    document.getElementById("today-minutes-text").textContent = `净学习 ${minsTotal} 分钟`;

    if (!filtered.some((t) => t.id === selectedTaskId)) {
      selectedTaskId = filtered[0]?.id || "";
    }

    listRoot.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "该分组暂无任务。";
      listRoot.append(empty);
    }

    for (const task of filtered) {
      const isDone = Boolean(mem.done[task.id]);
      const st = statuses[task.id]?.status || "normal";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "deck-item";
      btn.dataset.done = String(isDone);
      btn.setAttribute("aria-current", String(task.id === selectedTaskId));

      const top = document.createElement("span");
      top.className = "item-top";
      const code = document.createElement("span");
      code.className = "item-code";
      code.textContent = `${task.course} · ${task.minutes}m`;
      const badge = document.createElement("span");
      badge.className = "item-badge";
      badge.textContent = isDone ? "已完成" : st === "postponed" ? "顺延" : st === "skipped" ? "跳过" : task.kind;
      top.append(code, badge);

      const title = document.createElement("span");
      title.className = "item-title";
      title.textContent = task.topic;

      btn.append(top, title);
      if (isDone) {
        const stamp = document.createElement("span");
        stamp.className = "item-stamp";
        stamp.textContent = "COMPLETED";
        btn.append(stamp);
      }
      btn.addEventListener("click", () => {
        selectedTaskId = task.id;
        render();
      });
      listRoot.append(btn);
    }

    const activeTask = filtered.find((t) => t.id === selectedTaskId) || null;
    renderInspector(activeTask, mem, statuses);
  }

  groupBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGroup = btn.dataset.group;
      groupBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    });
  });

  window.SEMA.fetchWorkbenchData().then((wb) => {
    planData = wb?.plan || { days: {} };
    catalogGroups = wb?.catalogGroups || [];
    const dayKeys = Object.keys(planData.days || {}).sort();
    const todayISO = window.SEMA.getShanghaiDateISO();
    if (!activeDay || !Object.hasOwn(planData.days, activeDay)) {
      activeDay = Object.hasOwn(planData.days, todayISO) ? todayISO : (dayKeys.includes("2026-12-11") ? "2026-12-11" : dayKeys[0] || "");
    }
    dayPicker.replaceChildren();
    for (const d of dayKeys) {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = `${d}${d === todayISO ? " (今日)" : ""}`;
      opt.selected = d === activeDay;
      dayPicker.append(opt);
    }
    dayPicker.addEventListener("change", () => {
      activeDay = dayPicker.value;
      const u = new URL(location.href);
      u.searchParams.set("day", activeDay);
      history.replaceState(null, "", u.pathname + u.search);
      render();
    });
    render();
  });
})();
