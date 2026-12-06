
/* Stagger the title and the first reading modules. Deep links remain steady. */
(() => {
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const body = document.body;
  const title = document.querySelector('.atlas-title-frame');
  if (!title) return;
  const modules = body.classList.contains('study-deco')
    ? ['.today-panel', '.deco-countdown', '.progress-panel'].map(selector => document.querySelector(selector))
    : body.classList.contains('atlas-academic')
    ? ['.academic-focus', '.academic-overview + .panel'].map(selector => document.querySelector(selector))
    : [...document.querySelectorAll('.atlas-lecture-grid,main>section,article,.hw-hub,.hw-slide,.study-unit,.study-nav,.study-block,.atlas-resource-card')];
  const entrance = [title];
  for (const module of modules) {
    if (!module || entrance.some(element => element === module || element.contains(module) || module.contains(element))) continue;
    entrance.push(module);
    if (entrance.length === 4) break;
  }
  entrance.forEach((element, index) => {
    element.style.setProperty('--atlas-delay', String(index * 100) + 'ms');
    element.classList.add('atlas-arrive');
    element.addEventListener('animationend', () => element.classList.remove('atlas-arrive'), {once:true});
  });
})();


/* Pointer, keyboard and tap access to the desktop navigation. */
(() => {
  const trigger = document.querySelector('.atlas-drawer-trigger');
  const nav = document.getElementById('atlas-side-navigation');
  if (!trigger || !nav) return;
  const expanded = () => {
    const dismissed = nav.classList.contains('atlas-drawer-dismissed');
    const visible = !dismissed && (nav.classList.contains('atlas-drawer-open') ||
      nav.matches(':hover,:focus-within') || trigger.matches(':hover,:focus-visible'));
    trigger.setAttribute('aria-expanded', String(visible));
  };
  const close = () => {
    nav.classList.remove('atlas-drawer-open');
    nav.classList.add('atlas-drawer-dismissed');
    expanded();
  };
  const resume = () => {
    nav.classList.remove('atlas-drawer-dismissed');
    expanded();
  };
  trigger.addEventListener('pointerenter', resume);
  trigger.addEventListener('focusin', resume);
  for (const element of [trigger, nav]) {
    for (const event of ['pointerenter','pointerleave','focusin','focusout']) {
      element.addEventListener(event, () => requestAnimationFrame(expanded));
    }
  }
  trigger.addEventListener('click', () => {
    if (nav.classList.contains('atlas-drawer-open')) close();
    else {
      nav.classList.add('atlas-drawer-open');
      resume();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || trigger.getAttribute('aria-expanded') !== 'true') return;
    trigger.focus();
    close();
  });
  document.addEventListener('pointerdown', event => {
    if (!nav.contains(event.target) && !trigger.contains(event.target)) close();
  });
})();
