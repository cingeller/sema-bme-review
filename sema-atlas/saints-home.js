(() => {
  const catalog = document.querySelector('.catalog > details');
  const controls = document.querySelector('.saints-index-controls');
  if (!catalog || !controls) return;

  const course = document.getElementById('saints-course-filter');
  const input = document.getElementById('saints-index-query');
  const status = document.getElementById('saints-index-count');
  const normalize = value => value.normalize('NFKC').toLowerCase().trim();
  const groups = [...catalog.querySelectorAll(':scope > details')].map(group => {
    const label = group.querySelector('summary').textContent;
    const code = label.match(/BME\d+/)?.[0];
    const items = [...group.querySelectorAll('li')].map(item => ({
      item,
      text: normalize(code + ' ' + item.textContent)
    }));
    if (code) course.add(new Option(code, code));
    return {group, code, items};
  });
  const total = groups.reduce((sum, entry) => sum + entry.items.length, 0);
  let earlierOpenGroups;

  function filter() {
    const tokens = normalize(input.value).split(/\s+/).filter(Boolean);
    const active = Boolean(tokens.length || course.value);
    if (active && !earlierOpenGroups) {
      earlierOpenGroups = new Set(groups.filter(({group}) => group.open).map(({group}) => group));
    }
    let visible = 0;
    for (const {group, code, items} of groups) {
      let matches = 0;
      for (const {item, text} of items) {
        const show = (!course.value || course.value === code) && tokens.every(token => text.includes(token));
        item.hidden = !show;
        if (show) matches++;
      }
      group.hidden = matches === 0;
      if (active) group.open = matches > 0;
      else if (earlierOpenGroups) group.open = earlierOpenGroups.has(group);
      visible += matches;
    }
    if (!active) earlierOpenGroups = undefined;
    status.textContent = active
      ? visible ? '找到 ' + visible + ' / ' + total + ' 项资料' : '没有找到资料，请调整关键词或课程。'
      : '共 ' + total + ' 项资料';
  }

  const mobileLinks = [...document.querySelectorAll('.saints-mobile-nav a')];
  function handleHash() {
    if (location.hash === '#catalog') catalog.open = true;
    for (const link of mobileLinks) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  input.addEventListener('input', filter);
  course.addEventListener('change', filter);
  addEventListener('hashchange', handleHash);
  mobileLinks.find(link => link.hash === '#catalog')?.addEventListener('click', () => {catalog.open = true;});
  controls.hidden = false;
  filter();
  handleHash();
})();

(() => {
  const target = document.getElementById('saints-open-chapters');
  const sheet = document.getElementById('saints-chapters');
  if (typeof sheet.showModal !== 'function') return;
  const list = document.getElementById('saints-chapter-list');
  for (const card of document.querySelectorAll('.course-grid > article')) {
    const course = card.querySelector('a.course-title');
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = course.getAttribute('href');
    a.textContent = course.textContent.trim() + ' · ' + card.querySelector('p').textContent.trim();
    li.append(a);
    list.append(li);
  }
  target.setAttribute('aria-haspopup', 'dialog');
  target.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    sheet.showModal();
  });
  sheet.querySelector('.saints-chapter-all').addEventListener('click', () => sheet.close());
})();
