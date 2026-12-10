/* SEMA: reuse original, already-published lesson pages without separate reading routes. */
(()=>{
"use strict";
const root=new URL("./逐句读原课/",location.href);
const homework=new URL("./HW1与HW2中英详解.html",location.href);
const cache=new Map();
async function getDoc(url){const u=String(url);if(!cache.has(u))cache.set(u,fetch(u,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>new DOMParser().parseFromString(t,"text/html")).catch(e=>{cache.delete(u);throw e}));return cache.get(u)}
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function inlined(original,url,uid){const n=original.cloneNode(true);n.querySelectorAll("script,nav,.sema-local-only,button,input,form,output").forEach(e=>e.remove());n.querySelectorAll("label").forEach(e=>{if(!e.querySelector("input")&&/我会了|记入错题/.test(e.textContent))e.remove()});const ids=new Map();[n,...n.querySelectorAll("[id]")].forEach(e=>{if(e.id){ids.set(e.id,uid+"-"+e.id);e.id=uid+"-"+e.id;}});n.querySelectorAll("[href],[src]").forEach(e=>{for(const attr of ["href","src"]){if(!e.hasAttribute(attr))continue;const v=e.getAttribute(attr);if(v.startsWith("#")&&ids.has(v.slice(1)))e.setAttribute(attr,"#"+ids.get(v.slice(1)));else if(v)e.setAttribute(attr,new URL(v,url).href);}});n.querySelectorAll("[aria-labelledby]").forEach(e=>e.setAttribute("aria-labelledby",e.getAttribute("aria-labelledby").split(/\s+/).map(i=>ids.get(i)||i).join(" ")));n.classList.add("sema-inline-source");return n}
function pagesPanel(title,url,lo,hi,uid){const d=node("details");d.className="sema-topic-source";d.append(node("summary",title+" · "+lo+"–"+hi+" 页"));const bar=node("div");bar.className="sema-pager";const prev=node("button","上一页"),next=node("button","下一页"),select=node("select");select.setAttribute("aria-label",title+" 页码");for(let i=lo;i<=hi;i++){let o=node("option","第 "+i+" 页");o.value=i;select.append(o)}bar.append(prev,select,next);const target=node("div");target.setAttribute("aria-live","polite");d.append(bar,target);let seq=0,loaded=false;
async function load(){const current=++seq,n=Number(select.value);prev.disabled=n<=lo;next.disabled=n>=hi;target.replaceChildren(node("p","读取本页…"));try{const doc=await getDoc(url),p=doc.getElementById("p"+n);if(!p)throw Error("未找到页码 "+n);if(seq!==current)return;const article=inlined(p,url,uid+"-"+n);target.replaceChildren(article);if(url.pathname.endsWith("/book.html"))window.SEMAReviewedContent.applyPage(article,n).catch(console.error);loaded=true;}catch(e){if(seq!==current)return;target.replaceChildren(node("p","本页暂时无法读取。"),node("button","重试"));target.lastChild.onclick=load;}}
d.addEventListener("toggle",()=>{if(d.open&&!loaded)load()});select.onchange=load;prev.onclick=()=>{select.value=Number(select.value)-1;load()};next.onclick=()=>{select.value=Number(select.value)+1;load()};return d}
function hwPanel(ids,uid){const d=node("details");d.className="sema-topic-source";d.append(node("summary","对应作业原题与中英详解"));const target=node("div");d.append(target);let loaded=false;d.addEventListener("toggle",async()=>{if(!d.open||loaded)return;target.replaceChildren(node("p","读取作业…"));try{const doc=await getDoc(homework);const ns=ids.map(id=>{const n=doc.getElementById(id);if(!n)throw Error(id);return inlined(n,homework,uid+"-"+id)});target.replaceChildren(...ns);loaded=true}catch{target.replaceChildren(node("p","读取失败；关闭后重开重试。"))}});return d}
function tutorialPanel(lessons){const d=node("details");d.className="sema-topic-source";const units=[...new Set(lessons.map(([title])=>title.match(/^Tutorial \d+/)?.[0]).filter(Boolean))];d.append(node("summary",`${units.join(" / ") || "Tutorial"} · 与本主题对应的编程实验及中英精讲`));if(units.length===1 && units[0]==="Tutorial 1")d.append(node("p","依据私有原课 Tutorial01-NeuralNetwork.pdf 物理页文字索引；未核对截图与Notebook源码。补充结构和参数计算明确标为示例，未声称实际运行结果。"));for(const [title,ref,en,zh] of lessons){const section=node("section");section.className="unit";section.append(node("h4",title),node("small","对应 "+ref+"；可在上方教材阅读器选择原页。"));const e=node("p",en);e.lang="en";section.append(e,node("p",zh));d.append(section)}return d}
function mount({sets,verified,tutorialLessons}){const original=document.getElementById("sources");const map=new Map();original?.querySelectorAll("img[alt]").forEach(img=>{let m=img.alt.match(/课堂照片\s*(\d+)/);if(m)map.set(Number(m[1]),img)});
let count=0;for(const cfg of sets){const a=document.getElementById(cfg.id);if(!a)continue;const area=node("section");area.className="sema-topic-materials";area.append(node("h3","在本主题直接阅读资料"));area.append(node("p","先读上面的概念与算例，再展开下方对应原课、教材和作业。页码为 PDF 物理页；教材使用本届 V1.1。"));
area.append(pagesPanel("本届教材 · 原图及中英详解",new URL("book.html",root),...cfg.book,cfg.id+"-book"));
for(const [ln,lo,hi] of cfg.slides)area.append(pagesPanel(ln+" · 原课件与逐页详解",new URL(ln+".html",root),lo,hi,cfg.id+"-"+ln));
if(cfg.hw.length)area.append(hwPanel(cfg.hw,cfg.id));
if(tutorialLessons[cfg.id])area.append(tutorialPanel(tutorialLessons[cfg.id]));
const photos=Array.from(map).filter(([id])=>cfg.photos.some(([lo,hi])=>id>=lo&&id<=hi));if(photos.length){const d=node("details");d.className="sema-topic-source";d.append(node("summary","课堂照片 · "+photos.length+" 张"));const grid=node("div");grid.className="sema-photo-grid";photos.forEach(([id,img])=>{const f=node("figure"),a=node("a"),im=img.cloneNode();im.loading="lazy";a.href=im.src;a.append(im);f.append(a,node("figcaption","照片 "+id+" · "+(verified[id]||"按已有讲次分组；具体例题对应待核对。")));grid.append(f);count++});d.append(grid);area.append(d)}
a.append(area);
}
// Keep the original archive accessible without scattering the primary reading path.
for(const id of ["originals","sources"]){const a=document.getElementById(id);if(!a)continue;const d=node("details");d.className="sema-original-archive";d.append(node("summary",id==="originals"?"备用：原始整册索引":"备用：全课程资源档案"));while(a.firstChild)d.append(a.firstChild);a.append(d)}
document.documentElement.dataset.topicPhotoCount=String(count);
}
const style=node("style");style.textContent=".sema-topic-materials{border-top:2px solid #d7e5de;margin-top:2em;padding-top:1em}.sema-topic-source,.sema-original-archive{background:#f4f8f6;border:1px solid #cbdcd3;border-radius:8px;padding:12px;margin:10px 0}.sema-topic-source summary{font-weight:650;cursor:pointer}.sema-pager{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.sema-pager button,.sema-pager select{font:inherit;padding:5px 10px;color:inherit;background:white;border:1px solid #adc6b6;border-radius:5px}.sema-inline-source{padding:12px!important;margin:8px 0!important;max-width:none!important;overflow-wrap:anywhere}.sema-inline-source img{width:100%;height:auto}.sema-inline-source table{width:100%;table-layout:fixed;overflow-wrap:anywhere}.sema-inline-source .slide-answer-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.sema-photo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sema-photo-grid figure{margin:0}.sema-photo-grid img{width:100%;height:auto}.sema-photo-grid figcaption{font-size:.9em;text-align:left}@media(max-width:650px){.sema-inline-source .slide-answer-pair,.sema-photo-grid{grid-template-columns:1fr}}";document.head.append(style);
async function start(){
try{
const data=await window.SEMAReviewedContent.load("topics");
mount(data);
}catch(error){
const warning=node("p","暂时无法加载最新主题资料。正文和课程资料链接仍可使用，刷新后可重试。");
warning.setAttribute("role","status");
document.querySelector("main")?.prepend(warning);
console.error("SEMA topic data:",error);
}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();