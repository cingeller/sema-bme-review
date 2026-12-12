/* SEMA Unified Course Controller — Navigation, Directory Popover, Atelier Sync & Curtain */
(() => {
  const nav = document.getElementById('atlas-side-navigation');
  const trigger = document.querySelector('.atlas-drawer-trigger');
  const dir = nav ? nav.querySelector('details.atlas-rail-directory') : null;

  const ATTIRE_KEY = 'sema.ui.attireStage';
  const ATELIER_KEY = 'sema.ui.atelier.v1';

  const SCRIPT_ROOT = (() => {
    try {
      const cs = document.currentScript || document.querySelector('script[src*="sema-atlas.js?v=16"]');
      if (cs && cs.src) return new URL('./', cs.src).href;
    } catch {}
    return '../';
  })();

  const ATTIRE_MAP = {
    formal: { key: 'formal', label: 'I 溯海长袍', tag: 'STAGE I · 溯海长袍', rel: 'sema-atlas/home-scholar-e2.png?v=9' },
    strap: { key: 'strap', label: 'II 碎影潮服', tag: 'STAGE II · 碎影潮服', rel: 'sema-atlas/home-scholar-ark.png?v=6' },
    indigo: { key: 'indigo', label: 'III 栖渊圣咏', tag: 'STAGE III · 栖渊圣咏', rel: 'sema-atlas/home-scholar-stage3.png?v=8' },
  };

  const BG_MAP = {
    'flat-editorial': { key: 'flat-editorial', label: '圣堂雾白纸基', rel: 'sema-atlas/home-flat-bg.jpg' },
  };

  function readAtelier() {
    let attire = 'strap';
    const bg = 'flat-editorial';
    let poseMode = 'standard';
    try {
      const legacy = localStorage.getItem(ATTIRE_KEY);
      if (ATTIRE_MAP[legacy]) attire = legacy;
      const raw = JSON.parse(localStorage.getItem(ATELIER_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (ATTIRE_MAP[raw.attire]) attire = raw.attire;
        if (['standard', 'resonate', 'reduce'].includes(raw.poseMode)) poseMode = raw.poseMode;
      }
    } catch {}
    const aCfg = ATTIRE_MAP[attire] || ATTIRE_MAP.strap;
    const bCfg = BG_MAP['flat-editorial'];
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

  /* Rewrite ALL course directory/back links cleanly to the unified course chapter map + split exam-sheets links */
  const unifiedCourseMapHref = `${SCRIPT_ROOT}map-6145.html?course=${currentCourse}`;
  const courseNumShort = currentCourse.replace('BME', '');
  document.querySelectorAll(
    '#atlas-side-navigation a, header.atlas-title-frame a, .exam-triage-index a, .sema-mobile-nav a, .chapter-back a, main > p > a, main > nav a, article > nav a, article > p > a'
  ).forEach((a) => {
    const rawHref = a.getAttribute('href') || '';
    let decodedHref = rawHref;
    try {
      decodedHref = decodeURIComponent(rawHref);
    } catch {}
    const txt = a.textContent.trim();
    if (/^(全部讲次|本课入口|返回本课入口|返回课程总览|返回.+目录|回.+目录|返回.+逐页复习|←?\s*八章目录|←?\s*逐页导航|课件逐页导航|回全课程|回课程目录|←?\s*BME\d+\s*目录)$/.test(txt)) {
      a.href = unifiedCourseMapHref;
      a.textContent = `‹ ${courseNumShort} 章节地图`;
      return;
    }
    if (decodedHref.includes('exam-sheets')) {
      const targetCourse = decodedHref.includes('6101') ? 'bme6101.html' : (decodedHref.includes('6111') ? 'bme6111.html' : (currentCourse === 'BME6101' ? 'bme6101.html' : 'bme6111.html'));
      a.href = `${SCRIPT_ROOT}exam-sheets/${targetCourse}`;
      return;
    }
    if (
      (decodedHref.includes('从这里开始.html') && !decodedHref.includes('#numerics')) ||
      decodedHref.includes('5110期末复习.html') ||
      decodedHref.includes('三份资料对照精讲.html') ||
      decodedHref.includes('5110课件逐页详解.html')
    ) {
      a.href = unifiedCourseMapHref;
      if (decodedHref.includes('#exam-triage')) {
        a.textContent = `‹ ${courseNumShort} 章节地图 / 速览`;
      } else if (/目录|入口|全课程|复习/.test(txt)) {
        a.textContent = `‹ ${courseNumShort} 章节地图`;
      }
    }
    if (a.closest('.study-jump-links') && txt.startsWith('✍')) {
      a.textContent = txt.replace(/^✍\s*/, '');
    }
  });

  /* Ensure every course subpage header always exposes a crisp primary button back to its course chapter map */
  document.querySelectorAll('header.atlas-title-frame').forEach((hdr) => {
    const homeRevLink = [...hdr.querySelectorAll('a')].find((x) => /SEMA\s*(复习)?首页/.test(x.textContent));
    if (homeRevLink && !hdr.querySelector('a[href*="map-6145.html"]')) {
      homeRevLink.href = unifiedCourseMapHref;
      homeRevLink.textContent = `‹ ${courseNumShort} 章节地图`;
    } else if (!hdr.querySelector('a[href*="map-6145.html"]')) {
      const backNav = hdr.querySelector('nav');
      if (backNav) {
        const mapLink = document.createElement('a');
        mapLink.href = unifiedCourseMapHref;
        mapLink.textContent = `‹ ${courseNumShort} 章节地图`;
        backNav.insertBefore(mapLink, backNav.firstChild);
      }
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

  /* Mount Fixed Saints' Travels Blue-Outlined Backdrop + Compact Navbar Avatar/Attire Switcher (no full standing character cards on chapter pages) */
  let navAttireBtns = [];
  if (nav) {
    const sw = document.createElement('div');
    sw.className = 'atlas-nav-attire';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', '全局服饰状态切换');
    sw.innerHTML =
      '<button type="button" data-atlas-attire="formal">I 溯海长袍</button>' +
      '<button type="button" data-atlas-attire="strap">II 碎影潮服</button>' +
      '<button type="button" data-atlas-attire="indigo">III 栖渊圣咏</button>';
    const railLinks = nav.querySelector('.atlas-rail-links');
    if (railLinks) nav.insertBefore(sw, railLinks);
    else nav.appendChild(sw);
    navAttireBtns = [...sw.querySelectorAll('[data-atlas-attire]')];
    navAttireBtns.forEach((btn) => {
      btn.addEventListener('click', () => writeAttire(btn.dataset.atlasAttire));
    });
  }

  let stageBackdrop = null;
  if (document.body) {
    stageBackdrop = document.createElement('div');
    stageBackdrop.className = 'atlas-stage-backdrop';
    stageBackdrop.setAttribute('aria-hidden', 'true');
    stageBackdrop.innerHTML = `<img class="atlas-stage-bg is-saints-girl" src="${SCRIPT_ROOT}sema-atlas/mat-saints-blue-girl.png" alt="" decoding="async">`;
    document.body.insertBefore(stageBackdrop, document.body.firstChild);
  }

  const headerFrame = document.querySelector('header.atlas-title-frame');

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
    document.querySelectorAll('.atlas-nav-avatar').forEach((img) => {
      if (img.getAttribute('src') !== st.attireSrc) img.src = st.attireSrc;
    });
    navAttireBtns.forEach((b) => {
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
