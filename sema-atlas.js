/* Stagger the overview; deep links and reduced motion enter immediately. */
(() => {
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const body = document.body;
  const selectors = body.classList.contains('study-deco')
    ? ['.dashboard-hero','.today-panel','.deco-countdown','.progress-panel']
    : body.classList.contains('atlas-academic')
    ? ['.academic-intro','.academic-focus','.academic-overview + .panel']
    : ['.atlas-course-scene'];
  selectors.forEach((selector,index) => {
    const el=document.querySelector(selector);
    if(!el || el.getBoundingClientRect().top>=innerHeight) return;
    el.style.setProperty('--atlas-delay',index*100+'ms');
    el.classList.add('atlas-arrive');
    el.addEventListener('animationend',()=>el.classList.remove('atlas-arrive'),{once:true});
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
