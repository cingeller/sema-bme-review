(() => {
  "use strict";
  if (!window.SEMA) return;

  const DRAFT_KEY = "sema.ui.recallDrafts.v1";
  const HISTORY_KEY = "sema.ui.recallHistory.v1";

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

  let drafts = loadJson(DRAFT_KEY, {});
  let history = loadJson(HISTORY_KEY, {});
  let allQuestions = [];
  let courseFilter = "";
  let activeIdx = 0;

  const courseSelect = document.getElementById("recall-course-filter");
  const progressTag = document.getElementById("recall-progress-tag");
  const pickerRow = document.getElementById("recall-picker-row");
  const sourceLine = document.getElementById("recall-source-line");
  const promptEl = document.getElementById("recall-question-prompt");
  const draftInput = document.getElementById("recall-draft-input");
  const maskNote = document.getElementById("recall-mask-note");
  const submitBtn = document.getElementById("recall-submit-btn");
  const resetBtn = document.getElementById("recall-reset-btn");
  const lockedState = document.getElementById("recall-locked-state");
  const revealedBox = document.getElementById("recall-revealed-box");
  const answerEl = document.getElementById("recall-answer-text");
  const tagGroup = document.getElementById("recall-tag-group");
  const recordStatus = document.getElementById("recall-record-status");
  const sourceLink = document.getElementById("recall-source-link");
  const sourceBtnText = document.getElementById("recall-source-btn-text");
  const nextBtn = document.getElementById("recall-next-btn");

  function visibleList() {
    return allQuestions.filter((q) => !courseFilter || q.course === courseFilter);
  }

  function render() {
    const list = visibleList();
    if (activeIdx >= list.length) activeIdx = 0;
    const answeredCount = list.filter((q) => Boolean(history[q.id])).length;
    if (progressTag) progressTag.textContent = `${answeredCount}/${list.length}`;

    pickerRow.replaceChildren();
    list.slice(0, 14).forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rail-tab";
      btn.setAttribute("aria-pressed", String(idx === activeIdx));
      btn.textContent = `${q.course.replace("BME", "")} #${idx + 1}`;
      btn.addEventListener("click", () => {
        activeIdx = idx;
        render();
      });
      pickerRow.append(btn);
    });

    const cur = list[activeIdx];
    if (!cur) {
      sourceLine.textContent = "该筛选条件下暂无闭卷自测题。";
      promptEl.textContent = "请切换右上科目筛选器查看其他科目的真实练习题。";
      lockedState.hidden = false;
      revealedBox.hidden = true;
      return;
    }

    sourceLine.innerHTML = `<span><strong>${cur.course}</strong> · ${cur.topic}</span><span class="dk-badge">来源日 ${cur.day.slice(5)}</span>`;
    promptEl.textContent = cur.prompt;
    draftInput.value = drafts[cur.id] || "";

    const rec = history[cur.id];
    if (rec && rec.submitted) {
      lockedState.hidden = true;
      revealedBox.hidden = false;
      answerEl.textContent = cur.answer;
      if (maskNote) maskNote.textContent = "本题已提交作答。可在右侧标记掌握情况或返回原章精读核对。";
      document.querySelectorAll("#recall-tag-group [data-err-tag]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.errTag === rec.tag));
      });
      if (recordStatus) {
        recordStatus.textContent = `已记录：${rec.tag || "待自评"}（${new Date(rec.ts).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}）`;
      }
      if (sourceLink && cur.url) {
        sourceLink.href = cur.url;
        if (sourceBtnText) sourceBtnText.textContent = `返回 ${cur.course} 对应章节 (${cur.topic.slice(0, 16)})`;
      }
    } else {
      lockedState.hidden = false;
      revealedBox.hidden = true;
      if (maskNote) maskNote.textContent = "答案区当前保持隐藏。填写或思考后点击下方「提交答案」核对参考要点。";
    }
  }

  if (draftInput) {
    draftInput.addEventListener("input", () => {
      const cur = visibleList()[activeIdx];
      if (!cur) return;
      drafts[cur.id] = draftInput.value;
      saveJson(DRAFT_KEY, drafts);
    });
  }

  if (submitBtn) {
    submitBtn.addEventListener("click", () => {
      const cur = visibleList()[activeIdx];
      if (!cur) return;
      drafts[cur.id] = draftInput.value;
      saveJson(DRAFT_KEY, drafts);
      const prev = history[cur.id] || {};
      history[cur.id] = {
        attemptId: prev.attemptId || `${cur.id}-att-1`,
        course: cur.course,
        topic: cur.topic,
        submitted: true,
        tag: prev.tag || "待自评",
        ts: Date.now(),
      };
      saveJson(HISTORY_KEY, history);
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      const cur = visibleList()[activeIdx];
      if (!cur) return;
      delete drafts[cur.id];
      delete history[cur.id];
      saveJson(DRAFT_KEY, drafts);
      saveJson(HISTORY_KEY, history);
      draftInput.value = "";
      render();
    });
  }

  if (tagGroup) {
    tagGroup.querySelectorAll("[data-err-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cur = visibleList()[activeIdx];
        if (!cur) return;
        const tag = btn.dataset.errTag;
        history[cur.id] = {
          ...(history[cur.id] || { attemptId: `${cur.id}-att-1`, course: cur.course, topic: cur.topic, submitted: true }),
          tag,
          ts: Date.now(),
        };
        saveJson(HISTORY_KEY, history);
        if (tag === "完全掌握") {
          window.SEMA.toggleTaskDone(cur.id, true);
        } else if (tag === "需二轮复测") {
          window.SEMA.setTaskStatus(cur.id, "postponed", "闭卷自测标为需复测");
        }
        render();
      });
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      const list = visibleList();
      if (!list.length) return;
      activeIdx = (activeIdx + 1) % list.length;
      render();
    });
  }

  if (courseSelect) {
    courseSelect.addEventListener("change", () => {
      courseFilter = courseSelect.value;
      activeIdx = 0;
      render();
    });
  }

  window.SEMA.fetchWorkbenchData().then((wb) => {
    const days = wb.plan?.days || {};
    const items = [];
    for (const [day, list] of Object.entries(days)) {
      for (const task of list) {
        if (task.prompt && task.answer) {
          items.push({
            id: task.id,
            course: task.course,
            day,
            topic: task.topic,
            prompt: task.prompt,
            answer: task.answer,
            url: task.url,
          });
        }
      }
    }
    allQuestions = items;
    render();
  });
})();
