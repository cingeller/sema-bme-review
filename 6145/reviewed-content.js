(() => {
  "use strict";
  const base = new URL("../content/v1/BME6145/", document.currentScript.src);
  const pending = new Map();

  function load(name) {
    if (!pending.has(name)) {
      pending.set(name, fetch(new URL(name + ".json", base), { cache: "no-cache" })
        .then((response) => {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then((data) => {
          if (data.schemaVersion !== 1 || data.course !== "BME6145") {
            throw new Error("Unsupported reviewed content");
          }
          return data;
        })
        .catch((error) => {
          pending.delete(name);
          throw error;
        }));
    }
    return pending.get(name);
  }

  function element(tag, text, lang) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (lang) el.lang = lang;
    return el;
  }

  function renderSection(record) {
    const section = document.createElement("section");
    section.dataset.review = record.revision;
    const english = element("p", "", "en");
    const chinese = document.createElement("p");
    const source = document.createElement("p");
    english.append(element("strong", record.englishLabel), record.english);
    chinese.append(element("strong", record.chineseLabel), record.chinese);
    source.append(element("small", record.source));
    section.append(element("h3", record.heading), english, chinese, source);
    return section;
  }

  async function applyPage(article, page) {
    const { pages } = await load("textbook-current");
    const record = pages["BME6145.book.current.p" + String(page).padStart(3, "0")];
    if (!record || record.page !== page) return;
    if (record.section) {
      const legacy = article.querySelector("section[data-review]");
      if (legacy) {
        legacy.replaceWith(renderSection(record.section));
        article.dataset.reviewedSource = "v1";
      }
      return;
    }
    const existing = article.querySelector(".reviewed-textbook");
    if (!existing && !article.querySelector("img")) return;
    const section = document.createElement("section");
    section.className = "reviewed-textbook";
    section.setAttribute("aria-label", "本届教材双语精讲");
    section.append(element("h3", "本届教材逐段双语精讲"));
    const previousPairs = existing?.querySelectorAll(".line[id]") ?? [];
    record.pairs.forEach(([en, zh], index) => {
      const pair = document.createElement("div");
      pair.className = "line";
      pair.id = previousPairs[index]?.id ?? article.id + "-pair" + (index + 1);
      const english = element("p", en, "en");
      english.className = "english";
      pair.append(english, element("p", zh, "zh-CN"));
      section.append(pair);
    });
    section.append(element("h3", "理解、计算与考试注意"), element("p", record.note, "zh-CN"));
    if (existing) existing.replaceWith(section);
    else {
      const image = article.querySelector("img");
      (image.closest("a") ?? image).after(section);
    }
    article.dataset.reviewedSource = "v1";
  }

  window.SEMAReviewedContent = { load, applyPage };
  const pages = document.querySelectorAll('article.jump[id^="p"]');
  if (pages.length) {
    Promise.all(Array.from(pages, (article) => applyPage(article, Number(article.id.slice(1)))))
      .catch((error) => console.error("SEMA textbook data:", error));
  }
})();
