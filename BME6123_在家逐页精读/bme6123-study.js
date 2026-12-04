(() => {
  const panel = document.querySelector('[data-study-lecture]');
  if (!panel) return;
  const lecture = Number(panel.dataset.studyLecture);
  const scope = panel.dataset.studyLecture;
  const key = 'bme6123-study-v1';
  const fallback = {learned:{}, wrong:{}, answered:{}};
  const cards = [...document.querySelectorAll('.study-question[data-qid]')];
  const pageChecks = [...document.querySelectorAll('[data-study-page]')];
  const list = document.querySelector('#study-wrong-list');
  const progress = document.querySelector('#study-progress');
  const status = document.querySelector('#study-storage');
  const decks = [...document.querySelectorAll('[data-mix-deck]')];
  const bank = new Map(cards.map(card => [card.dataset.qid, card]));
  let storageAvailable = true;

  function state() {
    try {
      const current = JSON.parse(localStorage.getItem(key) || 'null');
      if (current && current.learned && current.wrong && current.answered) return current;
    } catch {
      storageAvailable = false;
    }
    return fallback;
  }

  function save(current) {
    Object.assign(fallback, current);
    try {
      localStorage.setItem(key,JSON.stringify(current));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    render(current);
  }

  function render(current=state()) {
    if (status) status.textContent = storageAvailable ?
      '进度和错题保存在当前浏览器。' : '此浏览器未开启本地保存，关闭当前页面后记录可能丢失。';
    let pages = 0;
    for (const input of pageChecks) {
      input.checked = !!current.learned[scope+':'+input.dataset.studyPage];
      if (input.checked) pages++;
    }
    const active = cards.filter(c => !c.closest('[data-mix-deck][hidden]') && !c.classList.contains('study-essay'));
    const answered = active.filter(c => current.answered[c.dataset.qid]).length;
    if (progress) progress.textContent = (lecture ? '会了 '+pages+'/'+pageChecks.length+' 页；' : '')+'已判题 '+answered+'/'+active.length;
    const next = document.querySelector('#study-next-mix');
    if (next && answered===active.length) next.textContent='本讲客观题已做完 · 做跨讲混合题';
    if (list) {
      list.replaceChildren();
      for (const [id,card] of bank) {
        const button = card.querySelector('.study-log');
        const missed = Boolean(current.wrong[id]);
        button.textContent = missed?'已记入错题':'答错了';
        button.setAttribute('aria-pressed',String(missed));
        button.closest('li').classList.toggle('study-missed',missed);
        if (!missed) continue;
        const item = document.createElement('li');
        const go = document.createElement('a');
        go.href='#'+id;
        go.textContent=card.querySelector('.study-prompt').textContent.trim();
        go.addEventListener('click',()=> {const group=card.closest('.study-group');if(group)group.open=true;});
        const del = document.createElement('button');
        del.type='button';
        del.textContent='移出错题';
        del.addEventListener('click',()=>{const fresh=state();delete fresh.wrong[id];save(fresh);});
        item.append(go,del);
        list.append(item);
      }
      document.querySelector('#study-no-mistakes').hidden = list.childElementCount>0;
    }
  }

  for (const input of pageChecks) {
    input.addEventListener('change',()=>{
      const current=state();
      const id=scope+':'+input.dataset.studyPage;
      if(input.checked)current.learned[id]=true;
      else delete current.learned[id];
      save(current);
    });
  }

  for (const card of cards) {
    const id=card.dataset.qid;
    const message=card.querySelector('.study-feedback');
    card.querySelector('.study-log').addEventListener('click',()=>{
      const current=state();
      current.wrong[id]=true;
      save(current);
      message.textContent='已记入错题。';
    });
    const check=card.querySelector('.study-grade');
    if (!check) continue;
    check.addEventListener('click',()=>{
      const selection=card.querySelector('input:checked');
      if (!selection) {
        message.textContent = '先选一个答案。';
        return;
      }
      const correct=selection.value===card.dataset.answer;
      const current=state();
      current.answered[id]=true;
      if (!correct) current.wrong[id]=true;
      save(current);
      message.textContent=correct?'答对了。可展开核对理由。':'答错了，已自动记入错题。展开答案看看原因。';
    });
  }

  function openAnchor() {
    const id=location.hash.slice(1);
    const card=bank.get(id);
    if (decks.length) {
      const target = card?.closest('[data-mix-deck]')?.dataset.mixDeck || (/^mix-(10|[0-9])$/.exec(id)?.[1]) || (id ? null : '0');
      if(target!==null) for(const deck of decks) deck.hidden = deck.dataset.mixDeck!==target;
      render();
    }
    if(card) {
      const group=card.closest('.study-group');
      if(group) group.open=true;
    }
  }

  window.addEventListener('storage',e=>{if(e.key===key)render();});
  window.addEventListener('hashchange',openAnchor);
  render();
  openAnchor();
})();
