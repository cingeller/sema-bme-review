(() => {
  const toolbar = (toggleLabel, className) => {
    const node = document.createElement('div');
    node.className = 'ink-toolbar '+className;
    node.innerHTML = '<button type="button" class="ink-toggle">'+toggleLabel+'</button><span class="ink-tools" hidden><button type="button" data-ink="pen" aria-pressed="true">笔</button><button type="button" data-ink="highlight" aria-pressed="false">荧光笔</button><button type="button" data-ink="erase" aria-pressed="false">橡皮</button><button type="button" class="ink-undo">撤销</button></span><span class="ink-status" role="status"></span>';
    return node;
  };
  const pageBar=toolbar('手写标注','ink-pagebar');
  const pageCanvas=document.createElement('canvas');
  pageCanvas.className='ink-page-canvas';
  pageCanvas.setAttribute('aria-hidden','true');
  document.body.append(pageCanvas,pageBar);
  const viewer=document.querySelector('.sema-image-dialog');
  const viewImage=viewer?.querySelector('img');
  const viewBody=viewer?.querySelector('.sema-image-viewport');
  const viewBar=viewer?toolbar('在图上写','ink-imagebar'):null;
  const viewCanvas=viewer?document.createElement('canvas'):null;
  if(viewBar){
    viewCanvas.className='ink-image-canvas';
    viewCanvas.setAttribute('aria-hidden','true');
    viewer.querySelector('.sema-image-bar').after(viewBar);
    viewer.append(viewCanvas);
  }
  const key=name=>'sema.ink.v1:'+location.pathname+':'+name;
  function read(name){
    try{const x=JSON.parse(localStorage.getItem(key(name))||'[]');return Array.isArray(x)?x:[];}catch{return [];}
  }
  const pageState={canvas:pageCanvas,bar:pageBar,mode:'pen',active:false,strokes:read('page'),name:'page'};
  const imageState=viewBar?{canvas:viewCanvas,bar:viewBar,mode:'pen',active:false,strokes:[],name:null}:null;
  const layers=[pageState,imageState].filter(Boolean);
  function save(s){
    if(!s.name)return;
    try{localStorage.setItem(key(s.name),JSON.stringify(s.strokes));return true;}
    catch{s.bar.querySelector('.ink-status').textContent='浏览器无法保存当前标注';return false;}
  }
  const targetOf=(node)=>node.closest('article[id],section[id],div[id^="p"],div[id^="hw"]');
  const nodeOf=(id)=>id?document.getElementById(id):document.querySelector('main')||document.body;
  let stroke=null,touchDrag=null,frame=0;
  const mark=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  function active(s,on){
    s.active=on;
    document.documentElement.classList.toggle('sema-drawing', (viewer?.open ? imageState?.active : pageState.active)===true);
    const toggle=s.bar.querySelector('.ink-toggle');
    toggle.textContent=on?'完成':s===pageState?'手写标注':'在图上写';
    toggle.setAttribute('aria-pressed',String(on));
    s.bar.querySelector('.ink-tools').hidden=!on;
    if(on) s.bar.querySelector('.ink-status').textContent='Pencil 或鼠标可画；用手指滚动';
    else s.bar.querySelector('.ink-status').textContent='';
    if(!on&&stroke?.state===s) end(stroke.pointer);
  }
  for(const s of layers){
    s.bar.querySelector('.ink-toggle').addEventListener('click',()=>active(s,!s.active));
    s.bar.querySelectorAll('[data-ink]').forEach(b=>b.addEventListener('click',()=>{
      s.mode=b.dataset.ink;
      for(const item of s.bar.querySelectorAll('[data-ink]'))item.setAttribute('aria-pressed',String(item===b));
    }));
    s.bar.querySelector('.ink-undo').addEventListener('click',()=>{
      s.strokes.pop();
      if(save(s))s.bar.querySelector('.ink-status').textContent='已撤销最后一笔';
      mark();
    });
  }
  const imageName=()=>{
    if(!viewImage?.getAttribute('src'))return null;
    return 'image:'+new URL(viewImage.currentSrc||viewImage.src,location.href).pathname;
  };
  function updateImage(){
    if(!imageState)return;
    const name=imageName();
    if(name!==imageState.name){
      imageState.name=name;
      imageState.strokes=name?read(name):[];
      active(imageState,false);
    }
    mark();
  }
  if(viewer){
    new MutationObserver(updateImage).observe(viewImage,{attributes:true,attributeFilter:['src']});
    new MutationObserver(mark).observe(viewBody,{attributes:true,attributeFilter:['data-zoom']});
    viewImage.addEventListener('load',updateImage);
    viewer.addEventListener('close',()=>active(imageState,false));
    new ResizeObserver(mark).observe(viewImage);
    new ResizeObserver(mark).observe(viewBody);
  }
  function draw(){
    frame=0;
    for(const s of layers){
      if(s===imageState){
        if(!viewer.open)continue;
        s.canvas.style.left=viewBody.offsetLeft+'px';
        s.canvas.style.top=viewBody.offsetTop+'px';
        s.canvas.style.width=viewBody.clientWidth+'px';
        s.canvas.style.height=viewBody.clientHeight+'px';
      }
      const box=s.canvas.getBoundingClientRect();
      if(!box.width||!box.height)continue;
      const ratio=Math.min(window.devicePixelRatio||1,2);
      const w=Math.round(box.width*ratio),h=Math.round(box.height*ratio);
      if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h;}
      const ctx=s.canvas.getContext('2d');
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,box.width,box.height);
      const anchors=new Map();
      for(const entry of s.strokes){
        if(!anchors.has(entry.anchor)){
          const node=s===imageState?viewImage:nodeOf(entry.anchor);
          anchors.set(entry.anchor,node?.getBoundingClientRect());
        }
        const rect=anchors.get(entry.anchor);
        if(!rect||rect.width<1||rect.height<1)continue;
        if(rect.bottom<box.top||rect.top>box.bottom)continue;
        const {points,mode}=entry;
        ctx.globalCompositeOperation=mode==='erase'?'destination-out':'source-over';
        ctx.strokeStyle=mode==='highlight'?'rgba(246,190,57,.29)':'#245264';
        ctx.lineWidth=mode==='highlight'?16:mode==='erase'?25:2.4;
        ctx.lineCap=ctx.lineJoin='round';
        ctx.beginPath();
        for(const [i,p] of points.entries()){
          const x=rect.left-box.left+p[0]*rect.width;
          const y=rect.top-box.top+p[1]*rect.height;
          if(!i){ctx.moveTo(x,y);if(points.length===1)ctx.lineTo(x+.1,y+.1);}
          else ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    }
  }
  function point(ev,anchor){
    const r=anchor.getBoundingClientRect();
    return [Math.round((ev.clientX-r.left)/r.width*10000)/10000,Math.round((ev.clientY-r.top)/r.height*10000)/10000];
  }
  let ignoreClickUntil=0;
  document.addEventListener('pointerdown',e=>{
    if(!(e.target instanceof Element)||e.target.closest('.ink-toolbar,form,textarea,input,button,summary'))return;
    if(viewer?.open&&!viewBody.contains(e.target))return;
    const state=viewer?.open?imageState:pageState;
    if(!state?.active)return;
    if(e.pointerType==='touch'){
      if(!touchDrag&&!stroke){
        touchDrag={id:e.pointerId,x:e.clientX,y:e.clientY,viewer:state===imageState,moved:false};
      }
      return;
    }
    if(stroke||e.button!==0||!['pen','mouse'].includes(e.pointerType))return;
    const block=state===imageState?viewImage:targetOf(e.target);
    const anchor=block||nodeOf('');
    if(!anchor||!anchor.getBoundingClientRect().width)return;
    e.preventDefault();
    e.stopPropagation();
    const entry={anchor:state===imageState?'':block?.id||'',mode:state.mode,points:[point(e,anchor)]};
    state.strokes.push(entry);
    stroke={state,entry,anchor,pointer:e.pointerId};
    mark();
  },true);
  document.addEventListener('pointermove',e=>{
    if(touchDrag?.id===e.pointerId){
      const dx=touchDrag.x-e.clientX, dy=touchDrag.y-e.clientY;
      if(Math.abs(dx)+Math.abs(dy)>4||touchDrag.moved){
        touchDrag.moved=true;
        const target=touchDrag.viewer?viewBody:window;
        target.scrollBy(dx,dy);
        touchDrag.x=e.clientX; touchDrag.y=e.clientY;
        e.preventDefault();
      }
      return;
    }
    if(stroke?.pointer!==e.pointerId)return;
    e.preventDefault();e.stopPropagation();
    const ps=stroke.entry.points;
    const p=point(e,stroke.anchor);
    const prev=ps.at(-1);
    if(ps.length<3500 && (p[0]!==prev[0]||p[1]!==prev[1]))ps.push(p);
    mark();
  },true);
  function end(pointer){
    if(stroke?.pointer!==pointer)return;
    const s=stroke.state;
    stroke=null;
    ignoreClickUntil=performance.now()+400;
    if(save(s))s.bar.querySelector('.ink-status').textContent='已保存在此设备';
    mark();
  }
  function finish(e){
    if(touchDrag?.id===e.pointerId){
      if(touchDrag.moved)ignoreClickUntil=performance.now()+400;
      touchDrag=null;
    }
    end(e.pointerId);
  }
  document.addEventListener('pointerup',finish,true);
  document.addEventListener('pointercancel',finish,true);
  document.addEventListener('click',e=>{
    if(e.detail&&performance.now()<ignoreClickUntil&&e.target instanceof Element&&!e.target.closest('.ink-toolbar,button,input,textarea,summary')){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  window.addEventListener('scroll',mark,{passive:true,capture:true});
  window.addEventListener('resize',mark,{passive:true});
  new ResizeObserver(mark).observe(document.body);
  mark();
})();
