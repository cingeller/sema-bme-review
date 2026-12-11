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


  // Structured, text-only instructional visuals. No HTML from JSON is injected.
  function renderVisual(spec) {
    if (!spec || !["flow", "table", "curve"].includes(spec.type)) return null;
    const figure = document.createElement("figure");
    figure.className = "foundation-visual";
    figure.style.cssText = "margin:1em 0;padding:.75em;border:1px solid #d6e2e7;border-radius:8px;background:#f7fafc;color:#294653;overflow-x:auto";
    const heading = element("h4", spec.title);
    heading.style.cssText = "margin:.1em 0 .7em;color:#294653;font-size:1em";
    figure.append(heading);
    if (spec.type === "table") {
      const table = document.createElement("table");
      table.style.cssText = "border-collapse:collapse;width:100%;font-size:.88em;min-width:250px";
      const thead = document.createElement("thead");
      const head = document.createElement("tr");
      (spec.headers || []).forEach(value => {
        const th = element("th", value);
        th.scope = "col";
        th.style.cssText = "background:#dcecf1;border:1px solid #b9cdd3;padding:.45em;text-align:left";
        head.append(th);
      });
      thead.append(head); table.append(thead);
      const tbody = document.createElement("tbody");
      (spec.rows || []).forEach((row, i) => {
        const tr = document.createElement("tr");
        row.forEach(value => {
          const td = element("td", value);
          td.style.cssText = "border:1px solid #ccdce0;padding:.4em;background:" + (i % 2 ? "#edf5f5" : "#fff");
          tr.append(td);
        });
        tbody.append(tr);
      });
      table.append(tbody); figure.append(table);
    } else {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      const put = (tag, attrs, text) => {
        const node = document.createElementNS(ns, tag);
        Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
        if (text != null) node.textContent = text;
        svg.append(node);
        return node;
      };
      const txt = (x,y,value, color="#294653", anchor="start", size=12) =>
        put("text",{x,y,fill:color,"text-anchor":anchor,"font-size":size},value);
      const line = (x1,y1,x2,y2,color="#9db1ba",width=1) =>
        put("line",{x1,y1,x2,y2,stroke:color,"stroke-width":width});
      svg.setAttribute("role","img");
      svg.setAttribute("aria-label",spec.title);
      svg.style.cssText="display:block;width:100%;height:auto;min-width:290px;font-family:Arial,Microsoft YaHei,sans-serif";
      if (spec.type === "flow") {
        const items = spec.items || [];
        const height = Math.max(150,items.length*74+12);
        svg.setAttribute("viewBox","0 0 640 "+height);
        items.forEach((item,i) => {
          const y=8+i*74;
          put("rect",{x:105,y,width:430,height:53,rx:7,fill:i%2?"#dcefe5":"#e1edf7",stroke:"#9bb3bd"});
          const labels=String(item).split("|");
          labels.forEach((label,j)=>txt(320,y+27+(j-(labels.length-1)/2)*17+4,label,"#294653","middle",13));
          if(i<items.length-1) {
            line(320,y+53,320,y+70,"#147d69",2);
            put("path",{d:"M315 "+(y+65)+" L320 "+(y+70)+" L325 "+(y+65),stroke:"#147d69",fill:"none","stroke-width":2});
          }
        });
      } else {
        const series=(spec.series||[]).filter(s=>Array.isArray(s.points)&&s.points.length);
        const pts=series.flatMap(s=>s.points).filter(p=>p.length===2&&p.every(Number.isFinite));
        if (!pts.length) return null;
        const legendRows=Math.ceil(series.length/2);
        const top=18+legendRows*19, bottom=top+195, height=bottom+58;
        svg.setAttribute("viewBox","0 0 640 "+height);
        let xmin=Math.min(...pts.map(p=>p[0])),xmax=Math.max(...pts.map(p=>p[0]));
        let ymin=Math.min(...pts.map(p=>p[1])),ymax=Math.max(...pts.map(p=>p[1]));
        if(xmin===xmax){xmin-=1;xmax+=1;}
        if(ymin===ymax){ymin-=1;ymax+=1;}
        const ypad=(ymax-ymin)*.06; ymin-=ypad;ymax+=ypad;
        const X=x=>67+538*(x-xmin)/(xmax-xmin);
        const Y=y=>bottom-195*(y-ymin)/(ymax-ymin);
        const fmt=x=>Number(x.toPrecision(3)).toString();
        for(let i=0;i<=4;i++){
          const x=xmin+(xmax-xmin)*i/4,y=ymin+(ymax-ymin)*i/4;
          line(X(x),top,X(x),bottom,"#dce7e9");
          line(67,Y(y),605,Y(y),"#dce7e9");
          txt(X(x),bottom+17,fmt(x),"#526972","middle",10);
          txt(59,Y(y)+3,fmt(y),"#526972","end",10);
        }
        line(67,top,67,bottom,"#718992",1.5);line(67,bottom,605,bottom,"#718992",1.5);
        txt(605,bottom+38,spec.xLabel||"x","#294653","end",12);
        const yl=txt(14,(top+bottom)/2,spec.yLabel||"y","#294653","middle",12);
        yl.setAttribute("transform","rotate(-90 14 "+((top+bottom)/2)+")");
        const colors=["#246ea3","#147d69","#c87821","#b65353","#7556a1","#64748b"];
        series.forEach((ser,i)=>{
          const color=colors[i%colors.length],lx=75+(i%2)*280,ly=15+Math.floor(i/2)*19;
          line(lx,ly-3,lx+18,ly-3,color,3);txt(lx+24,ly,ser.name,color,"start",11);
          const valid=ser.points.filter(p=>p.length===2&&p.every(Number.isFinite));
          if(ser.mode==="points") valid.forEach(([x,y])=>put("circle",{cx:X(x),cy:Y(y),r:4.5,fill:color,stroke:"#fff","stroke-width":.7}));
          else put("polyline",{points:valid.map(([x,y])=>X(x).toFixed(2)+","+Y(y).toFixed(2)).join(" "),fill:"none",stroke:color,"stroke-width":2.3});
        });
      }
      figure.append(svg);
    }
    const caption=element("figcaption",String(spec.caption||"")+"（补充教学图，非原课件图。）","zh-CN");
    caption.style.cssText="font-size:.84em;margin-top:.5em;line-height:1.5;color:#435951";
    figure.append(caption);
    return figure;
  }
  function appendVisual(section, record) {
    const visual = renderVisual(record.foundationVisual);
    if (visual) section.append(visual);
  }

  async function applyPage(article, page) {
    const { pages } = await load("textbook-current");
    const record = pages["BME6145.book.current.p" + String(page).padStart(3, "0")];
    if (!record || record.page !== page) return;
    if (record.section) {
      const legacy = article.querySelector("section[data-review]");
      const section = renderSection(record.section);
      section.querySelector("p[lang='en']")?.setAttribute("style","white-space:pre-wrap");
      const chinese = section.querySelectorAll("p")[1];
      if (chinese) chinese.style.whiteSpace = "pre-wrap";
      appendVisual(section, record);
      if (legacy) legacy.replaceWith(section);
      else {
        const image = article.querySelector("img");
        if (!image) return;
        (image.closest("a") ?? image).after(section);
      }
      article.dataset.reviewedSource = "v1";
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
    const note = element("p", record.note, "zh-CN");
    note.style.whiteSpace = "pre-wrap";
    section.append(element("h3", "理解、计算与考试注意"), note);
    appendVisual(section, record);
    if (existing) existing.replaceWith(section);
    else {
      const image = article.querySelector("img");
      const target = article.querySelector(".textbook-explanation");
      if (target) target.append(section);
      else (image.closest("a") ?? image).after(section);
    }
    article.dataset.reviewedSource = "v1";
  }

  window.SEMAReviewedContent = { load, applyPage };
  // Both the full textbook and the chapter pages are primary reading routes.
  const pages = document.querySelectorAll('article.jump[id^="p"], details.revised-page[id^="new-p"]');
  if (pages.length) {
    Promise.all(Array.from(pages, (article) => {
      const match = article.id.match(/^(?:new-)?p(\d+)$/);
      return match ? applyPage(article, Number(match[1])) : Promise.resolve();
    })).catch((error) => console.error("SEMA textbook data:", error));
  }
})();
