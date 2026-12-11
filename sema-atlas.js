/* SEMA Unified Course Controller — Navigation, Directory Popover, Atelier Sync & Curtain */
(() => {
  const nav = document.getElementById('atlas-side-navigation');
  const trigger = document.querySelector('.atlas-drawer-trigger');
  const dir = nav ? nav.querySelector('details.atlas-rail-directory') : null;

  const ATTIRE_KEY = 'sema.ui.attireStage';
  const ATELIER_KEY = 'sema.ui.atelier.v1';

  const SCRIPT_ROOT = (() => {
    try {
      const cs = document.currentScript || document.querySelector('script[src*="sema-atlas.js"]');
      if (cs && cs.src) return new URL('./', cs.src).href;
    } catch {}
    return '../';
  })();

  const ATTIRE_MAP = {
    formal: { key: 'formal', label: 'I 正装', tag: 'STAGE I · 正装', rel: 'sema-atlas/home-scholar-e2.png' },
    strap: { key: 'strap', label: 'II 礼装', tag: 'STAGE II · 藏蓝鎏金', rel: 'sema-atlas/home-scholar-ark.png' },
    indigo: { key: 'indigo', label: 'III 靛金祭礼', tag: 'STAGE III · 靛金', rel: 'sema-atlas/navigator_idle.png' },
  };

  const BG_MAP = {
    'flat-editorial': { key: 'flat-editorial', label: '圣堂雾白纸基', rel: 'sema-atlas/home-flat-bg.jpg' },
    'storm-pier': { key: 'storm-pier', label: '海岸栈桥', rel: 'sema-atlas/home-ark-bg.jpg' },
    'daylight-arch': { key: 'daylight-arch', label: '白昼拱廊', rel: 'sema-atlas/home-coastal-arch.jpg' },
    'draft-mist': { key: 'draft-mist', label: '雾白制图稿', rel: 'sema-atlas/home-ark-bg.jpg' },
  };

  function readAtelier() {
    let attire = 'strap';
    let bg = 'flat-editorial';
    let poseMode = 'standard';
    try {
      const legacy = localStorage.getItem(ATTIRE_KEY);
      if (ATTIRE_MAP[legacy]) attire = legacy;
      const raw = JSON.parse(localStorage.getItem(ATELIER_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (BG_MAP[raw.bg]) bg = raw.bg;
        if (ATTIRE_MAP[raw.attire]) attire = raw.attire;
        if (['standard', 'resonate', 'reduce'].includes(raw.poseMode)) poseMode = raw.poseMode;
      }
    } catch {}
    const aCfg = ATTIRE_MAP[attire] || ATTIRE_MAP.strap;
    const bCfg = BG_MAP[bg] || BG_MAP['flat-editorial'];
    return {
      attire: aCfg.key,
      attireLabel: aCfg.label,
      attireTag: aCfg.tag,
      attireSrc: SCRIPT_ROOT + aCfg.rel,
      bg: bCfg.key,
      bgLabel: bCfg.label,
      bgSrc: SCRIPT_ROOT + bCfg.rel,
      poseMode,
    };
  }

  function writeAttire(nextAttire) {
    if (!ATTIRE_MAP[nextAttire]) return;
    const cur = readAtelier();
    const payload = { bg: cur.bg, attire: nextAttire, poseMode: cur.poseMode };
    try {
      localStorage.setItem(ATTIRE_KEY, nextAttire);
      localStorage.setItem(ATELIER_KEY, JSON.stringify(payload));
    } catch {}
    syncCourseAtelier();
  }

  /* Collapse static `open` directory menus in unified single-row top bar */
  if (dir) {
    dir.open = false;
    document.addEventListener('pointerdown', (event) => {
      if (dir.open && !dir.contains(event.target)) dir.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && dir.open) {
        dir.open = false;
        const summary = dir.querySelector('summary');
        if (summary) summary.focus();
      }
    });
  }

  /* Mobile course switcher toggle */
  if (trigger && nav) {
    const syncAria = (open) => {
      document.body.classList.toggle('atlas-drawer-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    };
    trigger.addEventListener('click', () => {
      syncAria(!document.body.classList.contains('atlas-drawer-open'));
    });
    document.addEventListener('pointerdown', (event) => {
      if (!document.body.classList.contains('atlas-drawer-open')) return;
      if (!nav.contains(event.target) && !trigger.contains(event.target)) syncAria(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && document.body.classList.contains('atlas-drawer-open')) {
        syncAria(false);
        trigger.focus();
      }
    });
  }

  /* Mount Fixed Backdrop + Navbar Switcher + Header/Chapter Companion Frame */
  let navAttireBtns = [];
  if (nav) {
    const sw = document.createElement('div');
    sw.className = 'atlas-nav-attire';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', '立绘服装快速切换');
    sw.innerHTML =
      '<button type="button" data-atlas-attire="formal">I 正装</button>' +
      '<button type="button" data-atlas-attire="strap">II 礼装</button>';
    const railLinks = nav.querySelector('.atlas-rail-links');
    if (railLinks) nav.insertBefore(sw, railLinks);
    else nav.appendChild(sw);
    navAttireBtns = [...sw.querySelectorAll('[data-atlas-attire]')];
    navAttireBtns.forEach((btn) => {
      btn.addEventListener('click', () => writeAttire(btn.dataset.atlasAttire));
    });
  }

  /* Full-page fixed background & margin portrait stage */
  let stageBackdrop = null;
  if (document.body) {
    stageBackdrop = document.createElement('div');
    stageBackdrop.className = 'atlas-stage-backdrop';
    stageBackdrop.setAttribute('aria-hidden', 'true');
    stageBackdrop.innerHTML =
      '<img class="atlas-stage-bg" alt="" decoding="async">' +
      '<div class="atlas-stage-portrait-wrap">' +
        '<img class="atlas-stage-portrait-echo" alt="" decoding="async">' +
        '<img class="atlas-stage-portrait" alt="" decoding="async">' +
      '</div>';
    document.body.insertBefore(stageBackdrop, document.body.firstChild);
  }

  /* Inline Hero Companion inside <header.atlas-title-frame> OR Chapter <article> */
  let bannerAttireBtns = [];
  const headerFrame = document.querySelector('header.atlas-title-frame');
  if (headerFrame) {
    headerFrame.classList.add('has-atelier-companion');
    const comp = document.createElement('div');
    comp.className = 'atlas-header-companion';
    comp.setAttribute('aria-hidden', 'true');
    comp.innerHTML =
      '<img class="atlas-companion-bg" alt="" decoding="async">' +
      '<img class="atlas-companion-sprite" alt="" decoding="async">' +
      '<span class="atlas-companion-tag"></span>';
    headerFrame.appendChild(comp);
  } else {
    const firstArticle = document.body.querySelector(':scope > article');
    const h2 = firstArticle ? firstArticle.querySelector(':scope > h2') : null;
    if (firstArticle && h2) {
      const banner = document.createElement('aside');
      banner.className = 'atlas-chapter-banner';
      banner.setAttribute('aria-label', '章节伴读立绘与场景同步');
      banner.innerHTML =
        '<div class="atlas-banner-info">' +
          '<div class="atlas-banner-eyebrow">SEMA // LATERANO COMPANION ARCHIVE</div>' +
          '<p class="atlas-banner-meta">当前同步：<strong data-banner-status></strong></p>' +
          '<div class="atlas-banner-controls" role="group" aria-label="章节内服装切换">' +
            '<button type="button" data-atlas-attire="formal">I 正装</button>' +
            '<button type="button" data-atlas-attire="strap">II 礼装 · 藏蓝鎏金</button>' +
          '</div>' +
        '</div>' +
        '<div class="atlas-banner-stage" aria-hidden="true">' +
          '<img class="atlas-companion-bg" alt="" decoding="async">' +
          '<img class="atlas-companion-sprite" alt="" decoding="async">' +
          '<span class="atlas-companion-tag"></span>' +
        '</div>';
      h2.insertAdjacentElement('afterend', banner);
      bannerAttireBtns = [...banner.querySelectorAll('[data-atlas-attire]')];
      bannerAttireBtns.forEach((btn) => {
        btn.addEventListener('click', () => writeAttire(btn.dataset.atlasAttire));
      });
    }
  }

  function syncCourseAtelier() {
    const st = readAtelier();
    if (document.documentElement) {
      document.documentElement.dataset.attire = st.attire;
      document.documentElement.dataset.bgTheme = st.bg;
    }
    if (document.body) {
      document.body.dataset.attire = st.attire;
      document.body.dataset.bgTheme = st.bg;
    }
    document.querySelectorAll('.atlas-stage-bg, .atlas-companion-bg').forEach((img) => {
      if (img.getAttribute('src') !== st.bgSrc) img.src = st.bgSrc;
    });
    document.querySelectorAll('.atlas-stage-portrait, .atlas-stage-portrait-echo, .atlas-companion-sprite').forEach((img) => {
      if (img.getAttribute('src') !== st.attireSrc) img.src = st.attireSrc;
    });
    document.querySelectorAll('.atlas-companion-tag').forEach((el) => {
      el.textContent = st.attireTag;
    });
    document.querySelectorAll('[data-banner-status]').forEach((el) => {
      el.textContent = `${st.attireLabel} · ${st.bgLabel}`;
    });
    [...navAttireBtns, ...bannerAttireBtns].forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.atlasAttire === st.attire));
    });
  }

  syncCourseAtelier();
  window.addEventListener('storage', syncCourseAtelier);
  window.addEventListener('pageshow', syncCourseAtelier);

  /* Mobile-game fixed viewport lock for non-textbook directory/hub portal pages */
  const hasDenseStudyMaterials = Boolean(
    document.querySelector('.revised-page, .hw-slide, .study-grid, .page-grid, .sema5110-pair, article.jump, .tutorial-sheet')
  );
  const isPortalHubPage = Boolean(
    headerFrame &&
    !hasDenseStudyMaterials &&
    document.querySelector('.atlas-lecture-grid, nav[aria-label="章节目录"], .study-links, .course-cards')
  );
  if (isPortalHubPage && document.body) {
    document.body.classList.add('atlas-hub-locked');
    const scroller = document.createElement('div');
    scroller.className = 'atlas-hub-scroll';
    const movable = [...document.body.children].filter((el) => {
      if (el === stageBackdrop || el === nav || el === trigger) return false;
      if (el.id === 'sema-top' || el.classList.contains('sema-mobile-nav') || el.classList.contains('atlas-ambient')) return false;
      if (el.tagName === 'SCRIPT') return false;
      return true;
    });
    if (movable.length) {
      document.body.appendChild(scroller);
      movable.forEach((el) => scroller.appendChild(el));
    }
  }

  /* Mist-Cobalt Transition Curtain with matched active attire silhouette */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      ) {
        return;
      }
      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || raw.startsWith('mailto:')) return;
      let dest;
      try {
        dest = new URL(link.href, location.href);
      } catch {
        return;
      }
      if (dest.origin !== location.origin) return;
      if (dest.pathname === location.pathname && dest.search === location.search && dest.hash) return;
      if (/\.(webp|png|jpe?g|pdf)$/i.test(dest.pathname)) return;

      const st = readAtelier();
      event.preventDefault();
      const curtain = document.createElement('div');
      curtain.setAttribute('aria-hidden', 'true');
      curtain.style.cssText =
        'position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;' +
        'background:radial-gradient(circle at 52% 48%,rgba(246,248,252,.98) 0%,rgba(225,234,248,.97) 100%);' +
        'border-left:4px solid #1E40AF;opacity:0;transform:translateX(4%);' +
        'transition:opacity 180ms cubic-bezier(.16,1,.3,1),transform 240ms cubic-bezier(.16,1,.3,1);';
      curtain.innerHTML =
        `<img src="${st.attireSrc}" alt="" style="position:absolute;left:50%;top:50%;width:min(42vw,480px);height:82vh;object-fit:contain;transform:translate(-44%,-46%);filter:brightness(0) invert(1) drop-shadow(0 0 4px #1E40AF);opacity:.9;">`;
      document.body.appendChild(curtain);
      requestAnimationFrame(() => {
        curtain.style.opacity = '1';
        curtain.style.transform = 'translateX(0)';
      });
      setTimeout(() => {
        location.href = dest.href;
      }, 220);
    });
  }
})();
