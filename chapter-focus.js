
(() => {
  const bar = document.querySelector('#atlas-side-navigation');
  const jump = bar?.querySelector('[data-focus-jump]');
  if (!jump) return;

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'chapter-back-to-top';
  back.textContent = '↑';
  back.title = '回到页首';
  back.setAttribute('aria-label', '回到页首');
  back.hidden = true;
  document.body.append(back);

  // The annotation script loads asynchronously, and its toolbar changes size when opened.
  function attachInkClearance() {
    const ink = document.querySelector('.ink-pagebar');
    if (!ink) return false;
    function positionAboveInk() {
      const bounds = ink.getBoundingClientRect();
      const clearance = bounds.height ? Math.max(0, window.innerHeight - bounds.top + 10) : 0;
      back.style.setProperty('--chapter-ink-clearance', Math.ceil(clearance) + 'px');
    }
    new ResizeObserver(positionAboveInk).observe(ink);
    window.addEventListener('resize', positionAboveInk, { passive: true });
    positionAboveInk();
    return true;
  }
  if (!attachInkClearance()) {
    const inkObserver = new MutationObserver(() => {
      if (attachInkClearance()) inkObserver.disconnect();
    });
    inkObserver.observe(document.body, { childList: true });
  }

  const syncBackButton = () => { back.hidden = window.scrollY < 300; };
  window.addEventListener('scroll', syncBackButton, { passive: true });
  syncBackButton();
  back.addEventListener('click', () => {
    jumpController?.abort();
    jump.querySelector('a')?.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  });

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
