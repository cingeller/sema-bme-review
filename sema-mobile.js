(() => {
  for (const table of document.querySelectorAll('table')) {
    if (table.closest('.scroll, .sema-wide-table')) continue;
    const frame = document.createElement('div');
    frame.className = 'sema-wide-table';
    frame.tabIndex = 0;
    frame.setAttribute('role','region');
    frame.setAttribute('aria-label','表格，宽表可左右滑动');
    table.before(frame);
    frame.append(table);
  }
  if (!('HTMLDialogElement' in window)) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'sema-image-dialog';
  dialog.setAttribute('aria-label','课件图预览');
  dialog.innerHTML = '<div class="sema-image-bar"><button type="button" class="sema-image-size">放大</button><button type="button" class="sema-image-close">关闭图片</button></div><div class="sema-image-viewport"><img alt=""></div>';
  document.body.append(dialog);
  const viewport=dialog.querySelector('.sema-image-viewport');
  const picture=viewport.querySelector('img');
  const size=dialog.querySelector('.sema-image-size');
  let previous=null;
  const open=(img) => {
    previous=img;
    picture.src=img.currentSrc || img.src;
    picture.alt=img.alt;
    viewport.dataset.zoom='false';
    size.textContent='放大';
    viewport.scrollTop=0; viewport.scrollLeft=0;
    dialog.showModal();
    dialog.querySelector('.sema-image-close').focus();
  };
  size.addEventListener('click',() => {
    const zoom=viewport.dataset.zoom!=='true';
    viewport.dataset.zoom=String(zoom);
    size.textContent=zoom?'适应屏幕':'放大';
  });
  dialog.querySelector('.sema-image-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',e => { if(e.target===dialog) dialog.close(); });
  dialog.addEventListener('close',() => { picture.removeAttribute('src'); if(previous)previous.focus(); });
  for (const img of document.querySelectorAll('img:not(.sema-image-viewport img)')) {
    if(img.closest('a,button') || img.getAttribute('width')==='1') continue;
    img.classList.add('sema-image-trigger');
    img.tabIndex=0;
    img.setAttribute('role','button');
    img.setAttribute('aria-label',`放大图片 ${img.alt || ''}`.trim());
    img.addEventListener('click',() => open(img));
    img.addEventListener('keydown',e => { if(['Enter',' '].includes(e.key)) { e.preventDefault(); open(img); } });
  }
})();

(() => {
  const script=document.currentScript;
  if(!script||!document.querySelector('article,figure,img,main'))return;
  const pen=document.createElement('script');
  pen.src=new URL('sema-ink.js',script.src);
  document.head.append(pen);
})();


/* Source-linked practice panels for the three active lecture series. No changes to BME6123. */
(() => {
  const path=decodeURIComponent(location.pathname);
  const lesson=path.match(/\/5110逐页\/L(\d\d)\.html$/);
  const instrument=/\/BME6111_桌面离线学习\/N\d\d\.html$/.test(path);
  const manufacturing=/\/BME6101_桌面离线学习\/L\d\d(?:I|II|III|IV)?\.html$/.test(path);
  if(!lesson&&!instrument&&!manufacturing)return;
  const cache=new Map();
  const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
  const doc=async url=>{if(!cache.has(url))cache.set(url,fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(s=>new DOMParser().parseFromString(s,"text/html")).catch(e=>{cache.delete(url);throw e}));return cache.get(url)};
  let seq=0;
  function panel(title,refs){const d=el("details");d.className="sema-related-practice";d.append(el("summary",title));const area=el("div");d.append(area);let loaded=false;d.addEventListener("toggle",async()=>{if(!d.open||loaded)return;area.replaceChildren(el("p","读取对应题目…"));const nodes=[];let missed=false;
  for(const ref of refs){const u=new URL(ref,location.href),id=decodeURIComponent(u.hash.slice(1));u.hash="";try{const source=(await doc(u.href)).getElementById(id);if(!source)throw Error("missing anchor");const n=source.cloneNode(true);const prefix="related-"+(++seq)+"-";[n,...n.querySelectorAll("[id]")].forEach(x=>{if(x.id)x.id=prefix+x.id});n.querySelectorAll("script,form,input,button,output,nav").forEach(x=>x.remove());n.querySelectorAll("[src],[href]").forEach(x=>{for(const a of ["src","href"])if(x.hasAttribute(a)){try{x.setAttribute(a,new URL(x.getAttribute(a),u.href).href)}catch{}}});if(n.tagName==="DETAILS")n.open=true;nodes.push(n)}catch{missed=true;const a=el("a","读取失败 · 打开原对应题");a.href=ref;nodes.push(a)}}
  area.replaceChildren(...nodes);loaded=!missed;});return d}
  const style=el("style");style.textContent=".sema-related-practice{margin:1rem 0;padding:12px;border:1px solid #b8cec6;border-radius:9px;background:#eff7f3}.sema-related-practice summary{cursor:pointer;font-weight:700;color:#245b50}.sema-related-practice img{max-width:100%;height:auto}.sema-related-practice article,.sema-related-practice section{padding:12px;margin:10px 0;border:1px solid #d6e3dc;background:#fff;border-radius:7px;overflow-wrap:anywhere}.sema-related-practice table{max-width:100%}";document.head.append(style);
  if(lesson){
    const map={
      "01":{r:[1,2,3,4,5,6],s:[9,10,11]},
      "02":{r:[7,8,9,10,11,12,13,14,15,17],a:[1],s:[1,2,3,4]},
      "03":{r:[18,19,20,21,22],s:[5,6]},
      "04":{r:[24,25,26,27,28,29,30,31],s:[7,8,24]},
      "05":{s:[28]},
      "07":{s:[25,26]},
      "08":{a:[2,3,4,5,6,15,17,18,19,20],s:[15,16,19,21]},
      "09":{a:[7,8,9,10,11,14,16],s:[13,14,20]},
      "10":{a:[12,13,21,22,23,24],s:[17,18,22]},
      "11":{r:[16,23,32],a:[25],s:[11,12,27]}
    };
    const cfg=map[lesson[1]];const first=document.getElementById("p1");
    if(cfg&&first){const box=el("section");box.className="sema-lecture-practice";box.append(el("h2","本讲对应练习与考试答案"));if(cfg.r)box.append(panel("老师复习题 · "+cfg.r.length+" 题",cfg.r.map(n=>"../5110期末复习.html#r"+n)));if(cfg.a)box.append(panel("对应作业 · "+cfg.a.length+" 题",cfg.a.map(n=>"../5110最新作业逐题讲解.html#q"+n)));if(cfg.s)box.append(panel("中英简答 · "+cfg.s.length+" 题",cfg.s.map(n=>"../5110必背简答题.html#q"+n)));first.before(box)}
  }else{
    // Preserve the existing explicit source-to-exercise anchors. Do not guess new mappings.
    for(const a of document.querySelectorAll('article[id^="p"],section[id^="lesson-"],section[id^="u"],div.unit-guide[id]')){
      const refs=[...new Set([...a.querySelectorAll("a[href]")].map(x=>x.getAttribute("href")).filter(h=>{try{const u=decodeURIComponent(h);return instrument?/Tutorial与课件综合题\.html#t\d/.test(u):/作业123与老师补充资料\.html#c\d/.test(u)}catch{return false}}))];
      if(refs.length)a.append(panel("本页对应原题与详解（直接展开）",refs));
    }
  }
})();
