(() => {
  const data = JSON.parse(document.getElementById('sema-plan-data').textContent);
  const el = (id) => document.getElementById(id);
  const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const dates = Object.keys(data.days).sort();
  const day = date < dates[0] ? dates[0] : date;
  const items = data.days[day] || [];
  let memory = {done:{},memo:{}};
  const key = 'sema.study.v1';
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if(saved && saved.done && saved.memo) memory = saved;
  } catch {}
  const persist = () => {
    try { localStorage.setItem(key,JSON.stringify(memory)); return true; }
    catch { el('storage-note').textContent='此浏览器暂时无法保存进度。'; return false; }
  };
  const make = (tag, text, cls) => {
    const e=document.createElement(tag);
    if(text) e.textContent=text;
    if(cls) e.className=cls;
    return e;
  };
  const anchor = (label,url,cls) => {const e=make('a',label,cls);e.href=url;return e;};
  const format = (iso) => Number(iso.slice(5,7))+' 月 '+Number(iso.slice(8,10))+' 日';
  const uid = (d,i) => d+'-'+i;
  el('study-date').textContent=format(date)+' · 香港时间';
  if(date<dates[0]) el('study-date').textContent += ' · 提前查看 '+format(day)+' 的任务';
  const upcoming = Object.entries(data.courses).find(([_,info])=>info.exam>=date);
  el('next-exam').textContent = upcoming ? '下一场 '+upcoming[0]+' · '+format(upcoming[1].exam) : '本轮考试已结束';
  const memo = el('study-memo');
  memo.value=memory.memo[day]||'';
  el('save-memo').addEventListener('click',() => {
    memory.memo[day]=memo.value;
    el('save-status').textContent=persist()?'已保存在此浏览器':'暂时无法保存';
  });
  const taskTitle = (task) => task.course+' · '+task.topic;
  if(items.length) {
    const total=items.reduce((sum,t)=>sum+(t.minutes||0),0);
    el('time-budget').textContent='约 '+total+' 分钟（不含休息） · 时间紧先做主攻，再做自检';
  }
  for(const d of dates){
    const row=make('li');
    row.append(make('strong',format(d)),make('p',data.days[d].map(taskTitle).join('；')));
    el('study-calendar').append(row);
  }

  function paint() {
    const before = document.activeElement?.dataset.task;
    const pending = items.findIndex((_,i)=>!memory.done[uid(day,i)]);
    const done = items.filter((_,i)=>memory.done[uid(day,i)]).length;
    el('today-progress').textContent=items.length? '今日完成 '+done+' / '+items.length : '今日无安排';
    el('today-bar').value=done;
    el('today-bar').max=items.length||1;
    const list=el('today-list');
    const start=el('today-materials');
    const checks=el('recall-list');
    const here=new Map([...checks.querySelectorAll('details')].map((e,i)=>[i,e.open]));
    list.replaceChildren();
    start.replaceChildren();
    if(!items.length){
      list.append(make('p','可以从五门课资料继续回顾。'));
      el('next-task').textContent='';
    }
    const nextDay=dates.find(d=>d>day);
    if(items.length){
      const next=pending>=0?items.find((_,i)=>i>pending&&!memory.done[uid(day,i)]):null;
      el('next-task').textContent=next ? '下一步 · '+taskTitle(next) : pending===-1 && nextDay ? '今日已完成 · '+format(nextDay)+' 学 '+taskTitle(data.days[nextDay][0]) : pending===-1 ? '今日已完成' : '学完后 · 做回忆自检';
    }
    for(const [i,t] of items.entries()){
      const id=uid(day,i);
      const marked=!!memory.done[id];
      const card=make('div',null,'study-task'+(marked?' done':i===pending?' current':''));
      card.append(make('p',t.kind+' · '+t.minutes+' 分钟','small'),make('h3',taskTitle(t)),make('p',t.action));
      const actions=make('div',null,'actions');
      actions.append(anchor(i===pending?'开始学习':'打开讲解',t.url,'action'+(i===pending?' primary':'')));
      const b=make('button',marked?'撤销完成':'标记完成');
      b.type='button'; b.dataset.task=id;
      b.setAttribute('aria-pressed',String(marked));
      b.setAttribute('aria-label',(marked?'撤销完成 ':'标记完成 ')+taskTitle(t));
      b.addEventListener('click',()=>{memory.done[id]=!memory.done[id];persist();paint();});
      actions.append(b);
      card.append(actions);
      list.append(card);
      const li=make('li');
      li.append(anchor(taskTitle(t),t.url));
      start.append(li);
    }
    checks.replaceChildren();
    if(!items.length)checks.append(make('p','可以打开课程页，使用原有练习自测。'));
    for(const [i,t] of items.entries()){
      const d=make('details');
      d.open=!!here.get(i);
      d.append(make('summary',t.prompt),make('p',t.answer));
      checks.append(d);
    }
    el('course-progress').replaceChildren();
    for(const [num,info] of Object.entries(data.courses)){
      let total=0,got=0;
      for(const d of dates){
        for(const [i,t] of data.days[d].entries()){
          if(t.course===num){total++;got+=memory.done[uid(d,i)]?1:0;}
        }
      }
      const row=make('li');
      row.append(make('span',num+' · '+format(info.exam)),make('span',got+' / '+total));
      el('course-progress').append(row);
    }
    if(before){list.querySelector('[data-task="'+before+'"]')?.focus();}
  }
  paint();
})();
