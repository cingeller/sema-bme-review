(function () {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 1360;

  const LAYER_URLS = {
    ribbonL: "sema-atlas/home-stage3-ribbon-l.png?v=3",
    ribbonR: "sema-atlas/home-stage3-ribbon-r.png?v=2",
    body: "sema-atlas/home-stage3-body.png?v=1",
  };

  function classifyBodyZone(rx, ry) {
    if (ry < 0.245) return "head";
    if (ry < 0.435) return "chest";
    if (ry < 0.585) return "waist";
    if (ry < 0.795) return "thighs";
    return "ankles";
  }

  const ZONE_META = {
    head: {
      hud: "SEMA // FLUSH · 潮红垂眸",
      duration: 4.5,
      holdEnd: 0.66,
      tint: "rgba(255, 146, 152, 0.30)",
      glowPos: [446, 232],
      glowR: 135,
    },
    chest: {
      hud: "SEMA // SLIME · 胶质勒出胸肌起伏",
      duration: 4.8,
      holdEnd: 0.68,
      tint: "rgba(255, 168, 148, 0.30)",
      glowPos: [522, 372],
      glowR: 190,
    },
    waist: {
      hud: "SEMA // COIL · 透明凝胶束腰滑落",
      duration: 4.6,
      holdEnd: 0.66,
      tint: "rgba(86, 224, 240, 0.28)",
      glowPos: [506, 525],
      glowR: 195,
    },
    thighs: {
      hud: "SEMA // BIND · 液膜贴合大腿内侧",
      duration: 4.6,
      holdEnd: 0.68,
      tint: "rgba(255, 150, 170, 0.30)",
      glowPos: [505, 765],
      glowR: 215,
    },
    ankles: {
      hud: "SEMA // TIDE · 纱浪微湿反光",
      duration: 4.2,
      holdEnd: 0.62,
      tint: "rgba(96, 212, 242, 0.26)",
      glowPos: [490, 1120],
      glowR: 190,
    },
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function intimacyHoldEnvelope(u, holdEnd) {
    if (u <= 0 || u >= 1) return 0;
    const attack = 0.17;
    if (u < attack) {
      const a = u / attack;
      return a * a * (3 - 2 * a);
    }
    if (u < holdEnd) {
      const h = (u - attack) / (holdEnd - attack);
      return 1.0 - 0.08 * h;
    }
    const tail = (u - holdEnd) / (1 - holdEnd);
    return 0.92 * (0.5 + 0.5 * Math.cos(tail * Math.PI));
  }

  // Create softly radially feathered offscreen pectoral patches directly from loaded body image
  // so localized pectoral bouncing ("胸肌抖动") blends with zero visible box borders!
  function buildFeatheredPatch(srcImg, cx, cy, rx, ry) {
    const pw = rx * 2 + 4;
    const ph = ry * 2 + 4;
    const c = document.createElement("canvas");
    c.width = pw;
    c.height = ph;
    const g = c.getContext("2d");
    const ox = pw / 2;
    const oy = ph / 2;
    g.drawImage(srcImg, cx - ox, cy - oy, pw, ph, 0, 0, pw, ph);
    g.globalCompositeOperation = "destination-in";
    const grad = g.createRadialGradient(ox, oy, rx * 0.28, ox, oy, Math.max(rx, ry));
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.62, "rgba(255,255,255,0.88)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, pw, ph);
    return { canvas: c, cx, cy, pw, ph };
  }

  function loadAllLayers() {
    const entries = Object.entries(LAYER_URLS);
    return Promise.all(
      entries.map(
        ([k, url]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve([k, img, true]);
            img.onerror = () => resolve([k, null, false]);
            img.src = url;
          })
      )
    ).then((res) => {
      if (!res.every((r) => r[2])) return null;
      const map = {};
      res.forEach(([k, img]) => {
        map[k] = img;
      });
      // Exact pixel-calibrated on 960x1360 open Stage III torso
      map.pecL = buildFeatheredPatch(map.body, 466, 376, 48, 42);
      map.pecR = buildFeatheredPatch(map.body, 580, 358, 44, 40);
      return map;
    });
  }

  function createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: 165 + Math.random() * 630,
        y: 120 + Math.random() * 1140,
        r: 2.0 + Math.random() * 3.8,
        vy: 10 + Math.random() * 18,
        vxPhase: Math.random() * Math.PI * 2,
        vxFreq: 0.45 + Math.random() * 0.65,
        alpha: 0.24 + Math.random() * 0.44,
        kind: i % 3,
      });
    }
    return motes;
  }

  function drawFourPointStar(ctx, x, y, radius, alpha, colorRgb) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.9);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.35, `rgba(${colorRgb}, 0.55)`);
    grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 252, 244, 0.92)";
    ctx.beginPath();
    const rLong = radius * 1.55;
    const rShort = radius * 0.22;
    ctx.moveTo(0, -rLong);
    ctx.lineTo(rShort, -rShort);
    ctx.lineTo(rLong, 0);
    ctx.lineTo(rShort, rShort);
    ctx.lineTo(0, rLong);
    ctx.lineTo(-rShort, rShort);
    ctx.lineTo(-rLong, 0);
    ctx.lineTo(-rShort, -rShort);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTexturedTri(ctx, img, u0, v0, u1, v1, u2, v2, x0, y0, x1, y1, x2, y2) {
    const du1 = u1 - u0;
    const dv1 = v1 - v0;
    const du2 = u2 - u0;
    const dv2 = v2 - v0;
    const det = du1 * dv2 - dv1 * du2;
    if (Math.abs(det) < 1e-4) return;

    const dx1 = x1 - x0;
    const dy1 = y1 - y0;
    const dx2 = x2 - x0;
    const dy2 = y2 - y0;
    const a = (dx1 * dv2 - dx2 * dv1) / det;
    const b = (dy1 * dv2 - dy2 * dv1) / det;
    const c = (dx2 * du1 - dx1 * du2) / det;
    const d = (dy2 * du1 - dy1 * du2) / det;
    const e = x0 - a * u0 - c * v0;
    const f = y0 - b * u0 - d * v0;

    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const ex = (px, py) => {
      const vx = px - cx;
      const vy = py - cy;
      const len = Math.hypot(vx, vy) || 1;
      return [px + (vx / len) * 0.9, py + (vy / len) * 0.9];
    };
    const [p0x, p0y] = ex(x0, y0);
    const [p1x, p1y] = ex(x1, y1);
    const [p2x, p2y] = ex(x2, y2);

    const suMin = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 4);
    const svMin = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 4);
    const suMax = Math.min(CANVAS_W, Math.ceil(Math.max(u0, u1, u2)) + 4);
    const svMax = Math.min(CANVAS_H, Math.ceil(Math.max(v0, v1, v2)) + 4);
    const sw = suMax - suMin;
    const sh = svMax - svMin;
    if (sw <= 0 || sh <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(img, suMin, svMin, sw, sh, suMin, svMin, sw, sh);
    ctx.restore();
  }

  function drawSilkMesh(ctx, img, us, vs, deformFn) {
    const rows = vs.length;
    const cols = us.length;
    const pts = new Array(rows);
    for (let r = 0; r < rows; r++) {
      pts[r] = new Array(cols);
      for (let c = 0; c < cols; c++) {
        pts[r][c] = deformFn(us[c], vs[r]);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const u0 = us[c];
        const u1 = us[c + 1];
        const v0 = vs[r];
        const v1 = vs[r + 1];
        const [x00, y00] = pts[r][c];
        const [x10, y10] = pts[r][c + 1];
        const [x01, y01] = pts[r + 1][c];
        const [x11, y11] = pts[r + 1][c + 1];
        drawTexturedTri(ctx, img, u0, v0, u1, v0, u0, v1, x00, y00, x10, y10, x01, y01);
        drawTexturedTri(ctx, img, u1, v0, u1, v1, u0, v1, x10, y10, x11, y11, x01, y01);
      }
    }
  }

  function createSpringBank(defaults) {
    const state = {};
    Object.keys(defaults).forEach((k) => {
      state[k] = { pos: defaults[k], vel: 0, target: defaults[k] };
    });
    return {
      setTarget(k, val) {
        if (state[k]) state[k].target = val;
      },
      step(dt, stiffness, damping) {
        Object.keys(state).forEach((k) => {
          const s = state[k];
          const force = (s.target - s.pos) * stiffness - s.vel * damping;
          s.vel += force * dt;
          s.pos += s.vel * dt;
        });
      },
      get(k) {
        return state[k].pos;
      },
      vel(k) {
        return state[k].vel;
      },
    };
  }

  // Dungeon-Meshi ("迷宫饭") anime translucent jelly-slime sheet renderer:
  // continuous bulbous cel-shaded slime wraps, darker inner meniscus folds, broad glossy highlights, melty drips & micro-bubbles
  function drawClosedCatmull(ctx, pts) {
    const n = pts.length;
    if (n < 3) return;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      if (i === 0) ctx.moveTo(p1[0], p1[1]);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2[0], p2[1]);
    }
    ctx.closePath();
  }

  function drawStrokeCatmull(ctx, pts) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 2) {
      ctx.lineTo(pts[1][0], pts[1][1]);
      return;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2[0], p2[1]);
    }
  }

  function drawJellySheet(ctx, pts, innerCurves, sheenCurves, bubbles, alpha) {
    if (alpha <= 0.02 || pts.length < 4) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1) Soft warm skin-indentation shadow underneath jelly pouch
    ctx.save();
    ctx.translate(1.5, 4.0);
    drawClosedCatmull(ctx, pts);
    ctx.fillStyle = "rgba(38, 66, 58, 0.24)";
    ctx.fill();
    ctx.restore();

    // 2) Main translucent emerald-mint-aqua jelly fill (skin, cross & studs show clearly through!)
    drawClosedCatmull(ctx, pts);
    let minY = Infinity;
    let maxY = -Infinity;
    pts.forEach((pt) => {
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
    });
    const jg = ctx.createLinearGradient(0, minY, 0, maxY);
    jg.addColorStop(0, "rgba(138, 242, 198, 0.34)");
    jg.addColorStop(0.55, "rgba(102, 224, 192, 0.42)");
    jg.addColorStop(1, "rgba(66, 186, 168, 0.48)");
    ctx.fillStyle = jg;
    ctx.fill();

    // Clean Dungeon-Meshi anime cel ink outline around jelly margin
    ctx.lineWidth = 1.75;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(38, 128, 114, 0.68)";
    ctx.stroke();

    // 3) Clip inside jelly to render internal 2-tone cel folds, broad white sheen & trapped bubbles
    ctx.save();
    drawClosedCatmull(ctx, pts);
    ctx.clip();

    // Internal thicker slime fold ribbons (darker translucent cel-shadow)
    if (innerCurves) {
      innerCurves.forEach((c) => {
        drawStrokeCatmull(ctx, c.pts);
        ctx.strokeStyle = "rgba(34, 144, 126, 0.36)";
        ctx.lineWidth = c.w || 6;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }

    // Crisp white-mint glossy cel specular ribbons ("水润反光条")
    if (sheenCurves) {
      sheenCurves.forEach((s) => {
        drawStrokeCatmull(ctx, s.pts);
        ctx.strokeStyle = "rgba(246, 255, 252, 0.86)";
        ctx.lineWidth = s.w || 3.4;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }

    // Tiny trapped air micro-bubbles inside clear gel
    if (bubbles) {
      bubbles.forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(235, 255, 250, 0.42)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });
    }
    ctx.restore();
    ctx.restore();
  }

  function scalePtsFromOrigin(pts, ox, oy, scale) {
    return pts.map(([x, y]) => [ox + (x - ox) * scale, oy + (y - oy) * scale]);
  }

  function drawNippleStud(ctx, cx, cy, dy, sy) {
    ctx.save();
    ctx.translate(cx, cy + dy);
    ctx.scale(1, sy);
    // Subtle dark-rose skin crease beneath barbell
    ctx.fillStyle = "rgba(110, 58, 48, 0.32)";
    ctx.beginPath();
    ctx.ellipse(0, 0.8, 5.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny champagne-gold barbell ring + glinting studs
    ctx.strokeStyle = "rgba(218, 192, 128, 0.92)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 1.5, 3.6, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = "#E8D39B";
    [-3.7, 3.7].forEach((bx) => {
      ctx.beginPath();
      ctx.arc(bx, 0, 1.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.arc(bx - 0.5, -0.5, 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E8D39B";
    });
    ctx.restore();
  }

  function mountInstance(opts) {
    const container = opts.container;
    const fallbackImg = opts.fallbackImg;
    if (!container) return null;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    canvas.className = "sema-live2d-canvas" + (opts.extraClass ? " " + opts.extraClass : "");
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    container.appendChild(canvas);

    const ctx = canvas.getContext("2d", { alpha: true });
    let layers = null;
    let layersPromise = null;
    let enabled = false;
    let rafId = 0;
    let lastTs = performance.now();
    let t = 0;

    let pointerX = 0;
    let pointerY = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let hoverEnergy = 0;
    let activeZone = null;
    let actionElapsed = 0;
    let actionDuration = 4.6;
    let quiverBoost = 0;
    let blinkTimer = 2.4;
    let slimeAppear = 0.06;
    let slimeTarget = 0.06;
    let slimeCreep = 0.2;

    const springs = createSpringBank({
      scale: 1,
      hipX: 0,
      hipY: 0,
      tiltDeg: 0,
      breathExtra: 0,
      silkGustL: -10,
      silkGustR: 10,
      blush: 0.30, // Subtle warm cheek blush at idle
      squeeze: 0.18,
      glowAlpha: 0,
      eyelidHalf: 0, // Zero extra lines over open eyes at idle!
    });

    const motes = createMotes(22);
    const windWisps = [];

    function spawnWindBurst(cx, cy, count, isWarm) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
        const spd = 42 + Math.random() * 90;
        windWisps.push({
          x: cx + (Math.random() - 0.5) * 75,
          y: cy + (Math.random() - 0.5) * 75,
          vx: Math.cos(ang) * spd - 12,
          vy: Math.sin(ang) * spd - 45,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.9,
          r: 2.5 + Math.random() * 4.5,
          warm: isWarm || i % 2 === 1,
        });
      }
      if (windWisps.length > 56) windWisps.splice(0, windWisps.length - 56);
    }

    function ensureLayers() {
      if (layers) return Promise.resolve(layers);
      if (!layersPromise) {
        layersPromise = loadAllLayers().then((res) => {
          layers = res;
          if (layers && enabled && !rafId) {
            lastTs = performance.now();
            rafId = requestAnimationFrame(renderFrame);
          }
          return layers;
        });
      }
      return layersPromise;
    }

    function setEnabled(flag) {
      const reduced = window.SEMA?.isReducedMotion ? window.SEMA.isReducedMotion() : false;
      const shouldEnable = Boolean(flag) && !reduced;
      if (shouldEnable === enabled) return;
      enabled = shouldEnable;
      container.classList.toggle("is-live2d-ready", enabled && Boolean(layers));
      if (enabled) {
        canvas.hidden = false;
        ensureLayers().then((res) => {
          if (!enabled || !res) return;
          container.classList.add("is-live2d-ready");
          if (fallbackImg) fallbackImg.classList.add("is-live2d-replaced");
          if (!rafId) {
            lastTs = performance.now();
            rafId = requestAnimationFrame(renderFrame);
          }
        });
      } else {
        canvas.hidden = true;
        container.classList.remove("is-live2d-ready");
        if (fallbackImg) fallbackImg.classList.remove("is-live2d-replaced");
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }
    }

    function triggerZone(zone, clientRelX, clientRelY) {
      const z = ZONE_META[zone] ? zone : "chest";
      activeZone = z;
      actionElapsed = 0;
      actionDuration = ZONE_META[z].duration;
      quiverBoost = z === "chest" ? 1.0 : z === "waist" || z === "thighs" ? 0.8 : 0.58;
      // Clicking makes translucent slime visibly creep & tighten slowly around pecs/body!
      slimeTarget = 1.0;
      const gp = ZONE_META[z].glowPos;
      const bx = typeof clientRelX === "number" ? clientRelX * CANVAS_W : gp[0];
      const by = typeof clientRelY === "number" ? clientRelY * CANVAS_H : gp[1];
      spawnWindBurst(bx, by, 14, z === "head" || z === "chest" || z === "thighs");
      if (!enabled) return ZONE_META[z];
      if (!rafId && layers) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
      return ZONE_META[z];
    }

    function setPointer(nx, ny, inside) {
      pointerX = clamp(nx, -1, 1);
      pointerY = clamp(ny, -1, 1);
      if (inside) hoverEnergy = Math.min(1, hoverEnergy + 0.14);
    }

    function updatePhysics(dt) {
      const slowBreath = Math.sin(t * 1.48);
      const breeze = Math.sin(t * 0.76);

      // Periodic natural eye blink
      blinkTimer -= dt;
      let blinkClose = 0;
      if (blinkTimer <= 0) {
        if (blinkTimer > -0.16) {
          blinkClose = Math.sin((-blinkTimer / 0.16) * Math.PI);
        } else {
          blinkTimer = 2.8 + Math.random() * 2.4;
        }
      }

      quiverBoost = Math.max(0, quiverBoost - dt * 0.58);

      let scale = 1.0 + smoothPy * -0.008;
      let hipX = smoothPx * 4.0;
      let hipY = (1 - slowBreath) * 2.2;
      let tiltDeg = smoothPx * 1.1 + breeze * 0.5;
      let breathExtra = 0;
      let silkGustL = -10 - breeze * 14 - hoverEnergy * 18;
      let silkGustR = 10 + breeze * 12 + hoverEnergy * 16;
      let blush = 0.28 + hoverEnergy * 0.16;
      let squeeze = 0.18 + Math.sin(t * 1.1) * 0.12 + hoverEnergy * 0.18;
      let glowAlpha = 0;
      let eyelidHalf = 0; // Keep open eyes crisp and clean at idle/hover!

      if (activeZone) {
        const meta = ZONE_META[activeZone];
        const u = clamp(actionElapsed / actionDuration, 0, 1);
        const env = intimacyHoldEnvelope(u, meta.holdEnd);
        glowAlpha = env;
        blush = Math.max(blush, 0.32 + env * 0.62);
        squeeze += env * 0.72;
        eyelidHalf = env * 0.26;

        if (activeZone === "head") {
          scale += env * 0.072;
          hipY += env * 16;
          tiltDeg += env * -2.6;
          breathExtra += env * 0.015;
          silkGustL += env * -26;
          silkGustR += env * 18;
        } else if (activeZone === "chest") {
          // Deep sensual chest arch + tight rib-tentacle squeeze triggering strong pec quiver
          tiltDeg += env * -3.2;
          hipX += env * -8;
          hipY += env * 8;
          breathExtra += env * 0.025;
          silkGustL += env * -32;
          silkGustR += env * 26;
        } else if (activeZone === "waist") {
          hipX += env * 18;
          hipY += env * 16;
          tiltDeg += env * -3.5;
          silkGustL += env * -48;
          silkGustR += env * 42;
        } else if (activeZone === "thighs") {
          hipY += env * 24;
          scale += env * 0.042;
          tiltDeg += env * 2.4;
          breathExtra += env * 0.018;
          silkGustL += env * -38;
          silkGustR += env * 34;
        } else if (activeZone === "ankles") {
          hipX += env * -12;
          hipY += env * 12;
          tiltDeg += env * -2.2;
          silkGustL += env * -30;
          silkGustR += env * 48;
        }
      }

      springs.setTarget("scale", scale);
      springs.setTarget("hipX", hipX);
      springs.setTarget("hipY", hipY);
      springs.setTarget("tiltDeg", tiltDeg);
      springs.setTarget("breathExtra", breathExtra);
      springs.setTarget("silkGustL", silkGustL);
      springs.setTarget("silkGustR", silkGustR);
      springs.setTarget("blush", blush);
      springs.setTarget("squeeze", squeeze);
      springs.setTarget("glowAlpha", glowAlpha);
      springs.setTarget("eyelidHalf", eyelidHalf);

      springs.step(dt, 34, 9.6);

      // Pectoral gentle breathing & quiver ("胸肌微微起伏") synced to slime squeeze
      const qb = quiverBoost;
      const pecJiggleL = qb > 0.02 ? Math.sin(t * 14.5) * (qb * 3.6) + Math.sin(t * 7.5) * (qb * 1.6) : 0;
      const pecJiggleR = qb > 0.02 ? Math.sin(t * 14.5 + 0.45) * (qb * 3.4) + Math.sin(t * 7.5 + 0.35) * (qb * 1.5) : 0;
      const pecBreathDy = -slowBreath * 2.4 - springs.get("breathExtra") * 52;
      const pecScaleY = 1 + slowBreath * 0.032 + qb * 0.042 * Math.cos(t * 14.5);

      return {
        breath: slowBreath,
        scale: springs.get("scale"),
        hipX: springs.get("hipX"),
        hipY: springs.get("hipY"),
        tiltDeg: springs.get("tiltDeg"),
        silkGustL: springs.get("silkGustL"),
        silkGustR: springs.get("silkGustR"),
        blush: springs.get("blush"),
        squeeze: springs.get("squeeze"),
        glowAlpha: springs.get("glowAlpha"),
        eyeShut: clamp(Math.max(springs.get("eyelidHalf"), blinkClose), 0, 1),
        pecL_dy: pecBreathDy + pecJiggleL,
        pecR_dy: pecBreathDy + pecJiggleR,
        pecScaleY,
        hipInertiaX: springs.vel("hipX") * 0.055,
      };
    }

    const RIB_L_US = [125, 220, 348];
    const RIB_L_VS = [270, 345, 425, 510, 600, 695, 795, 920];

    function drawSilkRibbonL(img, p) {
      drawSilkMesh(ctx, img, RIB_L_US, RIB_L_VS, (u, v) => {
        const dist = clamp((v - 270) / 640, 0, 1.15);
        const arc = Math.pow(dist, 1.55);
        const sway = Math.sin(t * 0.85 - dist * 1.45) * (8 + Math.abs(p.silkGustL) * 0.16);
        const dx = (p.silkGustL - p.hipInertiaX) * arc + sway * dist;
        const dy = -Math.abs(p.silkGustL) * 0.24 * arc;
        return [u + dx, v + dy];
      });
    }

    const RIB_R_US = [655, 735, 815];
    const RIB_R_VS = [775, 845, 915, 985, 1055, 1125];

    function drawSilkRibbonR(img, p) {
      drawSilkMesh(ctx, img, RIB_R_US, RIB_R_VS, (u, v) => {
        const dist = clamp((v - 775) / 340, 0, 1.15);
        const arc = Math.pow(dist, 1.5);
        const sway = Math.sin(t * 0.78 - dist * 1.3 + 0.7) * (6 + Math.abs(p.silkGustR) * 0.15);
        const dx = (p.silkGustR - p.hipInertiaX * 0.8) * arc + sway * dist;
        const dy = -Math.abs(p.silkGustR) * 0.22 * arc;
        return [u + dx, v + dy];
      });
    }

    function drawBlushAndEyes(p) {
      // 1) Heavy Flushed Cheeks, Nose Bridge & Collarbone ("脸色潮红")
      if (p.blush > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        const drawFlushOval = (cx, cy, rx, ry, rotDeg, a) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((rotDeg * Math.PI) / 180);
          ctx.scale(1, ry / rx);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          g.addColorStop(0, `rgba(232, 84, 92, ${a})`);
          g.addColorStop(0.55, `rgba(224, 96, 102, ${a * 0.55})`);
          g.addColorStop(1, "rgba(224, 96, 102, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        const aCheek = clamp(p.blush * 0.58, 0, 0.65);
        // Pixel-calibrated exact cheek & nose bridge coords: left (398,250), right (452,234), nose (424,240)
        drawFlushOval(398, 250, 14, 8, -16, aCheek);
        drawFlushOval(452, 234, 16, 9, -15, aCheek);
        drawFlushOval(424, 241, 12, 6, -15, aCheek * 0.55);
        // Subtle collarbone & pectoral top flush
        drawFlushOval(488, 304, 38, 16, -6, aCheek * 0.52);
        drawFlushOval(470, 368, 36, 22, 0, aCheek * 0.42);
        drawFlushOval(566, 356, 36, 22, 0, aCheek * 0.42);
        ctx.restore();
      }
    }

    function drawTentaclesBack(p) {
      if (slimeAppear <= 0.05) return;
      const g = smoothstep(0.06, 0.82, slimeAppear);
      const wb = Math.sin(t * 2.1) * 3.5;
      // Soft translucent jelly pouch pooling behind lifted elbow/bicep (`00:05` dripping silhouette)
      const armBackRaw = [
        [270, 294],
        [314, 304],
        [328, 336 + wb],
        [296, 368 + wb * 1.2],
        [284, 396 + Math.sin(t * 1.7) * 5],
        [272, 355],
        [258, 326],
      ];
      drawJellySheet(
        ctx,
        scalePtsFromOrigin(armBackRaw, 290, 320, g),
        [{ pts: [[274, 324], [296, 338], [286, 380]], w: 5 }],
        [{ pts: [[272, 306], [268, 328]], w: 2.8 }],
        [[286, 324, 2.2], [292, 352, 1.8]],
        slimeAppear * 0.86
      );
    }

    function drawTentaclesFront(p) {
      if (slimeAppear <= 0.04) return;
      const sq = p.squeeze;
      const gChest = smoothstep(0.04, 0.74, slimeAppear);
      const gLower = smoothstep(0.24, 1.0, slimeAppear);
      const dyL = p.pecL_dy * 0.65 - sq * 3.5;
      const dyR = p.pecR_dy * 0.65 - sq * 3.5;
      const wobble = Math.sin(t * 1.9) * 3.2;
      const dripSwing = Math.sin(t * 1.45) * 4.5;

      // 1) Raised Arm Wrapping Jelly + Hanging Stretched Drip (Dungeon-Meshi melty silhouette!)
      const armWrapRaw = [
        [264, 318],
        [292, 306],
        [324, 322],
        [330, 344 + wobble * 0.5],
        [306, 346],
        [298, 386 + dripSwing],
        [288, 348],
        [266, 336],
      ];
      drawJellySheet(
        ctx,
        scalePtsFromOrigin(armWrapRaw, 295, 325, gChest),
        [{ pts: [[274, 328], [300, 334], [320, 336]], w: 4.5 }],
        [{ pts: [[272, 316], [296, 312], [316, 324]], w: 3.0 }],
        [[282, 325, 2.1], [296, 358, 1.6]],
        slimeAppear * 0.94
      );

      // 2) Under-Pec Melty Translucent Jelly Pouch ("像迷宫饭粘稠透明果冻紧贴并勒出胸肌")
      // Cups under BOTH pecs thickly with undulating sagging belly + 3 stretched hanging tongues, leaving nipple studs clear!
      const underPecRaw = [
        [404, 392 + dyL * 0.5],
        [446, 398 + dyL * 0.8],
        [490, 396 + dyL * 0.8],
        [522, 384 + dyL * 0.5],
        [562, 388 + dyR * 0.7],
        [598, 368 + dyR * 0.5],
        [608, 386 + dyR * 0.5],
        [588, 404 + dyR * 0.8],
        [564, 428 + dyR * 0.9 + dripSwing * 0.7],
        [554, 408 + dyR * 0.8],
        [524, 412 + dyL * 0.7],
        [492, 424 + dyL * 0.9],
        [462, 452 + dyL + dripSwing],
        [448, 426 + dyL * 0.9],
        [414, 416 + dyL * 0.7],
      ];
      drawJellySheet(
        ctx,
        scalePtsFromOrigin(underPecRaw, 505, 402, gChest),
        [
          { pts: [[418, 408 + dyL * 0.7], [462, 420 + dyL * 0.9], [504, 410 + dyL * 0.7]], w: 6.5 },
          { pts: [[536, 404 + dyR * 0.7], [574, 398 + dyR * 0.7], [596, 382 + dyR * 0.5]], w: 5.5 },
        ],
        [
          { pts: [[422, 398 + dyL * 0.6], [460, 406 + dyL * 0.8], [494, 404 + dyL * 0.8]], w: 3.4 },
          { pts: [[542, 394 + dyR * 0.7], [576, 384 + dyR * 0.6]], w: 3.0 },
          { pts: [[456, 424 + dyL * 0.9], [460, 444 + dyL + dripSwing * 0.8]], w: 2.2 },
        ],
        [
          [442, 409 + dyL, 2.5],
          [480, 412 + dyL, 1.9],
          [568, 398 + dyR, 2.3],
          [458, 434 + dyL, 1.7],
        ],
        slimeAppear * 0.96
      );

      // Shoulder & Collarbone Dripping Jelly Veil (bridges down subtly beside sternum without obscuring studs)
      const collarRaw = [
        [430, 336 + dyL * 0.3],
        [488, 344 + dyL * 0.4],
        [548, 332 + dyR * 0.3],
        [594, 334 + dyR * 0.3],
        [602, 352 + wobble * 0.4],
        [554, 354 + dyR * 0.3],
        [522, 374 + Math.sin(t * 1.6) * 3],
        [506, 356],
        [446, 354 + dyL * 0.3],
      ];
      drawJellySheet(
        ctx,
        scalePtsFromOrigin(collarRaw, 515, 346, gChest),
        [{ pts: [[452, 348], [512, 352], [576, 342]], w: 4.5 }],
        [{ pts: [[442, 341], [488, 346], [566, 338]], w: 2.6 }],
        [[466, 347, 1.8], [560, 344, 2.1]],
        slimeAppear * 0.90
      );

      // 3) Waist & Hip Oblique Melted Jelly Sheet (zero groin exposure!)
      if (gLower > 0.04) {
        const waistRaw = [
          [408, 488],
          [474, 496 - sq * 2],
          [546, 488 - sq * 2],
          [602, 472],
          [606, 498],
          [562, 520 - sq * 2 + dripSwing * 0.5],
          [522, 514 - sq * 2],
          [490, 542 - sq * 2 + dripSwing * 0.8],
          [472, 516 - sq * 2],
          [416, 512],
        ];
        drawJellySheet(
          ctx,
          scalePtsFromOrigin(waistRaw, 505, 502, gLower),
          [{ pts: [[428, 504], [492, 512 - sq * 2], [578, 496]], w: 6 }],
          [
            { pts: [[432, 494], [490, 502 - sq * 2], [568, 488]], w: 3.2 },
            { pts: [[482, 516 - sq * 2], [487, 534 - sq * 2 + dripSwing * 0.6]], w: 2.0 },
          ],
          [[452, 504, 2.2], [528, 502, 2.0], [574, 494, 1.8]],
          slimeAppear * 0.92
        );
      }

      // 4) Parted Thigh Bulging Translucent Jelly Pouches (left + right thigh, melty rounded drips)
      if (gLower > 0.08) {
        const thighLRaw = [
          [402, 756],
          [442, 766],
          [480, 758],
          [482, 782 + wobble * 0.4],
          [454, 808 + dripSwing * 0.8],
          [440, 788],
          [404, 782],
        ];
        drawJellySheet(
          ctx,
          scalePtsFromOrigin(thighLRaw, 444, 774, gLower),
          [{ pts: [[414, 774], [450, 784], [472, 774]], w: 5 }],
          [{ pts: [[416, 763], [452, 770]], w: 3.0 }],
          [[434, 774, 2.1], [462, 776, 1.7]],
          slimeAppear * 0.94
        );

        const thighRRaw = [
          [526, 754],
          [568, 762],
          [614, 742],
          [618, 764 + wobble * 0.4],
          [578, 784],
          [570, 810 + dripSwing * 0.7],
          [556, 782],
          [524, 774],
        ];
        drawJellySheet(
          ctx,
          scalePtsFromOrigin(thighRRaw, 570, 768, gLower),
          [{ pts: [[538, 770], [576, 774], [608, 756]], w: 5 }],
          [{ pts: [[542, 760], [588, 756]], w: 3.0 }],
          [[558, 768, 2.0], [592, 760, 2.2]],
          slimeAppear * 0.94
        );
      }
    }

    function drawSensualEffects(dt, p) {
      if (p.glowAlpha > 0.02 && activeZone && ZONE_META[activeZone]) {
        const meta = ZONE_META[activeZone];
        const [gx, gy] = meta.glowPos;
        const r = meta.glowR * (0.95 + 0.08 * Math.sin(t * 2.2));
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = p.glowAlpha * 0.85;
        const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, r);
        g.addColorStop(0, meta.tint);
        g.addColorStop(0.55, "rgba(186, 208, 255, 0.14)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const glintBase = 0.34 + 0.28 * Math.sin(t * 2.1) + p.glowAlpha * 0.42;
      drawFourPointStar(ctx, 485, 304, 8.0, glintBase * 0.78, "212, 184, 120");
      drawFourPointStar(ctx, 526, 398, 12.0, glintBase, "255, 218, 150");
      drawFourPointStar(ctx, 648, 766, 9.5, glintBase * 0.85, "150, 198, 255");

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.vy * (1 + hoverEnergy * 0.35 + p.glowAlpha * 0.45) * dt;
        const driftX = Math.sin(t * m.vxFreq + m.vxPhase) * 14;
        if (m.y < 75) {
          m.y = 1255;
          m.x = 180 + Math.random() * 600;
        }
        const mx = m.x + driftX;
        const fadeEdge = smoothstep(75, 220, m.y) * smoothstep(1290, 1100, m.y);
        ctx.globalAlpha = m.alpha * fadeEdge * (0.75 + p.glowAlpha * 0.45);
        ctx.fillStyle =
          m.kind === 1
            ? "rgba(255, 224, 160, 0.9)"
            : m.kind === 2
            ? "rgba(255, 168, 182, 0.88)"
            : "rgba(116, 222, 236, 0.88)";
        ctx.save();
        ctx.translate(mx, m.y);
        ctx.rotate(Math.PI / 4 + t * 0.3);
        ctx.fillRect(-m.r * 0.5, -m.r * 0.5, m.r, m.r);
        ctx.restore();
      }

      for (let i = windWisps.length - 1; i >= 0; i--) {
        const w = windWisps[i];
        w.life += dt;
        if (w.life >= w.maxLife) {
          windWisps.splice(i, 1);
          continue;
        }
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.vy -= 18 * dt;
        const prog = w.life / w.maxLife;
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.82;
        ctx.fillStyle = w.warm ? "rgba(255, 198, 178, 0.95)" : "rgba(120, 228, 240, 0.95)";
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r * (1 - prog * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function renderFrame(now) {
      if (!enabled || !layers) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      t += dt;

      smoothPx += (pointerX - smoothPx) * Math.min(1, dt * 4.5);
      smoothPy += (pointerY - smoothPy) * Math.min(1, dt * 4.5);
      hoverEnergy = Math.max(0, hoverEnergy - dt * 0.38);
      // Smooth gradual slime creep on click (~1.4s ease in)
      slimeAppear += (slimeTarget - slimeAppear) * Math.min(1, dt * 1.45);
      if (activeZone) {
        actionElapsed += dt;
        if (actionElapsed >= actionDuration) {
          activeZone = null;
          actionElapsed = 0;
        }
      }

      const p = updatePhysics(dt);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      // Grounded contrapposto sway + zoom anchored smoothly near feet (480, 1230)
      ctx.translate(480 + p.hipX, 1230 + p.hipY);
      ctx.scale(p.scale, p.scale);
      ctx.rotate((p.tiltDeg * Math.PI) / 180);
      ctx.translate(-480, -1230);

      // 1) Floating Left & Right Silk Ribbons (zero torso cuts!)
      drawSilkRibbonL(layers.ribbonL, p);
      drawSilkRibbonR(layers.ribbonR, p);

      // 2) Tentacles Behind Body
      drawTentaclesBack(p);

      // 3) Completely Unbroken Open-Legged Body + Train
      ctx.drawImage(layers.body, 0, 0);

      // 4) Localized Pectoral Muscle Quiver + Synced Nipple Barbells ("胸肌微微起伏还有乳钉")
      const drawPecQuiver = (pec, dy, sy) => {
        ctx.save();
        ctx.translate(pec.cx, pec.cy + dy);
        ctx.scale(1, sy);
        ctx.drawImage(pec.canvas, -pec.pw / 2, -pec.ph / 2);
        ctx.restore();
      };
      drawPecQuiver(layers.pecL, p.pecL_dy, p.pecScaleY);
      drawPecQuiver(layers.pecR, p.pecR_dy, p.pecScaleY);
      drawNippleStud(ctx, 466, 376, p.pecL_dy, p.pecScaleY);
      drawNippleStud(ctx, 580, 358, p.pecR_dy, p.pecScaleY);

      // 5) Cheek/Collarbone Blush ("脸色潮红") & Anime Eyelids / Blinking
      drawBlushAndEyes(p);

      // 6) Slow-Creeping Translucent Viscous Slime Contouring Pecs, Waist & Thighs
      drawTentaclesFront(p);

      // 7) Glows, Starlights & Floating Particles
      drawSensualEffects(dt, p);
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    }

    return {
      canvas,
      setEnabled,
      triggerZone,
      setPointer,
      classifyBodyZone,
      getActiveZone: () => activeZone,
    };
  }

  window.SEMA = window.SEMA || {};
  window.SEMA.Live2D = {
    mount: mountInstance,
    classifyBodyZone,
    ZONE_META,
  };
})();
