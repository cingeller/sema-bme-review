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
const tutorialLessons={"c2":[["Tutorial 1 p2–6 · 环境与运行","教材 p29–41","Colab is a hosted notebook environment. A GPU accelerates tensor operations but does not change the mathematical training objective.","在Colab上传Tutorial1_NeuralNetwork.ipynb，选择GPU运行环境。PyTorch中用torch.cuda.is_available()检查GPU，再将模型和每批输入、标签移至同一device。GPU不可用时CPU仍可训练；GPU不是算法本身的必要条件。原PPT截图及Notebook代码未逐行核对。"],["Tutorial 1 p7–9 · Fashion-MNIST","教材 p29–30","Fashion-MNIST contains 60,000 training images and 10,000 test images in ten classes.","每张标准Fashion-MNIST图像为28×28单通道灰度图，MLP可展平为784维向量，CNN保留1×28×28空间结构。标签是0–9的类别索引，不是像素值。训练集用于更新参数；从训练数据划分验证集用于选模型；测试集留给最终评估。若Notebook实际划分方式不同，应以原代码为准。"],["Tutorial 1 p10–14、18–19 · MLP","教材 p29–34","An MLP applies affine transformations and nonlinear activations. A ten-class classifier returns ten logits per image.","输入层只传递特征；隐藏层计算h=ReLU(Wx+b)；输出层得到10个logit。以784→64→10为补充例（不是原Notebook的已核实结构）：第一层参数784×64+64=50,240；第二层64×10+10=650；总参数50,890。Batch输入形状[B,1,28,28]展平后[B,784]，输出[B,10]。LTU是线性阈值单元，现代MLP通常采用可训练的连续或分段可微激活，而不是硬阈值。"],["Tutorial 1 p15–19 · 训练与评估","教材 p31–41","For each mini-batch, compute logits and loss, clear previous gradients, backpropagate, and update parameters. Use evaluation mode and disable gradients for validation.","训练步骤：model.train()→optimizer.zero_grad()→logits=model(x)→loss=criterion(logits,y)→loss.backward()→optimizer.step()。CrossEntropyLoss接收原始logits与整数类别标签，内部进行log-softmax和负对数似然计算，不应额外先做Softmax。单样本损失L=−ln p_true。教材激活函数和反向传播正是这一过程的数学基础。Adam按梯度的一阶、二阶矩估计自适应更新，Tutorial基线lr=0.001，训练10 epochs。Epoch指完整遍历训练集一遍，batch指一次参数更新所用的一批样本。验证时model.eval()令Dropout停止随机屏蔽，BatchNorm使用运行统计；torch.no_grad()关闭梯度记录。按样本数汇总损失与正确预测数，accuracy=correct/N。"],["Tutorial 1 p20–22 · 神经元数量实验","教材 p29–41","Increasing hidden width increases model capacity and parameter count; validation performance must be measured rather than assumed.","原任务修改neurons_to_try，例如[16,64,256,512]。若仅一层隐藏层H，参数数目=(784+1)H+(H+1)×10=795H+10。四组分别为12,730、50,890、203,530、407,050。宽度过小可能欠拟合；过大可能提高训练准确率但产生过拟合，也增加计算量。公平比较需保持数据划分、优化器、训练轮数一致，并记录不同随机种子结果。不能凭理论捏造验证准确率。"],["Tutorial 1 p23–25 · 网络深度实验","教材 p29–41","Increasing depth enables hierarchical nonlinear representations but may make optimization more difficult.","原任务修改depths_to_try，例如[2,3,5,6]，观察验证准确率。补充推导：若d个隐藏层均为H个神经元，参数数目=785H+(d−1)(H²+H)+10(H+1)。深度增加允许组合更多非线性变换，但梯度传播、过拟合、训练时间也会变化。应比较训练和验证曲线：两者都低提示欠拟合；训练高而验证低提示泛化不足。增加epochs并非必然提高验证准确率。"]],"c3":[["Tutorial 1 p26–30 · CNN结构与MLP对照","教材 p42–48","A CNN preserves local spatial relationships through shared convolutional kernels. Pooling reduces spatial resolution, and fully connected layers classify extracted features.","原任务构建两个convolution–pooling模块，再接带Dropout的全连接分类器，输出10类。补充结构示例（非原代码核实参数）：输入[B,1,28,28]→Conv2d(1,16,3,padding=1)→ReLU→MaxPool2d(2)得到[B,16,14,14]→Conv2d(16,32,3,padding=1)→ReLU→MaxPool2d(2)得到[B,32,7,7]→Flatten得到[B,1568]→Linear(1568,10)。卷积参数量=(Cin×Kh×Kw+1)×Cout，第一层160、第二层4640；全连接15690，总20490。Dropout只在训练时随机屏蔽激活，用于正则化，不改变张量形状。"],["Tutorial 1 · CNN考试计算与实验解释","教材 p43–48","For stride S and padding P, the output size is floor((N+2P−K)/S)+1. The final classification layer produces logits.","例：28×28输入、3×3卷积核、S=1、P=0，输出26×26；2×2池化、S=2得到13×13。若卷积使用P=1，则先保持28×28，再池化至14×14。课堂照片262及教材p43–44用于练习窗口逐元素乘加；Tutorial则训练可学习卷积核。CNN局部连接和权重共享通常更适合图像；MLP展平后不显式利用空间邻接关系，但不能据此断言任何CNN在所有数据集上都优于MLP。实际准确率需要运行实验确认。"]]};
function tutorialPanel(id){const d=node("details");d.className="sema-topic-source";d.append(node("summary","Tutorial 1 · 与本主题对应的编程实验及中英精讲"));d.append(node("p","依据私有原课 Tutorial01-NeuralNetwork.pdf 物理页文字索引；未核对截图与Notebook源码。补充结构和参数计算明确标为示例，未声称实际运行结果。"));for(const [title,ref,en,zh] of tutorialLessons[id]){const section=node("section");section.className="unit";section.append(node("h4",title),node("small","对应 "+ref+"；可在上方教材阅读器选择原页。"));const e=node("p",en);e.lang="en";section.append(e,node("p",zh));d.append(section)}return d}
function mount(){const original=document.getElementById("sources");const map=new Map();original?.querySelectorAll("img[alt]").forEach(img=>{let m=img.alt.match(/课堂照片\s*(\d+)/);if(m)map.set(Number(m[1]),img)});
let count=0;for(const cfg of sets){const a=document.getElementById(cfg.id);if(!a)continue;const area=node("section");area.className="sema-topic-materials";area.append(node("h3","在本主题直接阅读资料"));area.append(node("p","先读上面的概念与算例，再展开下方对应原课、教材和作业。页码为 PDF 物理页；教材使用本届 V1.1。"));
area.append(pagesPanel("本届教材 · 原图及中英详解",new URL("book.html",root),...cfg.book,cfg.id+"-book"));
for(const [ln,lo,hi] of cfg.slides)area.append(pagesPanel(ln+" · 原课件与逐页详解",new URL(ln+".html",root),lo,hi,cfg.id+"-"+ln));
if(cfg.hw.length)area.append(hwPanel(cfg.hw,cfg.id));
if(tutorialLessons[cfg.id])area.append(tutorialPanel(cfg.id));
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