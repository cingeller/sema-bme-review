
(() => {
  const bar = document.querySelector('#atlas-side-navigation');
  const jump = bar?.querySelector('[data-focus-jump]');
  if (!jump) return;
  function measureNav() {
    document.documentElement.style.setProperty(
      '--focus-nav-clearance', Math.ceil(bar.getBoundingClientRect().height + 16) + 'px'
    );
  }
  measureNav();
  new ResizeObserver(measureNav).observe(bar);
  let jumpController;
  jump.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (target.tagName === 'DETAILS') target.open = true;
    jumpController?.abort();
    jumpController = new AbortController();
    const { signal } = jumpController;
    const controller = jumpController;
    const cancel = () => controller.abort();
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(type, cancel, { signal, passive: true });
    }
    target.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    // Lazy slide images can move the destination while the browser is scrolling.
    for (const delay of [520, 900, 1300]) {
      setTimeout(() => {
        if (signal.aborted) return;
        const offset = Math.ceil(bar.getBoundingClientRect().bottom + 8);
        if (Math.abs(target.getBoundingClientRect().top - offset) > 8) {
          window.scrollBy({ top: target.getBoundingClientRect().top - offset, behavior: 'instant' });
        }
        if (delay === 1300) cancel();
      }, delay);
    }
  });
})();
