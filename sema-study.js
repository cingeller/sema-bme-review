(() => {
  const info = JSON.parse(document.getElementById('sema-plan-data').textContent);
  const el = id => document.getElementById(id);
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const days = Object.keys(info.days).sort();
  const selected = new URLSearchParams(location.search).get('day');
  const preview = days.includes(selected);
  const day = preview ? selected : date < days[0] ? days[0] : date;
  const tasks = info.days[day] || [];
  const format = iso => Number(iso.slice(5,7))+' 月 '+Number(iso.slice(8,10))+' 日';
  const key = 'sema.study.dec06.v1';
  const read = name => {
    try { return JSON.parse(localStorage.getItem(name) || 'null'); }
    catch { return null; }
  };
  const old = read('sema.study.v1');
  const memory = read(key) || {done:{},memo:{...(old?.memo || {})}};
  const persist = () => {
    try { localStorage.setItem(key,JSON.stringify(memory)); return true; }
    catch { el('storage-note').textContent='此浏览器暂时无法保存进度。'; return false; }
  };
  const make = (tag,text,cls) => {
    const node=document.createElement(tag);
    if(text) node.textContent=text;
    if(cls) node.className=cls;
    return node;
  };
  const link = (text,url,cls) => {const node=make('a',text,cls);node.href=url;return node;};
  const title = t => t.course+' · '+t.topic;
  const duration = rows => rows.reduce((sum,t)=>sum+t.minutes,0);
  const upcoming = Object.entries(info.courses).find(([,t])=>t.exam>=day);
  el('study-date').textContent = format(day) + (preview ? ' · 计划预览' : date<days[0] ? ' · 提前查看' : ' · 北京／香港时间');
  el('today').textContent = day===date&&!preview?'今日学习任务':format(day)+'学习任务';
  if (preview) el('back-to-today').hidden=false;
  el('next-exam').textContent=upcoming?'下一场 '+upcoming[0]+' · '+format(upcoming[1].exam):'本轮考试已结束';
  el('time-budget').textContent=tasks.length?'净学习 '+duration(tasks)+' 分钟 · 每学约 45–55 分钟休息 5–10 分钟':'';
  const memo=el('study-memo');
  memo.value=memory.memo[day]||'';
  el('save-memo').addEventListener('click',()=>{
    memory.memo[day]=memo.value;
    el('save-status').textContent=persist()?'已保存在此浏览器':'暂时无法保存';
  });

  for(const d of days){
    const row=make('li');
    const list=info.days[d];
    const dayLink=link(format(d)+' · '+duration(list)+' 分钟','?day='+d+'#today','calendar-link');
    if(d===day) dayLink.setAttribute('aria-current','date');
    row.append(dayLink,make('p',list.map(title).join('；')));
    el('study-calendar').append(row);
  }

  const render = () => {
    const focused = document.activeElement?.dataset.task;
    const first = tasks.find(t=>!memory.done[t.id]);
    const done = tasks.filter(t=>memory.done[t.id]).length;
    const list=el('today-list'), materials=el('today-materials'), checks=el('recall-list');
    const open=new Set([...checks.querySelectorAll('details[open]')].map(e=>e.dataset.id));
    list.replaceChildren();
    materials.replaceChildren();
    checks.replaceChildren();
    el('today-progress').textContent=tasks.length?'完成 '+done+' / '+tasks.length+' 项':'当天无任务';
    el('today-bar').max=tasks.length||1;
    el('today-bar').value=done;
    if(!tasks.length)list.append(make('p','可以展开完整安排，或继续打开下面的课程资料。'));
    const tomorrow=days.find(d=>d>day);
    el('next-task').textContent=first?'接下来 · '+title(first):tasks.length&&tomorrow?'本日完成 · 下次先做 '+title(info.days[tomorrow][0]):tasks.length?'本日计划已完成':'';
    for (const t of tasks) {
      const complete=Boolean(memory.done[t.id]);
      const card=make('div',null,'study-task'+(complete?' done':t===first?' current':''));
      card.append(make('p',t.kind+' · '+t.minutes+' 分钟','small'),make('h3',title(t)),make('p',t.action));
      const actions=make('div',null,'actions');
      actions.append(link(t===first?'开始学习':'打开讲解',t.url,'action'+(t===first?' primary':'')));
      for(const extra of t.related || []) actions.append(link(extra.label,extra.url,'action'));
      const button=make('button',complete?'撤销完成':'标记完成');
      button.type='button';
      button.dataset.task=t.id;
      button.setAttribute('aria-pressed',String(complete));
      button.setAttribute('aria-label',button.textContent+' '+title(t));
      button.addEventListener('click',()=>{memory.done[t.id]=!memory.done[t.id];persist();render();});
      actions.append(button);
      card.append(actions);
      list.append(card);

      const li=make('li');
      li.append(link(title(t),t.url));
      for(const extra of t.related || []) li.append(' · ',link(extra.label,extra.url));
      materials.append(li);
      const recall=make('details');
      recall.dataset.id=t.id;
      recall.open=open.has(t.id);
      recall.append(make('summary',t.prompt),make('p',t.answer));
      checks.append(recall);
    }
    if(!tasks.length) checks.append(make('p','可从课程题库选择题目自测。'));
    const progress=el('course-progress');
    progress.replaceChildren();
    for(const [num,exam] of Object.entries(info.courses)){
      const rows=Object.values(info.days).flat().filter(t=>t.course===num);
      const row=make('li');
      row.append(make('span',num+' · '+format(exam.exam)),make('span',rows.filter(t=>memory.done[t.id]).length+' / '+rows.length));
      progress.append(row);
    }
    if(focused) list.querySelector('[data-task="'+focused+'"]')?.focus();
  };
  render();
})();
