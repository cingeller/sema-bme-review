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
