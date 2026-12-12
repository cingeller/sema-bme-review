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
    formal: { key: 'formal', label: 'I 正装', tag: 'STAGE I · 正装', rel: 'sema-atlas/home-scholar-e2.png?v=3' },
    strap: { key: 'strap', label: 'II 礼装', tag: 'STAGE II · 藏蓝鎏金', rel: 'sema-atlas/home-scholar-ark.png?v=3' },
    indigo: { key: 'indigo', label: 'III 圣袍', tag: 'STAGE III · 圣袍', rel: 'sema-atlas/home-scholar-stage3.png?v=1' },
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

  /* Unify cross-course navigation -> single horizontal map per subject, removing legacy duplicate hubs */
  const rawCourseCode = (nav?.querySelector('.atlas-course-code')?.textContent || '').trim();
  const pathUpper = decodeURIComponent(location.pathname).toUpperCase();
  const currentCourse =
    /BME\d{4}/.test(rawCourseCode)
      ? rawCourseCode.match(/BME\d{4}/)[0]
      : (['BME6145', 'BME6111', 'BME6101', 'BME6123', 'BME5110'].find((c) => pathUpper.includes(c) || pathUpper.includes('/' + c.slice(3) + '/')) || 'BME6145');

  const COURSE_SHORT_TO_CODE = {
    '6123': 'BME6123',
    '6145': 'BME6145',
    '6111': 'BME6111',
    '6101': 'BME6101',
    '5110': 'BME5110',
  };

  if (nav) {
    nav.querySelectorAll('.atlas-rail-links a').forEach((a) => {
      const codeNum = (a.querySelector('small')?.textContent || a.textContent || '').match(/\d{4}/)?.[0];
      const fullCode = COURSE_SHORT_TO_CODE[codeNum];
      if (!fullCode) return;
      a.href = `${SCRIPT_ROOT}map-6145.html?course=${fullCode}`;
      if (fullCode === currentCourse) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });

    const homeAnchor = nav.querySelector('a[href$="index.html"]:not(.atlas-rail-brand)');
    if (homeAnchor && !nav.querySelector('.atlas-avatar-chip')) {
      const avatarChip = document.createElement('a');
      avatarChip.className = 'atlas-avatar-chip';
      avatarChip.href = `${SCRIPT_ROOT}index.html`;
      avatarChip.title = 'SEMA // 众生行记主页';
      avatarChip.setAttribute('aria-label', 'SEMA 首页');
      avatarChip.innerHTML = '<img class="atlas-nav-avatar" alt="" decoding="async">';
      homeAnchor.insertAdjacentElement('beforebegin', avatarChip);
    }
    if (homeAnchor && !nav.querySelector('.atlas-nav-map-btn')) {
      const mapBtn = document.createElement('a');
      mapBtn.className = 'atlas-nav-map-btn';
      mapBtn.href = `${SCRIPT_ROOT}map-6145.html?course=${currentCourse}`;
      mapBtn.textContent = `‹ ${currentCourse.replace('BME', '')} 章节地图`;
      homeAnchor.insertAdjacentElement('afterend', mapBtn);
    }

    const mobileDir = nav.querySelector('a.atlas-mobile-directory');
    if (mobileDir) {
      mobileDir.href = `${SCRIPT_ROOT}map-6145.html?course=${currentCourse}`;
      mobileDir.textContent = '章节地图';
    }
  }

  /* Rewrite remaining legacy back-links ("从这里开始.html", "三份资料对照精讲.html", "5110课件逐页详解.html") to unified map */
  const unifiedCourseMapHref = `${SCRIPT_ROOT}map-6145.html?course=${currentCourse}`;
  document.querySelectorAll(
    'header.atlas-title-frame > a, .exam-triage-index a, .sema-mobile-nav a, .chapter-back a, header.atlas-title-frame nav a'
  ).forEach((a) => {
    const rawHref = a.getAttribute('href') || '';
    let decodedHref = rawHref;
    try {
      decodedHref = decodeURIComponent(rawHref);
    } catch {}
    const txt = a.textContent.trim();
    if (/^(全部讲次|本课入口|返回本课入口|返回课程总览|返回.+目录|回.+目录|返回.+逐页复习|←?\s*八章目录|←?\s*逐页导航|课件逐页导航)$/.test(txt)) {
      a.href = unifiedCourseMapHref;
      a.textContent = `‹ ${currentCourse.replace('BME', '')} 章节地图`;
      return;
    }
    if (
      (decodedHref.includes('从这里开始.html') && !decodedHref.includes('#numerics')) ||
      decodedHref.includes('三份资料对照精讲.html') ||
      decodedHref.includes('5110课件逐页详解.html')
    ) {
      a.href = unifiedCourseMapHref;
      if (decodedHref.includes('#exam-triage')) {
        a.textContent = `‹ ${currentCourse.replace('BME', '')} 章节地图 / 速览`;
      }
    }
    if (a.closest('.study-jump-links') && txt.startsWith('✍')) {
      a.textContent = txt.replace(/^✍\s*/, '');
    }
  });

  /* If opened via old legacy monolithic 6145 page, clarify consolidation and offer 1-click return to unified map */
  if (pathUpper.includes('/6145/') && pathUpper.includes('从这里开始.HTML')) {
    const firstHeader = document.querySelector('header.atlas-title-frame, .study6145-body > header');
    if (firstHeader && !document.querySelector('.atlas-legacy-notice')) {
      const notice = document.createElement('aside');
      notice.className = 'atlas-legacy-notice';
      notice.innerHTML =
        '<p><strong>SEMA // 入口统一说明：</strong>本页为早期 139 页合集旧版入口（CH01–CH08 正文与本章精讲完全相同）。日常复习请统一从「6145 章节地图」进入；本页仅保留「数值核算表 (#numerics)」作对照跳转。</p>' +
        '<div class="atlas-legacy-notice-actions">' +
          `<a class="is-primary" href="${SCRIPT_ROOT}map-6145.html?course=BME6145">← 返回 BME6145 章节地图</a>` +
          '<a href="#numerics">直达数值核算表</a>' +
          `<a href="${SCRIPT_ROOT}6145/%E9%80%90%E5%8F%A5%E8%AF%BB%E5%8E%9F%E8%AF%BE/%E7%85%A7%E7%89%87.html">98 张课堂照片</a>` +
        '</div>';
      firstHeader.insertAdjacentElement('beforebegin', notice);
    }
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
    document.querySelectorAll('.atlas-stage-portrait, .atlas-stage-portrait-echo, .atlas-companion-sprite, .atlas-nav-avatar').forEach((img) => {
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
      if (!document.getElementById('sema-atlas-transit-style')) {
        const stStyle = document.createElement('style');
        stStyle.id = 'sema-atlas-transit-style';
        stStyle.textContent = `
          @keyframes atlasBirdDash{0%{transform:translate3d(-240px,150px,0) rotate(-14deg) scale(.8);opacity:0}25%{opacity:1}100%{transform:translate3d(40px,-25px,0) rotate(2deg) scale(1.06);opacity:1}}
          @keyframes atlasSlashIn{0%{stroke-dashoffset:480;opacity:0}100%{stroke-dashoffset:0;opacity:.65}}
        `;
        document.head.appendChild(stStyle);
      }
      const curtain = document.createElement('div');
      curtain.setAttribute('aria-hidden', 'true');
      curtain.style.cssText =
        'position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;' +
        'background:radial-gradient(circle at 52% 48%,rgba(248,249,252,.985) 0%,rgba(232,237,245,.975) 100%);' +
        'border-left:2px solid #5C7496;opacity:0;transform:translateX(3%);' +
        'transition:opacity 180ms cubic-bezier(.16,1,.3,1),transform 260ms cubic-bezier(.16,1,.3,1);';
      curtain.innerHTML =
        `<img src="${st.attireSrc}" alt="" style="position:absolute;left:50%;top:50%;width:min(42vw,480px);height:82vh;object-fit:contain;transform:translate(-44%,-46%);filter:brightness(0) invert(1) drop-shadow(.95px 0 0 #5C7496) drop-shadow(-.95px 0 0 #5C7496) drop-shadow(0 .95px 0 #5C7496) drop-shadow(0 -.95px 0 #5C7496);opacity:.96;">` +
        `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;" fill="none">` +
          `<circle cx="800" cy="450" r="290" stroke="#5C7496" stroke-width="1" stroke-dasharray="10 6" opacity=".48"/>` +
          `<circle cx="800" cy="450" r="196" stroke="#B9A372" stroke-width="1" opacity=".55"/>` +
          `<path d="M80 760 Q520 490 1220 170" stroke="#334155" stroke-width="1.5" style="stroke-dasharray:480;animation:atlasSlashIn .36s cubic-bezier(.16,1,.3,1) forwards"/>` +
          `<g style="animation:atlasBirdDash .38s cubic-bezier(.14,.92,.22,1) both"><path d="M290 610c14-14 34-16 50-8-12 10-16 20-16 32 30 14 60 34 76 62-36-7-66-24-88-46-12 24-34 45-62 56 2-21 10-40 20-58-24 12-50 18-78 12 26-20 46-44 58-72-20-2-40 0-60 8 28-24 62-30 92-18 5 11 9 22 10 32Z" fill="#1C2330"/></g>` +
          `<g style="animation:atlasBirdDash .38s cubic-bezier(.14,.92,.22,1) 30ms both"><path d="M980 265c9-7 21-8 31-3-8 6-12 13-13 21 18 13 38 30 48 52-24-7-44-21-58-38-11 16-26 30-45 38 2-15 8-28 16-40-20 7-42 9-64 4 21-14 38-31 50-51-15-4-30-6-45-3 22-14 48-17 70-7 4 9 7 18 10 27Z" fill="#FFFFFF" stroke="#5C7496" stroke-width="1.6"/></g>` +
        `</svg>`;
      document.body.appendChild(curtain);
      requestAnimationFrame(() => {
        curtain.style.opacity = '1';
        curtain.style.transform = 'translateX(0)';
      });
      setTimeout(() => {
        location.href = dest.href;
      }, 280);
    });
  }
})();
