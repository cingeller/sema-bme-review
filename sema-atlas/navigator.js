(() => {
  const figure = document.getElementById('sema-navigator');
  const hero = document.querySelector('.dashboard-hero');
  const stage = hero.querySelector('.workbench-stage');
  const portrait = figure.querySelector('button');
  const breath = figure.querySelector('.navigator-breath');
  const bubble = figure.querySelector('.navigator-bubble');
  const announcement = document.getElementById('navigator-message');
  const small = matchMedia('(max-width:1199px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover:hover) and (pointer:fine)');
  const messages = [
    '急什么。先挑一件，做完再回来。',
    '清单在这儿。你先把最难的那题拿下。',
    '休息一口气，下一项慢慢来。',
    '先做眼前这题。剩下的，一条条划掉。'
  ];
  let visible = true;
  let blinkTimer;
  let shutTimer;
  let bubbleTimer;
  let frame;
  let messageIndex = 0;

  function restartBlink() {
    clearTimeout(blinkTimer);
    clearTimeout(shutTimer);
    figure.classList.remove('is-blinking');
    if (!visible || document.hidden || reduced.matches) return;
    blinkTimer = setTimeout(() => {
      figure.classList.add('is-blinking');
      shutTimer = setTimeout(restartBlink, 150);
    }, 4000 + Math.random() * 2000);
  }

  function updatePlacement() {
    if (small.matches) {
      stage.removeAttribute('aria-hidden');
      stage.append(figure);
    } else {
      stage.setAttribute('aria-hidden', 'true');
      document.body.append(figure);
    }
    figure.hidden = !small.matches && !visible;
    restartBlink();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      figure.hidden = !small.matches && !visible;
      restartBlink();
    }, {threshold:.08}).observe(hero);
  }

  window.addEventListener('pointermove', event => {
    if (!visible || !mouse.matches || reduced.matches || event.pointerType !== 'mouse') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      breath.style.setProperty('--nav-tilt-y', ((event.clientX / innerWidth - .5) * 6).toFixed(2) + 'deg');
      breath.style.setProperty('--nav-tilt-x', ((.5 - event.clientY / innerHeight) * 4).toFixed(2) + 'deg');
    });
  }, {passive:true});

  function resetTilt() {
    cancelAnimationFrame(frame);
    breath.style.removeProperty('--nav-tilt-y');
    breath.style.removeProperty('--nav-tilt-x');
  }

  const avatar = document.getElementById('bp-avatar');
  const avatarDialogue = document.getElementById('bp-avatar-dialogue');
  avatar?.addEventListener('click', () => {
    portrait.click();
    avatarDialogue.textContent = bubble.textContent;
    avatarDialogue.hidden = false;
  });

  portrait.addEventListener('click', () => {
    const text = messages[messageIndex];
    messageIndex = (messageIndex + 1) % messages.length;
    bubble.textContent = text;
    announcement.textContent = text;
    figure.classList.add('is-speaking');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      figure.classList.remove('is-speaking');
      announcement.textContent = '';
      if (avatarDialogue) avatarDialogue.hidden = true;
    }, 3000);
  });
  document.documentElement.addEventListener('pointerleave', resetTilt);
  document.addEventListener('visibilitychange', restartBlink);
  small.addEventListener('change', updatePlacement);
  reduced.addEventListener('change', () => {resetTilt();restartBlink();});
  updatePlacement();
})();
