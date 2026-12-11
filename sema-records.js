(() => {
  "use strict";
  if (!window.SEMA) return;

  const RECALL_HISTORY_KEY = "sema.ui.recallHistory.v1";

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

  const courseSelect = document.getElementById("rec-course-filter");
  const covSummaryEl = document.getElementById("rec-coverage-summary");
  const courseBarsEl = document.getElementById("rec-course-bars");
  const recSummaryEl = document.getElementById("rec-recall-summary");
  const retestListEl = document.getElementById("rec-retest-list");
  const logListEl = document.getElementById("rec-log-list");
  const exportBtn = document.getElementById("rec-export-btn");

  let wbData = { plan: { days: {} } };

  function render() {
    const filter = courseSelect ? courseSelect.value : "";
    const mem = window.SEMA.getStudyMemory();
    const statuses = window.SEMA.getTaskStatuses();
    const recallHist = loadJson(RECALL_HISTORY_KEY, {});
    const rawTasks = Object.entries(wbData.plan?.days || {}).flatMap(([day, list]) =>
      list.map((t) => ({ ...t, day }))
    );

    const scoped = rawTasks.filter((t) => !filter || t.course === filter);
    const doneList = scoped.filter((t) => Boolean(mem.done[t.id]));
    const totalCount = scoped.length;
    const doneMin = doneList.reduce((acc, t) => acc + (t.minutes || 0), 0);
    const totalMin = scoped.reduce((acc, t) => acc + (t.minutes || 0), 0);
    const pctText = totalCount ? `${Math.round((doneList.length / totalCount) * 100)}%` : "未知";

    covSummaryEl.innerHTML = `
      <dt>已读完成项 (分子)</dt><dd>${doneList.length}</dd>
      <dt>已发布有效项 (分母)</dt><dd>${totalCount || "未知"}</dd>
      <dt>覆盖率</dt><dd><strong>${pctText}</strong>（${doneMin} / ${totalMin} 分钟）</dd>
    `;

    courseBarsEl.replaceChildren();
    window.SEMA.COURSES.forEach((c) => {
      if (filter && c.code !== filter) return;
      const list = rawTasks.filter((t) => t.course === c.code);
      const done = list.filter((t) => mem.done[t.id]).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : null;
      const li = document.createElement("li");
      li.className = "dk-row-item";
      li.style.flexDirection = "column";
      li.style.alignItems = "stretch";
      li.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${c.code} · ${c.name}</strong>
          <span class="dk-badge${done === list.length && list.length ? " is-blue" : ""}">${list.length ? `${done}/${list.length} (${pct}%)` : "未知"}</span>
        </div>
        <div style="height:6px;background:#E2E8F0;overflow:hidden;margin-top:0.25rem;">
          <span style="display:block;height:100%;width:${pct ?? 0}%;background:var(--dk-cobalt);"></span>
        </div>
      `;
      courseBarsEl.append(li);
    });

    const attempts = Object.entries(recallHist)
      .map(([id, r]) => ({ id, ...r }))
      .filter((r) => !filter || r.course === filter);
    const mastered = attempts.filter((r) => r.tag === "完全掌握").length;
    const dueRetest = attempts.filter((r) => r.tag && r.tag !== "完全掌握");
    const postponed = scoped.filter((t) => statuses[t.id]?.state === "postponed");

    recSummaryEl.innerHTML = `
      <dt>已交闭卷题数</dt><dd>${attempts.length}</dd>
      <dt>自评完全掌握</dt><dd>${attempts.length ? `${mastered}/${attempts.length}` : "未知（尚无自测作答）"}</dd>
      <dt>待二轮复测 / 顺延</dt><dd>${dueRetest.length} 题 · ${postponed.length} 项顺延</dd>
    `;

    retestListEl.replaceChildren();
    if (!dueRetest.length && !postponed.length) {
      const empty = document.createElement("li");
      empty.className = "dk-row-item";
      empty.textContent = "暂无待复测错题或顺延任务。可在 RECALL 提交闭卷作答后标定错因。";
      retestListEl.append(empty);
    } else {
      dueRetest.forEach((r) => {
        const li = document.createElement("li");
        li.className = "dk-row-item";
        li.innerHTML = `<span><strong>${r.course}</strong> · ${r.topic}</span><span class="dk-badge is-gold">${r.tag}</span>`;
        retestListEl.append(li);
      });
      postponed.forEach((t) => {
        const li = document.createElement("li");
        li.className = "dk-row-item";
        li.innerHTML = `<span><strong>${t.course}</strong> · ${t.topic}</span><span class="dk-badge">顺延</span>`;
        retestListEl.append(li);
      });
    }

    logListEl.replaceChildren();
    const events = [];
    attempts.forEach((r) => {
      events.push({ ts: r.ts || 0, title: `自测 · ${r.course} ${r.topic}`, badge: r.tag || "已提交" });
    });
    Object.entries(statuses).forEach(([id, st]) => {
      const t = rawTasks.find((x) => x.id === id);
      if (filter && t?.course !== filter) return;
      events.push({ ts: st.ts || 0, title: `${t ? `${t.course} ${t.topic}` : id}`, badge: st.note || st.state });
    });
    events.sort((a, b) => b.ts - a.ts);

    if (mem.memo) {
      const memoLi = document.createElement("li");
      memoLi.className = "dk-row-item";
      memoLi.style.flexDirection = "column";
      memoLi.style.alignItems = "flex-start";
      memoLi.innerHTML = `<span class="dk-badge is-blue">学习总结记录</span><span style="margin-top:0.25rem;">${mem.memo}</span>`;
      logListEl.append(memoLi);
    }
    if (!events.length) {
      const li = document.createElement("li");
      li.className = "dk-row-item";
      li.textContent = "尚无动作变更日志。在 TODAY / PLAN / RECALL 操作后自动记入。";
      logListEl.append(li);
    } else {
      events.slice(0, 20).forEach((ev) => {
        const li = document.createElement("li");
        li.className = "dk-row-item";
        const tStr = ev.ts ? new Date(ev.ts).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "—";
        li.innerHTML = `<span><strong>${ev.title}</strong><br><small style="color:var(--dk-muted);">${tStr}</small></span><span class="dk-badge">${ev.badge}</span>`;
        logListEl.append(li);
      });
    }
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        studyMemory: window.SEMA.getStudyMemory(),
        taskStatuses: window.SEMA.getTaskStatuses(),
        recallHistory: loadJson(RECALL_HISTORY_KEY, {}),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sema-records-${window.SEMA.getShanghaiDateISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  if (courseSelect) courseSelect.addEventListener("change", render);

  window.SEMA.fetchWorkbenchData().then((wb) => {
    wbData = wb || { plan: { days: {} } };
    render();
  });
})();
