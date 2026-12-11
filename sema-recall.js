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
  let isFlipped = false;

  const courseSelect = document.getElementById("recall-course-filter");
  const progressTag = document.getElementById("recall-progress-tag");
  const pickerRow = document.getElementById("recall-picker-row");
  const cardStage = document.getElementById("recall-card-stage");
  const faceFront = document.getElementById("recall-face-front");
  const faceBack = document.getElementById("recall-face-back");
  const frontBadge = document.getElementById("recall-front-badge");
  const toBackBtn = document.getElementById("recall-to-back-btn");
  const toFrontBtn = document.getElementById("recall-to-front-btn");
  const flipFrontFootBtn = document.getElementById("recall-flip-front-foot-btn");
  const draftPreview = document.getElementById("recall-draft-preview");
  const sourceLine = document.getElementById("recall-source-line");
  const promptEl = document.getElementById("recall-question-prompt");
  const draftInput = document.getElementById("recall-draft-input");
  const maskNote = document.getElementById("recall-mask-note");
  const submitBtn = document.getElementById("recall-submit-btn");
  const resetBtn = document.getElementById("recall-reset-btn");
  const answerEl = document.getElementById("recall-answer-text");
  const tagGroup = document.getElementById("recall-tag-group");
  const recordStatus = document.getElementById("recall-record-status");
  const sourceLink = document.getElementById("recall-source-link");
  const sourceBtnText = document.getElementById("recall-source-btn-text");
  const nextBtn = document.getElementById("recall-next-btn");

  function syncFlipState(flipped) {
    isFlipped = Boolean(flipped);
    if (cardStage) cardStage.classList.toggle("is-flipped", isFlipped);
    if (faceFront) {
      faceFront.setAttribute("aria-hidden", String(isFlipped));
      if (isFlipped) faceFront.setAttribute("inert", "");
      else faceFront.removeAttribute("inert");
    }
    if (faceBack) {
      faceBack.setAttribute("aria-hidden", String(!isFlipped));
      if (!isFlipped) faceBack.setAttribute("inert", "");
      else faceBack.removeAttribute("inert");
    }
  }

  function visibleList() {
    return allQuestions.filter((q) => !courseFilter || q.course === courseFilter);
  }

  function render() {
    const list = visibleList();
    if (activeIdx >= list.length) activeIdx = 0;
    const answeredCount = list.filter((q) => Boolean(history[q.id])).length;
    if (progressTag) progressTag.textContent = `${answeredCount}/${list.length}`;

    pickerRow.replaceChildren();
    list.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recall-deck-btn";
      const rec = history[q.id];
      const submitted = Boolean(rec && rec.submitted);
      btn.dataset.submitted = submitted ? "true" : "false";
      btn.setAttribute("aria-pressed", String(idx === activeIdx));
      btn.innerHTML =
        `<span class="recall-deck-code">${q.course.replace("BME", "")} #${String(idx + 1).padStart(2, "0")}</span>` +
        `<span class="recall-deck-topic">${q.topic}</span>` +
        `<span class="recall-deck-state">${submitted ? (rec.tag || "已核对") : "待作答"}</span>`;
      btn.addEventListener("click", () => {
        activeIdx = idx;
        syncFlipState(false);
        render();
      });
      pickerRow.append(btn);
    });

    const cur = list[activeIdx];
    if (!cur) {
      if (frontBadge) frontBadge.textContent = "CARD #00";
      if (toBackBtn) toBackBtn.hidden = true;
      sourceLine.textContent = "该筛选条件下暂无闭卷自测题。";
      promptEl.textContent = "请切换右上科目筛选器查看其他科目的真实练习题。";
      syncFlipState(false);
      return;
    }

    if (frontBadge) frontBadge.textContent = `CARD #${String(activeIdx + 1).padStart(2, "0")}`;
    sourceLine.innerHTML = `<span><strong>${cur.course}</strong> · ${cur.topic}</span><span class="dk-badge">来源日 ${cur.day.slice(5)}</span>`;
    promptEl.textContent = cur.prompt;
    const draftVal = drafts[cur.id] || "";
    draftInput.value = draftVal;

    const rec = history[cur.id];
    const isSubmitted = Boolean(rec && rec.submitted);
    if (toBackBtn) toBackBtn.hidden = !isSubmitted;

    if (isSubmitted) {
      answerEl.textContent = cur.answer;
      if (draftPreview) {
        draftPreview.textContent = draftVal.trim() ? draftVal.trim() : "（本次未填写文字草稿，直接心算核对）";
      }
      if (maskNote) maskNote.textContent = "本题已作答，可点击右上「查看背面答案卡 ↻」或「提交并翻转答案卡」翻看背面解析。";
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
      syncFlipState(false);
      if (maskNote) maskNote.textContent = "答案隐藏在卡片背面。思考或填写后点击「提交并翻转答案卡 ↻」揭晓核对。";
    }
  }

  if (toBackBtn) {
    toBackBtn.addEventListener("click", () => {
      syncFlipState(true);
    });
  }
  const backToFront = () => {
    syncFlipState(false);
  };
  if (toFrontBtn) toFrontBtn.addEventListener("click", backToFront);
  if (flipFrontFootBtn) flipFrontFootBtn.addEventListener("click", backToFront);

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
      syncFlipState(true);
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
      syncFlipState(false);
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
      syncFlipState(false);
      render();
    });
  }

  if (courseSelect) {
    courseSelect.addEventListener("change", () => {
      courseFilter = courseSelect.value;
      activeIdx = 0;
      syncFlipState(false);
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
