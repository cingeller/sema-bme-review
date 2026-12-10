/* SEMA: reuse original, already-published lesson pages without separate reading routes. */
(()=>{
"use strict";
const root=new URL("./逐句读原课/",location.href);
const homework=new URL("./HW1与HW2中英详解.html",location.href);
const sets=[
{id:"c1",book:[1,28],slides:[["LN01",1,63]],photos:[],hw:[]},
{id:"c2",book:[29,41],slides:[["LN02",1,53]],photos:[[243,261]],hw:["hw1q1"]},
{id:"c3",book:[42,51],slides:[["LN03",1,58]],photos:[[262,262]],hw:[]},
{id:"c4",book:[52,77],slides:[["LN04",1,50],["LN05",1,50]],photos:[[263,278]],hw:["hw1q2"]},
{id:"c5",book:[78,95],slides:[["LN06",1,65],["LN07",1,54]],photos:[[279,288],[332,337],[340,340]],hw:["hw1q3"]},
{id:"c6",book:[96,110],slides:[["LN08",1,58],["LN09",1,51]],photos:[[289,311]],hw:["hw2q1"]},
{id:"c7",book:[111,137],slides:[["LN10",1,73],["LN11",1,51]],photos:[[312,331],[338,338]],hw:["hw2q2"]},
{id:"c8",book:[138,148],slides:[["LN12",1,64],["LN12a",1,68]],photos:[[339,339],[341,341]],hw:[]}
];
const verified={
246:"前向传播答案：两个净输入1.0与1.1，tanh后0.7616与0.8005，输出0.7089，MSE约0.0847；本届教材p34–35、往届p25。",
247:"前向传播题干：W_hx、W_hh、b_h和初始h0；本届教材p34、往届p25。历史状态为零，本题与血压前向传播题并非相同数据。",
254:"反向传播题干，两个隐藏单元；本届p38–41、往届p26–28。",
255:"反传第2步：用两个隐藏单元的输出得到z_o=0.91132，tanh后约0.722。",
256:"MSE与输出误差δo；课件采用半平方误差的梯度约定，若按未除2的MSE严格求导会多因子2。",
257:"更新参数；以照片254的权重矩阵为准，照片的w12/w21下标存在不一致，按矩阵元素对应，不机械抄下标。",
260:"三输入、二隐藏、二输出的ReLU例题。原题矩阵算z1=0.60、z2=1.33，线性输出1.917、1.112；照片ReLU行的0.61/1.43与代入结果不一致。",
261:"隐藏层误差δ1约0.1187、δ2约0.1042；先使用旧权重反传，再统一更新。",
262:"CNN valid卷积与ReLU：3×3输入、2×2核，输出2×2；本届p42–44相关方法。",
271:"HR和SpO2隶属函数的分段式，LN05患者监测；对应模糊化，不是概率。",
281:"模拟退火课堂练习，f(x)=x²+25sin²x，T0=1000，α=0.9。",
299:"遗传算法医学图像配准：两幅4×4矩阵每项差10，RMSE=10。",
314:"ACO初始信息素：距离30/50/40m，对应1/30、1/50、1/40。",
324:"PSO：惯性、个体经验、群体经验三项更新速度，再更新位置。",
332:"模拟退火总流程与目标函数。",
333:"退火冷却率、混合降温与寻找最优解。",
334:"退火路径示意与冷却率复习。",
335:"最大化与最小化两种退火方向。",
336:"退火接受/拒绝路径局部图。",
337:"退火复习：终止条件及最大化/最小化。",
338:"ABC三类蜂、候选食物源与选择流程。",
339:"神经模糊推理：高斯隶属函数、规则激活、归一化及加权输出。",
340:"最大化与最小化退火复习。",
341:"AI诊断支持系统：CNN、模糊规则、GA与评价指标。"
};
const cache=new Map();
async function getDoc(url){const u=String(url);if(!cache.has(u))cache.set(u,fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>new DOMParser().parseFromString(t,"text/html")).catch(e=>{cache.delete(u);throw e}));return cache.get(u)}
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function inlined(original,url,uid){const n=original.cloneNode(true);n.querySelectorAll("script,nav,.sema-local-only,button,input,form,output").forEach(e=>e.remove());n.querySelectorAll("label").forEach(e=>{if(!e.querySelector("input")&&/我会了|记入错题/.test(e.textContent))e.remove()});const ids=new Map();[n,...n.querySelectorAll("[id]")].forEach(e=>{if(e.id){ids.set(e.id,uid+"-"+e.id);e.id=uid+"-"+e.id;}});n.querySelectorAll("[href],[src]").forEach(e=>{for(const attr of ["href","src"]){if(!e.hasAttribute(attr))continue;const v=e.getAttribute(attr);if(v.startsWith("#")&&ids.has(v.slice(1)))e.setAttribute(attr,"#"+ids.get(v.slice(1)));else if(v)e.setAttribute(attr,new URL(v,url).href);}});n.querySelectorAll("[aria-labelledby]").forEach(e=>e.setAttribute("aria-labelledby",e.getAttribute("aria-labelledby").split(/\s+/).map(i=>ids.get(i)||i).join(" ")));n.classList.add("sema-inline-source");return n}
function pagesPanel(title,url,lo,hi,uid){const d=node("details");d.className="sema-topic-source";d.append(node("summary",title+" · "+lo+"–"+hi+" 页"));const bar=node("div");bar.className="sema-pager";const prev=node("button","上一页"),next=node("button","下一页"),select=node("select");select.setAttribute("aria-label",title+" 页码");for(let i=lo;i<=hi;i++){let o=node("option","第 "+i+" 页");o.value=i;select.append(o)}bar.append(prev,select,next);const target=node("div");target.setAttribute("aria-live","polite");d.append(bar,target);let seq=0,loaded=false;
async function load(){const current=++seq,n=Number(select.value);prev.disabled=n<=lo;next.disabled=n>=hi;target.replaceChildren(node("p","读取本页…"));try{const doc=await getDoc(url),p=doc.getElementById("p"+n);if(!p)throw Error("未找到页码 "+n);if(seq!==current)return;target.replaceChildren(inlined(p,url,uid+"-"+n));loaded=true;}catch(e){if(seq!==current)return;target.replaceChildren(node("p","本页暂时无法读取。"),node("button","重试"));target.lastChild.onclick=load;}}
d.addEventListener("toggle",()=>{if(d.open&&!loaded)load()});select.onchange=load;prev.onclick=()=>{select.value=Number(select.value)-1;load()};next.onclick=()=>{select.value=Number(select.value)+1;load()};return d}
function hwPanel(ids,uid){const d=node("details");d.className="sema-topic-source";d.append(node("summary","对应作业原题与中英详解"));const target=node("div");d.append(target);let loaded=false;d.addEventListener("toggle",async()=>{if(!d.open||loaded)return;target.replaceChildren(node("p","读取作业…"));try{const doc=await getDoc(homework);const ns=ids.map(id=>{const n=doc.getElementById(id);if(!n)throw Error(id);return inlined(n,homework,uid+"-"+id)});target.replaceChildren(...ns);loaded=true}catch{target.replaceChildren(node("p","读取失败；关闭后重开重试。"))}});return d}
function mount(){const original=document.getElementById("sources");const map=new Map();original?.querySelectorAll("img[alt]").forEach(img=>{let m=img.alt.match(/课堂照片\s*(\d+)/);if(m)map.set(Number(m[1]),img)});
let count=0;for(const cfg of sets){const a=document.getElementById(cfg.id);if(!a)continue;const area=node("section");area.className="sema-topic-materials";area.append(node("h3","在本主题直接阅读资料"));area.append(node("p","先读上面的概念与算例，再展开下方对应原课、教材和作业。页码为 PDF 物理页；教材使用本届 V1.1。"));
area.append(pagesPanel("本届教材 · 原图及中英详解",new URL("book.html",root),...cfg.book,cfg.id+"-book"));
for(const [ln,lo,hi] of cfg.slides)area.append(pagesPanel(ln+" · 原课件与逐页详解",new URL(ln+".html",root),lo,hi,cfg.id+"-"+ln));
if(cfg.hw.length)area.append(hwPanel(cfg.hw,cfg.id));
const photos=Array.from(map).filter(([id])=>cfg.photos.some(([lo,hi])=>id>=lo&&id<=hi));if(photos.length){const d=node("details");d.className="sema-topic-source";d.append(node("summary","课堂照片 · "+photos.length+" 张"));const grid=node("div");grid.className="sema-photo-grid";photos.forEach(([id,img])=>{const f=node("figure"),a=node("a"),im=img.cloneNode();im.loading="lazy";a.href=im.src;a.append(im);f.append(a,node("figcaption","照片 "+id+" · "+(verified[id]||"按已有讲次分组；具体例题对应待核对。")));grid.append(f);count++});d.append(grid);area.append(d)}
a.append(area);
}
// Keep the original archive accessible without scattering the primary reading path.
for(const id of ["originals","sources"]){const a=document.getElementById(id);if(!a)continue;const d=node("details");d.className="sema-original-archive";d.append(node("summary",id==="originals"?"备用：原始整册索引":"备用：全课程资源档案"));while(a.firstChild)d.append(a.firstChild);a.append(d)}
document.documentElement.dataset.topicPhotoCount=String(count);
}
const style=node("style");style.textContent=".sema-topic-materials{border-top:2px solid #d7e5de;margin-top:2em;padding-top:1em}.sema-topic-source,.sema-original-archive{background:#f4f8f6;border:1px solid #cbdcd3;border-radius:8px;padding:12px;margin:10px 0}.sema-topic-source summary{font-weight:650;cursor:pointer}.sema-pager{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.sema-pager button,.sema-pager select{font:inherit;padding:5px 10px;color:inherit;background:white;border:1px solid #adc6b6;border-radius:5px}.sema-inline-source{padding:12px!important;margin:8px 0!important;max-width:none!important;overflow-wrap:anywhere}.sema-inline-source img{width:100%;height:auto}.sema-inline-source table{width:100%;table-layout:fixed;overflow-wrap:anywhere}.sema-inline-source .slide-answer-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.sema-photo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sema-photo-grid figure{margin:0}.sema-photo-grid img{width:100%;height:auto}.sema-photo-grid figcaption{font-size:.9em;text-align:left}@media(max-width:650px){.sema-inline-source .slide-answer-pair,.sema-photo-grid{grid-template-columns:1fr}}";document.head.append(style);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();