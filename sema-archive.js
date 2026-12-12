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

  const courseSel = document.getElementById("archive-course");
  const typeSel = document.getElementById("archive-type");
  const queryInput = document.getElementById("archive-query");
  const listRoot = document.getElementById("archive-list");
  const countEl = document.getElementById("archive-count");

  let items = [];
  let selectedIdx = 0;

  function classifyType(entry) {
    const t = (entry.title + " " + entry.href).toLowerCase();
    if (t.includes("annotated") || t.includes("批注") || t.includes("resources")) return "source";
    if (t.includes("exam-sheets") || t.includes("速查") || t.endsWith(".pdf")) return "cheatsheet";
    if (t.includes("hw") || t.includes("作业") || t.includes("综合题") || t.includes("tutorial") || t.includes("practice") || t.includes("mock") || t.includes("short-answers")) return "homework";
    return "chapter";
  }

  // 把原目录中标为 local-only 的 L01_Annotated..L10_Annotated 映射为真实在线 6123 讲义与批注 PDF
  function resolve6123Annotated(title) {
    const m = title.match(/L(\d{2})_Annotated/i);
    if (!m) return null;
    const num = m[1];
    if (num === "03") {
      return {
        title: `第 03 讲 · 英文页边批注与 PDF 原件 (L03_Annotated)`,
        href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/%E7%AC%AC03%E8%AE%B2%E8%8B%B1%E6%96%87%E9%A1%B5%E8%BE%B9%E6%89%B9%E6%B3%A8.html",
        pdfHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/BME6123-L03-p01-41-annotated.pdf",
        meta: "已在线开放 · 含第 03 讲英文页边批注网页与 PDF",
      };
    }
    return {
      title: `第 ${Number(num)} 讲 · 在线精读与英文批注对照 (L${num}_Annotated)`,
      href: `BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/L${num}.html`,
      meta: `已映射到 BME6123 第 ${Number(num)} 讲在线精读页，可直接打开`,
    };
  }

  function parsePageRange(text) {
    const m = String(text).match(/p(\d+)[–\-](\d+)/i);
    if (!m) return null;
    return [Number(m[1]), Number(m[2])];
  }

  function buildArchiveEntries(catalogGroups) {
    const out = [];

    // BME6145 八章精讲 + p74 样页
    window.SEMA.BME6145_CHAPTERS.forEach((ch) => {
      out.push({
        course: "BME6145",
        type: "chapter",
        title: ch.title,
        href: ch.sampleHref || ch.href,
        chapterHref: ch.href,
        meta: `本届教材 ${ch.bookRange} · ${ch.slides.join(", ")}`,
        range: parsePageRange(ch.bookRange),
        status: "已公开 · 在线逐页精讲",
      });
    });

    out.push({
      course: "BME6145",
      type: "homework",
      title: "BME6145 · HW1 与 HW2 中英详解",
      href: "6145/HW1%E4%B8%8EHW2%E4%B8%AD%E8%8B%B1%E8%AF%A6%E8%A7%A3.html",
      meta: "含原始 PDF、神经网络/模糊逻辑/SA/GA/ABC 分步解",
      status: "已公开 · 原题解",
    });

    // 考前速查表（BME6111 & BME6101）
    [
      { course: "BME6111", lang: "en", label: "BME6111 英文考试版速查表 (A4 横向双面 PDF)" },
      { course: "BME6111", lang: "zh", label: "BME6111 中文理解版速查表 (A4 横向双面 PDF)" },
      { course: "BME6101", lang: "en", label: "BME6101 英文考试版速查表 (A4 横向双面 PDF)" },
      { course: "BME6101", lang: "zh", label: "BME6101 中文理解版速查表 (A4 横向双面 PDF)" },
    ].forEach((s) => {
      out.push({
        course: s.course,
        type: "cheatsheet",
        title: s.label,
        href: `exam-sheets/${s.course.toLowerCase()}.html?lang=${s.lang}`,
        meta: "同源 PDF 在线预览与直接下载",
        status: "已公开 · 速查表 PDF",
      });
    });

    // BME6123 专项复习与批注 PDF（全部在线打开）
    [
      {
        type: "homework",
        title: "BME6123 期末简答 10 题 · 中英对照",
        href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/short-answers.html",
        meta: "柔性电子高频简答题中英对照精解",
      },
      {
        type: "homework",
        title: "BME6123 模拟试题与标准答案 (mock-exam / answers)",
        href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/mock-exam.html",
        extraHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/mock-answers.html",
        extraLabel: "打开模拟卷答案",
        meta: "在线模拟闭卷与解析",
      },
      {
        type: "chapter",
        title: "BME6123 跨讲对照与教师讲评答案 (cross / teacher-review)",
        href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/cross.html",
        extraHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/teacher-review-answers.html",
        extraLabel: "教师讲评答案",
        meta: "十讲核心交叉概念与讲评",
      },
      {
        type: "cheatsheet",
        title: "BME6123 第 03 讲完整英文批注 PDF (p01–41)",
        href: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/BME6123-L03-p01-41-annotated.pdf",
        extraHref: "BME6123_%E5%9C%A8%E5%AE%B6%E9%80%90%E9%A1%B5%E7%B2%BE%E8%AF%BB/BME6123-L03-p25-41-annotated.pdf",
        extraLabel: "p25–41 批注 PDF",
        meta: "同源 PDF 在线阅读与下载",
      },
    ].forEach((b) => {
      out.push({
        course: "BME6123",
        type: b.type,
        title: b.title,
        href: b.href,
        extraHref: b.extraHref,
        extraLabel: b.extraLabel,
        meta: b.meta,
        status: "已公开 · 在线可打开",
      });
    });

    // BME5110 主入口
    out.push({
      course: "BME5110",
      type: "chapter",
      title: "BME5110 生物医学工程设计 · 期末复习",
      href: "BME5110_%E8%AF%BE%E4%BB%B6%E4%B8%8E%E7%BB%83%E4%B9%A0/5110%E6%9C%9F%E6%9C%AB%E5%A4%8D%E4%B9%A0.html",
      meta: "设计验证、确认与风险管理",
      status: "已公开 · 在线复习页",
    });

    // 从 study-workbench.html 合并真实 52 项索引（并将 6123 Annotated 映射为在线可读）
    for (const grp of catalogGroups || []) {
      for (const entry of grp.items) {
        if (entry.localOnly && grp.course === "BME6123") {
          const mapped = resolve6123Annotated(entry.title);
          if (mapped) {
            out.push({
              course: "BME6123",
              type: "source",
              title: mapped.title,
              href: mapped.href,
              extraHref: mapped.pdfHref,
              extraLabel: mapped.pdfHref ? "下载 L03 批注 PDF" : undefined,
              meta: mapped.meta,
              status: "已公开 · 在线可打开",
            });
            continue;
          }
        }
        out.push({
          course: grp.course,
          type: classifyType(entry),
          title: entry.title,
          href: entry.href,
          meta: grp.summary,
          status: "已公开 · 在线可打开",
        });
      }
    }

    return out;
  }

  function matchesQuery(item, q) {
    if (!q) return true;
    const hay = `${item.title} ${item.meta} ${item.course} ${item.href}`.toLowerCase();
    if (hay.includes(q)) return true;
    const pageMatch = q.match(/^p?(\d+)$/i);
    if (pageMatch && item.range) {
      const p = Number(pageMatch[1]);
      return p >= item.range[0] && p <= item.range[1];
    }
    return false;
  }

  const liveIframe = document.getElementById("archive-live-iframe");
  if (liveIframe) {
    liveIframe.addEventListener("load", () => {
      try {
        const doc = liveIframe.contentDocument;
        if (!doc || !doc.head) return;
        const st = doc.createElement("style");
        st.textContent =
          "#atlas-side-navigation,.atlas-drawer-trigger,.sema-mobile-nav,.atlas-stage-backdrop,.ink-pagebar,.chapter-back{display:none!important}" +
          "html,body,html body.atlas-course{padding:10px!important;max-width:100%!important;overflow-x:hidden!important}" +
          "html body.atlas-course>:is(header,article,section),html body.atlas-course details.revised-page>.textbook-spread{padding:12px!important;margin:8px 0!important}";
        doc.head.appendChild(st);
      } catch {}
    });
  }

  let lastPreviewHref = "";

  function renderPreview(item) {
    const badgeEl = document.getElementById("archive-stage-badge");
    const note = document.getElementById("archive-preview-note");
    const openDirect = document.getElementById("archive-stage-open");
    document.getElementById("stage-course-tag").textContent = `COURSE: ${item ? item.course : "—"}`;

    if (!item) {
      if (badgeEl) badgeEl.textContent = "NO MATCH";
      note.textContent = "请调整筛选条件或搜索关键词。";
      if (liveIframe) liveIframe.removeAttribute("src");
      if (openDirect) openDirect.hidden = true;
      lastPreviewHref = "";
      return;
    }

    if (badgeEl) badgeEl.textContent = `${item.course} // ${item.type.toUpperCase()}`;
    note.textContent = `${item.title} · ${item.meta}`;
    if (openDirect) {
      openDirect.hidden = false;
      openDirect.href = item.href;
    }
    if (liveIframe && item.href && lastPreviewHref !== item.href) {
      lastPreviewHref = item.href;
      liveIframe.src = item.href;
    }

    document.getElementById("arc-eyebrow").textContent = `${item.course} · ${item.status}`;
    document.getElementById("arc-title").textContent = item.title;
    document.getElementById("arc-specs").innerHTML = `
      <dt>所属科目</dt><dd>${item.course}</dd>
      <dt>状态</dt><dd>${item.status}</dd>
      <dt>索引说明</dt><dd>${item.meta}</dd>
      <dt>在线路径</dt><dd><code>${decodeURIComponent(item.href)}</code></dd>
    `;
    document.getElementById("arc-desc").textContent =
      "所有条目均由网站真实索引驱动，支持物理页码（如 p74）区间检索，全部课程均可直接在线阅读。";

    const actions = document.getElementById("arc-actions");
    actions.replaceChildren();
    if (item.href) {
      const open = document.createElement("a");
      open.className = "deck-btn deck-btn-primary";
      open.href = item.href;
      open.textContent = "在线打开资料 →";
      actions.append(open);
    }
    if (item.extraHref) {
      const extra = document.createElement("a");
      extra.className = "deck-btn";
      extra.href = item.extraHref;
      extra.textContent = item.extraLabel || "打开补充文件";
      actions.append(extra);
    }
    if (item.chapterHref && item.chapterHref !== item.href) {
      const chBtn = document.createElement("a");
      chBtn.className = "deck-btn";
      chBtn.href = item.chapterHref;
      chBtn.textContent = "打开整章页面";
      actions.append(chBtn);
    }
    if (item.course === "BME6145") {
      const mapBtn = document.createElement("a");
      mapBtn.className = "deck-btn";
      mapBtn.href = "map-6145.html";
      mapBtn.textContent = "在 6145 地图定位";
      actions.append(mapBtn);
    }
  }

  function render() {
    const course = courseSel.value;
    const type = typeSel.value;
    const q = queryInput.value.trim().toLowerCase();

    const filtered = items.filter((it) => {
      if (course && it.course !== course) return false;
      if (type && it.type !== type) return false;
      return matchesQuery(it, q);
    });

    if (selectedIdx >= filtered.length) selectedIdx = 0;
    countEl.textContent = `显示 ${filtered.length} / ${items.length} 项在线资料`;

    listRoot.replaceChildren();
    if (!filtered.length) {
      listRoot.innerHTML = `<p class="empty-state">没有匹配的资料条目。</p>`;
      renderPreview(null);
      return;
    }

    filtered.forEach((it, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "deck-item";
      btn.setAttribute("aria-current", String(idx === selectedIdx));
      btn.innerHTML = `
        <span class="item-top">
          <span class="item-code">${it.course}</span>
          <span class="item-badge">${it.type}</span>
        </span>
        <span class="item-title">${it.title}</span>
        <span class="item-sub">${it.meta}</span>
      `;
      btn.addEventListener("click", () => {
        selectedIdx = idx;
        render();
      });
      listRoot.append(btn);
    });

    renderPreview(filtered[selectedIdx]);
  }

  courseSel.addEventListener("change", () => { selectedIdx = 0; render(); });
  typeSel.addEventListener("change", () => { selectedIdx = 0; render(); });
  queryInput.addEventListener("input", () => { selectedIdx = 0; render(); });

  window.SEMA.fetchWorkbenchData().then((wb) => {
    items = buildArchiveEntries(wb?.catalogGroups || []);
    render();
  });
})();
