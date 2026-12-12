(function () {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 1360;

  const LAYER_URLS = {
    ribbonL: "sema-atlas/home-stage3-ribbon-l.png?v=3",
    ribbonR: "sema-atlas/home-stage3-ribbon-r.png?v=2",
    body: "sema-atlas/home-stage3-body.png?v=2",
    armR: "sema-atlas/home-stage3-arm-r.png?v=1",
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

  // Ultra-clear sticky glue-like transparent slime ("像胶水一样，透明质地，黏黏糊糊"):
  // 90% crystal-clear interior so warm bronze skin shines cleanly through, with warm skin-contact refraction shadows,
  // glossy white liquid-glass rims, dense stretched glue strands ("拉丝"), and sagging gravity drips!
  function drawJellySheet(ctx, pts, innerCurves, sheenCurves, bubbles, alpha) {
    if (alpha <= 0.02 || pts.length < 4) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1) Warm skin-contact refraction shadow underneath clear glue (gives 3D thick viscous depth without greying skin!)
    ctx.save();
    ctx.translate(1.2, 3.6);
    drawClosedCatmull(ctx, pts);
    ctx.fillStyle = "rgba(74, 34, 22, 0.22)";
    ctx.fill();
    ctx.restore();

    // 2) Crystal-clear glue interior (preserves warm skin tone!) with glossy glass-wet edge
    ctx.save();
    ctx.shadowColor = "rgba(218, 248, 255, 0.42)";
    ctx.shadowBlur = 7;
    drawClosedCatmull(ctx, pts);
    let minY = Infinity;
    let maxY = -Infinity;
    pts.forEach((pt) => {
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
    });
    const jg = ctx.createLinearGradient(0, minY, 0, maxY);
    jg.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    jg.addColorStop(0.55, "rgba(220, 246, 255, 0.14)");
    jg.addColorStop(1, "rgba(182, 232, 252, 0.20)");
    ctx.fillStyle = jg;
    ctx.fill();

    // Bright glass-liquid meniscus rim (clear glue surface tension!)
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(240, 252, 255, 0.62)";
    ctx.stroke();
    ctx.restore();

    // 3) Clip inside glue body for glossy wet refraction streaks, bright liquid shine & tiny clear bubbles
    ctx.save();
    drawClosedCatmull(ctx, pts);
    ctx.clip();

    if (innerCurves) {
      innerCurves.forEach((c) => {
        drawStrokeCatmull(ctx, c.pts);
        ctx.strokeStyle = "rgba(88, 52, 42, 0.16)";
        ctx.lineWidth = c.w || 5.5;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }

    if (sheenCurves) {
      sheenCurves.forEach((s) => {
        drawStrokeCatmull(ctx, s.pts);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = s.w || 3.0;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }

    if (bubbles) {
      bubbles.forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });
    }
    ctx.restore();
    ctx.restore();
  }

  // Concave stretched transparent glue filament ("粘稠拉丝") connecting puddles across skin curves!
  function drawStickyGlueStrand(ctx, x1, y1, r1, x2, y2, r2, sag, alpha) {
    if (alpha <= 0.02) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;
    const nx = -dy / len;
    const ny = dx / len;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 + sag;
    const waist = Math.max(1.0, Math.min(r1, r2) * 0.26);

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
      ctx.quadraticCurveTo(mx + nx * waist, my + ny * waist, x2 + nx * r2, y2 + ny * r2);
      ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
      ctx.quadraticCurveTo(mx - nx * waist, my - ny * waist, x1 - nx * r1, y1 - ny * r1);
      ctx.closePath();
    };

    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft warm skin shadow underneath stretched glue web
    ctx.save();
    ctx.translate(0.8, 2.2);
    trace();
    ctx.fillStyle = "rgba(70, 32, 20, 0.18)";
    ctx.fill();
    ctx.restore();

    trace();
    ctx.fillStyle = "rgba(232, 248, 255, 0.24)";
    ctx.fill();
    ctx.strokeStyle = "rgba(248, 253, 255, 0.62)";
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Bright glossy glue thread highlight
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my - waist * 0.3, x2, y2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = Math.max(1.0, waist * 0.55);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function animateFluidPts(pts, timeSec, ax, ay, seed) {
    return pts.map(([x, y], i) => [
      x + Math.sin(timeSec * 2.15 + i * 0.92 + seed) * ax,
      y + Math.cos(timeSec * 1.75 + i * 0.86 + seed) * ay,
    ]);
  }

  function pourFromTopPts(pts, anchorY, prog, timeSec, ax, ay, seed) {
    return pts.map(([x, y], i) => {
      const pouredY = anchorY + (y - anchorY) * prog;
      const pouredX = x + Math.sin(timeSec * 2.1 + i * 0.9 + seed) * (ax * prog);
      return [pouredX, pouredY + Math.cos(timeSec * 1.7 + i * 0.85 + seed) * (ay * prog)];
    });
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
    let slimeAppear = 0.04;
    let slimeTarget = 0.04;
    let sprayTimer = 0;
    const sprayDroplets = [];

    const springs = createSpringBank({
      scale: 1,
      hipX: 0,
      hipY: 0,
      tiltDeg: 0,
      breathExtra: 0,
      silkGustL: -10,
      silkGustR: 10,
      blush: 0.28,
      squeeze: 0.16,
      glowAlpha: 0,
      eyelidHalf: 0,
      armRAngle: 0, // Natural 0deg rest hanging straight down at hip!
      armLSway: 0, // Left raised arm subtle flex
      kneeBend: 0, // Anatomical grounded knee flexion
      legSway: 0, // Hip/knee weight balance sway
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

    function spawnSprayBurst(targetPoints) {
      targetPoints.forEach(([tx, ty], ti) => {
        for (let k = 0; k < 14; k++) {
          const delay = ti * 0.12 + k * 0.032;
          sprayDroplets.push({
            sx: 702,
            sy: 1094,
            tx: tx + (Math.random() - 0.5) * 34,
            ty: ty + (Math.random() - 0.5) * 44,
            arcH: 85 + ti * 70 + Math.random() * 55,
            t: -delay,
            dur: 0.52 + ti * 0.16 + Math.random() * 0.14,
            r: 4.5 + Math.random() * 7.5,
          });
        }
      });
      if (sprayDroplets.length > 96) sprayDroplets.splice(0, sprayDroplets.length - 96);
    }

    function triggerZone(zone, clientRelX, clientRelY) {
      const z = ZONE_META[zone] ? zone : "chest";
      activeZone = z;
      actionElapsed = 0;
      actionDuration = ZONE_META[z].duration;
      quiverBoost = z === "chest" ? 1.0 : z === "waist" || z === "thighs" ? 0.8 : 0.58;
      // Floor Hydro Slime puffs & sprays arcing Hydro jets onto Calf -> Thigh -> Chest!
      slimeTarget = 1.0;
      sprayTimer = 1.25;
      spawnSprayBurst([
        [575, 985],
        [445, 765],
        [495, 395],
      ]);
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

      let scale = 1.0 + smoothPy * -0.006;
      let hipX = smoothPx * 4.5 + Math.sin(t * 0.72) * 3.5;
      let hipY = (1 - slowBreath) * 2.0;
      let tiltDeg = smoothPx * 0.8 + breeze * 0.4;
      let breathExtra = 0;
      let silkGustL = -10 - breeze * 14 - hoverEnergy * 18;
      let silkGustR = 10 + breeze * 12 + hoverEnergy * 16;
      let blush = 0.28 + hoverEnergy * 0.16;
      let squeeze = 0.18 + Math.sin(t * 1.1) * 0.12 + hoverEnergy * 0.18;
      let glowAlpha = 0;
      let eyelidHalf = 0;
      // Natural 0deg resting arm at idle/hover (NEVER awkwardly twisted across groin!)
      let armRAngle = Math.sin(t * 1.05) * 2.6;
      let armLSway = Math.sin(t * 1.05) * 6 + hoverEnergy * 8;
      let kneeBend = 0.08 + 0.06 * Math.sin(t * 0.9) + hoverEnergy * 0.16;
      let legSway = Math.sin(t * 0.72) * 0.35 + smoothPx * 0.35;

      if (activeZone) {
        const meta = ZONE_META[activeZone];
        const u = clamp(actionElapsed / actionDuration, 0, 1);
        const env = intimacyHoldEnvelope(u, meta.holdEnd);
        glowAlpha = env;
        blush = Math.max(blush, 0.34 + env * 0.62);
        squeeze += env * 0.72;
        eyelidHalf = env * 0.26;

        if (activeZone === "head") {
          scale += env * 0.048;
          hipY += env * 12;
          tiltDeg += env * -1.8;
          breathExtra += env * 0.016;
          silkGustL += env * -26;
          silkGustR += env * 18;
          armRAngle = env * 94; // Raises cleanly up to lower chest!
          armLSway += env * 14;
          kneeBend += env * 0.48;
          legSway += env * -0.5;
        } else if (activeZone === "chest") {
          tiltDeg += env * -2.2;
          hipX += env * -8;
          hipY += env * 8;
          breathExtra += env * 0.025;
          silkGustL += env * -32;
          silkGustR += env * 26;
          armRAngle = env * 94; // Shields lower ribs/chest!
          armLSway += env * -14;
          kneeBend += env * 0.65;
          legSway += env * -0.6;
        } else if (activeZone === "waist") {
          hipX += env * 14;
          hipY += env * 14;
          tiltDeg += env * -2.4;
          silkGustL += env * -48;
          silkGustR += env * 42;
          armRAngle = env * 84; // Shields upper waist/ribs cleanly!
          armLSway += env * 12;
          kneeBend += env * 0.85;
          legSway += env * 0.75;
        } else if (activeZone === "thighs") {
          hipY += env * 18;
          scale += env * 0.025;
          tiltDeg += env * 1.8;
          breathExtra += env * 0.018;
          silkGustL += env * -38;
          silkGustR += env * 34;
          armRAngle = env * 88;
          armLSway += env * 10;
          kneeBend += env * 0.95; // Grounded thigh/knee bend
          legSway += env * -0.8;
        } else if (activeZone === "ankles") {
          hipX += env * -10;
          hipY += env * 10;
          tiltDeg += env * -1.6;
          silkGustL += env * -30;
          silkGustR += env * 48;
          armRAngle = env * 84;
          kneeBend += env * 0.68;
          legSway += env * 0.55;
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
      springs.setTarget("armRAngle", armRAngle);
      springs.setTarget("armLSway", armLSway);
      springs.setTarget("kneeBend", kneeBend);
      springs.setTarget("legSway", legSway);

      springs.step(dt, 32, 9.2);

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
        armRAngle: springs.get("armRAngle"),
        armLSway: springs.get("armLSway"),
        kneeBend: springs.get("kneeBend"),
        legSway: springs.get("legSway"),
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

    // Continuous zero-cut body deformation mesh ("手动一动、腿动一动，0图片断掉")
    const BODY_US = [];
    for (let u = 180; u <= 760; u += 40) BODY_US.push(u);
    BODY_US.push(780);
    const BODY_VS = [];
    for (let v = 60; v <= 1260; v += 48) BODY_VS.push(v);
    BODY_VS.push(1320);

    function deformBodyPoint(u, v, p) {
      // Pin floor feet/train strictly at v >= 1175 so legs never float off ground!
      const groundPin = smoothstep(1185, 960, v);
      const upperWeight = smoothstep(640, 320, v);

      // Hip/Pelvis gentle lateral sway & knee flexion settling
      let dx = p.legSway * 10 * smoothstep(1185, 580, v) + p.hipX * 0.35 * upperWeight;
      let dy = p.kneeBend * 14 * smoothstep(1185, 560, v) + p.breath * -2.2 * upperWeight;

      // Grounded Left Knee (405, 865) & Right Knee (575, 865) skeletal flexion ("腿动一动")
      const distKneeL = Math.hypot((u - 405) * 1.1, (v - 865) * 0.65);
      const infKneeL = Math.exp(-(distKneeL * distKneeL) / (2 * 145 * 145)) * groundPin;
      dx += (-p.kneeBend * 22 + p.legSway * 14) * infKneeL;
      dy += p.kneeBend * 13 * infKneeL;

      const distKneeR = Math.hypot((u - 575) * 1.1, (v - 865) * 0.65);
      const infKneeR = Math.exp(-(distKneeR * distKneeR) / (2 * 135 * 135)) * groundPin;
      dx += (p.kneeBend * 16 + p.legSway * 12) * infKneeR;
      dy += p.kneeBend * 11 * infKneeR;

      // Left Raised Arm Elbow (262, 240) & Overhead Hand (398, 125) continuous smooth flex ("手动一动")
      const distArmL = Math.hypot(u - 285, v - 225);
      const infArmL = Math.exp(-(distArmL * distArmL) / (2 * 125 * 125)) * smoothstep(375, 290, u) * smoothstep(370, 260, v);
      dx += -p.armLSway * 0.75 * infArmL;
      dy += (p.armLSway * 1.15 - p.kneeBend * 6) * infArmL;

      const distHandL = Math.hypot(u - 395, v - 130);
      const infHandL = Math.exp(-(distHandL * distHandL) / (2 * 85 * 85)) * smoothstep(195, 130, v);
      dy += p.armLSway * 0.75 * infHandL;

      // Subtle inward shoulder/elbow follow on Right Arm socket (634, 526) when hand shields chest!
      const shieldFrac = clamp((p.armRAngle - 10) / 88, 0, 1);
      const distElbowR = Math.hypot(u - 615, v - 485);
      const infElbowR = Math.exp(-(distElbowR * distElbowR) / (2 * 95 * 95)) * smoothstep(555, 610, u);
      dx += -shieldFrac * 18 * infElbowR;
      dy += -shieldFrac * 14 * infElbowR;

      return [u + dx, v + dy];
    }

    function drawArticulatedBody(img, p) {
      drawSilkMesh(ctx, img, BODY_US, BODY_VS, (u, v) => deformBodyPoint(u, v, p));
    }

    function drawArticulatedArmR(armImg, p) {
      if (!armImg) return;
      const [pivX, pivY] = deformBodyPoint(634, 526, p);
      ctx.save();
      ctx.translate(pivX, pivY);
      ctx.rotate((p.armRAngle * Math.PI) / 180);
      ctx.drawImage(armImg, -634, -526);
      ctx.restore();
    }

    // Genshin-style cute Hydro Slime Monster perched cleanly in open right floor space (NEVER clipped or blocked!)
    function drawHydroSlimeCreature(p) {
      const spraying = sprayTimer > 0;
      const idleHop = Math.abs(Math.sin(t * 2.2)) * 8;
      const squishCycle = spraying
        ? Math.sin(clamp((1.25 - sprayTimer) / 0.45, 0, 1) * Math.PI) * 0.24
        : Math.sin(t * 4.4) * 0.05;
      const sx = 1 + squishCycle;
      const sy = 1 - squishCycle * 0.85;
      const cx = 736;
      const baseY = 1148 - (spraying ? 0 : idleHop);
      const aimTilt = spraying ? 16 : Math.sin(t * 1.4) * 3.5;

      ctx.save();
      // Floor watery puddle shadow beneath slime monster
      ctx.beginPath();
      ctx.ellipse(cx, 1150, 62 * sx, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(44, 154, 236, 0.22)";
      ctx.fill();

      ctx.translate(cx, baseY);
      ctx.rotate((aimTilt * Math.PI) / 180);
      ctx.scale(sx, sy);

      // Soft translucent glowing Genshin Hydro Slime dome silhouette
      ctx.save();
      ctx.shadowColor = "rgba(72, 194, 255, 0.55)";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-52, -4);
      ctx.bezierCurveTo(-56, -46, -28, -78, 0, -80);
      ctx.bezierCurveTo(28, -78, 56, -46, 52, -4);
      ctx.bezierCurveTo(44, 8, -44, 8, -52, -4);
      ctx.closePath();

      const dg = ctx.createRadialGradient(-10, -46, 7, 0, -28, 64);
      dg.addColorStop(0, "rgba(188, 246, 255, 0.86)");
      dg.addColorStop(0.55, "rgba(76, 188, 252, 0.80)");
      dg.addColorStop(1, "rgba(26, 114, 214, 0.88)");
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(22, 92, 182, 0.72)";
      ctx.stroke();
      ctx.restore();

      // Iconic Genshin Hydro Slime top droplet swirl / crescent horn (facing left toward Thorns!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(4, -76);
      ctx.bezierCurveTo(14, -98, -14, -110, -24, -94);
      ctx.bezierCurveTo(-16, -92, -6, -84, -5, -76);
      ctx.closePath();
      ctx.fillStyle = "rgba(156, 236, 255, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(32, 128, 214, 0.68)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      // Glossy top dome highlight + bottom refraction bounce
      ctx.beginPath();
      ctx.ellipse(-18, -52, 14, 6.5, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -16, 36, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.strokeStyle = "rgba(196, 246, 255, 0.58)";
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.stroke();

      // Cute glowing Genshin anime eyes looking LEFT toward Thorns!
      ctx.strokeStyle = "#104A8E";
      ctx.fillStyle = "#E4FAFF";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      if (spraying) {
        [[-22, -38], [6, -38]].forEach(([ex, ey]) => {
          ctx.beginPath();
          ctx.arc(ex, ey + 4, 7.2, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        });
      } else {
        [[-22, -38], [6, -38]].forEach(([ex, ey]) => {
          ctx.beginPath();
          ctx.ellipse(ex, ey, 5.0, 6.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    function drawSlimeSprayJets(dt) {
      if (!sprayDroplets.length) return;
      ctx.save();
      for (let i = sprayDroplets.length - 1; i >= 0; i--) {
        const d = sprayDroplets[i];
        d.t += dt;
        if (d.t < 0) continue;
        const u = d.t / d.dur;
        if (u >= 1) {
          sprayDroplets.splice(i, 1);
          continue;
        }
        const x = d.sx + (d.tx - d.sx) * u;
        const y = d.sy + (d.ty - d.sy) * u - Math.sin(u * Math.PI) * d.arcH;
        const a = Math.sin(u * Math.PI) * 0.85;
        ctx.globalAlpha = a;
        const g = ctx.createRadialGradient(x - d.r * 0.25, y - d.r * 0.25, 0.5, x, y, d.r);
        g.addColorStop(0, "rgba(255, 255, 255, 0.90)");
        g.addColorStop(0.45, "rgba(132, 228, 255, 0.72)");
        g.addColorStop(1, "rgba(44, 152, 232, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    function drawBlushAndEyes(p) {
      // 1) Flushed Cheeks, Nose Bridge & Collarbone ("脸色潮红") anchored to head mesh offset!
      if (p.blush > 0.04) {
        const [hx, hy] = deformBodyPoint(430, 240, p);
        const hdx = hx - 430;
        const hdy = hy - 240;
        ctx.save();
        ctx.translate(hdx, hdy);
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
        drawFlushOval(398, 250, 14, 8, -16, aCheek);
        drawFlushOval(452, 234, 16, 9, -15, aCheek);
        drawFlushOval(424, 241, 12, 6, -15, aCheek * 0.55);
        drawFlushOval(488, 304, 38, 16, -6, aCheek * 0.52);
        drawFlushOval(470, 368, 36, 22, 0, aCheek * 0.42);
        drawFlushOval(566, 356, 36, 22, 0, aCheek * 0.42);
        ctx.restore();
      }
    }

    function drawTentaclesBack(p) {
      if (slimeAppear <= 0.04) return;
      const g = smoothstep(0.04, 0.72, slimeAppear);
      const a = slimeAppear * 0.88;
      // Back flowing jelly enveloping raised upper elbow & hanging liquid curtain
      const armBackRaw = [
        [264, 290],
        [320, 302],
        [334, 342],
        [306, 388],
        [292, 434],
        [276, 376],
        [254, 330],
      ];
      drawJellySheet(
        ctx,
        pourFromTopPts(armBackRaw, 292, g, t, 3.2, 4.5, 0.4),
        [{ pts: animateFluidPts([[272, 326], [298, 350], [290, 412]], t, 2.5, 3.5, 0.8), w: 5.5 }],
        [{ pts: animateFluidPts([[266, 308], [268, 344], [284, 396]], t, 2.0, 3.0, 1.2), w: 3.0 }],
        [[284, 326 - (t * 8) % 24, 2.4], [294, 366 - (t * 6) % 20, 1.9]],
        a
      );

      // Soft translucent jelly aura peeking behind left thigh & right calf borders so limbs look fully wrapped 360deg
      const gThigh = smoothstep(0.18, 0.88, slimeAppear);
      if (gThigh > 0.04) {
        const thighBackRaw = [
          [498, 668],
          [512, 725],
          [480, 815],
          [442, 868],
          [402, 845],
          [458, 720],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(thighBackRaw, 665, gThigh, t, 3.2, 4.2, 2.1),
          [{ pts: animateFluidPts([[494, 725], [462, 815]], t, 2.2, 3.0, 2.3), w: 6 }],
          [{ pts: animateFluidPts([[498, 705], [472, 795]], t, 1.8, 2.5, 2.5), w: 2.6 }],
          [[482, 756, 2.1]],
          a * 0.84
        );
      }
      const gCalf = smoothstep(0.12, 0.82, slimeAppear);
      if (gCalf > 0.04) {
        const calfBackRaw = [
          [534, 882],
          [614, 880],
          [622, 978],
          [606, 1088],
          [546, 1110],
          [528, 995],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(calfBackRaw, 875, gCalf, t, 3.0, 4.5, 3.7),
          [{ pts: animateFluidPts([[608, 920], [602, 1030]], t, 2.2, 3.2, 3.8), w: 6 }],
          [{ pts: animateFluidPts([[612, 905], [608, 1015]], t, 1.8, 2.8, 4.1), w: 2.8 }],
          [[604, 965, 2.2], [546, 988, 2.0]],
          a * 0.86
        );
      }
    }

    function drawTentaclesFront(p) {
      if (slimeAppear <= 0.04) return;
      const sq = p.squeeze;
      const pChest = smoothstep(0.04, 0.68, slimeAppear);
      const pThigh = smoothstep(0.22, 0.90, slimeAppear);
      const pCalf = smoothstep(0.12, 0.84, slimeAppear);
      const dyL = p.pecL_dy * 0.7 - sq * 3.8;
      const dyR = p.pecR_dy * 0.7 - sq * 3.8;
      const dripSwing = Math.sin(t * 1.6) * 5.2;

      // 1) Raised Arm Wrapping Jelly + Flowing Viscous Curtain
      const armWrapRaw = [
        [258, 314],
        [292, 298],
        [330, 316],
        [338, 348],
        [314, 356],
        [304, 412 + dripSwing],
        [288, 366],
        [264, 344],
      ];
      drawJellySheet(
        ctx,
        pourFromTopPts(armWrapRaw, 298, pChest, t, 3.0, 4.2, 0.6),
        [{ pts: animateFluidPts([[272, 324], [302, 338], [296, 396]], t, 2.2, 3.2, 0.9), w: 5.5 }],
        [{ pts: animateFluidPts([[268, 314], [296, 310], [322, 330]], t, 2.0, 2.6, 1.1), w: 3.4 }],
        [[284, 326, 2.4], [300, 362 - (t * 9) % 24, 1.9]],
        slimeAppear * 0.94
      );

      // 2) Full Chest & Under-Pec Sculpted Flowing Jelly ("缓慢包裹住胸的流动性强史莱姆")
      // Streams from upper collar/shoulders around BOTH pecs (framing studs 466,376 & 580,358 cleanly) into a thick rippling under-pec pouch + sliding chest drips!
      const collarFlowRaw = [
        [418, 332 + dyL * 0.3],
        [488, 338 + dyL * 0.4],
        [552, 324 + dyR * 0.3],
        [602, 330 + dyR * 0.3],
        [608, 356],
        [562, 356 + dyR * 0.3],
        [534, 386],
        [516, 404],
        [500, 378],
        [484, 354 + dyL * 0.3],
        [434, 358 + dyL * 0.3],
      ];
      drawJellySheet(
        ctx,
        pourFromTopPts(collarFlowRaw, 324, pChest, t, 2.8, 3.6, 1.4),
        [{ pts: animateFluidPts([[442, 345], [514, 354], [584, 342]], t, 2.4, 2.6, 1.5), w: 5.5 }],
        [
          { pts: animateFluidPts([[436, 338], [492, 342], [578, 334]], t, 2.0, 2.2, 1.6), w: 3.2 },
          { pts: animateFluidPts([[514, 356], [516, 394]], t, 1.6, 2.8, 1.8), w: 2.2 },
        ],
        [[464, 346, 2.0], [562, 340, 2.3], [518, 374, 1.8]],
        slimeAppear * 0.92
      );

      const chestPouchRaw = [
        [398, 384 + dyL * 0.5],
        [446, 396 + dyL * 0.8],
        [494, 394 + dyL * 0.8],
        [524, 380 + dyL * 0.5],
        [564, 384 + dyR * 0.7],
        [604, 362 + dyR * 0.5],
        [614, 392 + dyR * 0.5],
        [594, 418 + dyR * 0.8],
        [570, 460 + dyR + dripSwing * 0.8],
        [554, 422 + dyR * 0.8],
        [524, 424 + dyL * 0.7],
        [496, 442 + dyL * 0.9],
        [462, 478 + dyL + dripSwing],
        [444, 434 + dyL * 0.9],
        [420, 456 + dyL + dripSwing * 0.6],
        [404, 418 + dyL * 0.7],
      ];
      drawJellySheet(
        ctx,
        pourFromTopPts(chestPouchRaw, 372, pChest, t, 3.6, 4.8, 2.2),
        [
          { pts: animateFluidPts([[414, 408 + dyL * 0.7], [462, 422 + dyL * 0.9], [508, 410 + dyL * 0.7]], t, 3.2, 3.6, 2.3), w: 7.5 },
          { pts: animateFluidPts([[536, 404 + dyR * 0.7], [576, 398 + dyR * 0.7], [602, 378 + dyR * 0.5]], t, 2.8, 3.4, 2.6), w: 6.5 },
          { pts: animateFluidPts([[458, 426 + dyL], [462, 468 + dyL]], t, 2.2, 3.5, 2.8), w: 4.5 },
        ],
        [
          { pts: animateFluidPts([[418, 396 + dyL * 0.6], [460, 404 + dyL * 0.8], [496, 402 + dyL * 0.8]], t, 2.8, 3.2, 2.4), w: 3.8 },
          { pts: animateFluidPts([[540, 392 + dyR * 0.7], [582, 380 + dyR * 0.6], [606, 372]], t, 2.5, 2.8, 2.7), w: 3.4 },
          { pts: animateFluidPts([[456, 428 + dyL * 0.9], [460, 464 + dyL + dripSwing * 0.8]], t, 1.8, 3.2, 2.9), w: 2.4 },
          { pts: animateFluidPts([[562, 412 + dyR], [568, 448 + dyR + dripSwing * 0.7]], t, 1.8, 3.0, 3.1), w: 2.2 },
        ],
        [
          [442, 410 + dyL, 2.8],
          [480, 412 + dyL, 2.2],
          [568, 398 + dyR, 2.6],
          [460, 444 + dyL - (t * 10) % 18, 1.9],
          [564, 430 + dyR - (t * 8) % 16, 1.8],
        ],
        slimeAppear * 0.96
      );

      // Dense sticky clear glue webs ("像胶水一样黏黏糊糊的拉丝") bridging arm->chest, collar->under-pecs, thigh & calf!
      const glueA = slimeAppear * 0.92;
      if (pChest > 0.25) {
        // Stretchy glue threads hanging from raised arm to chest/ribs
        drawStickyGlueStrand(ctx, 294, 344, 5.5 * pChest, 388, 392 + dyL * 0.5, 4.5 * pChest, 18 + dripSwing, glueA * 0.85);
        drawStickyGlueStrand(ctx, 314, 338, 4.5 * pChest, 424, 356 + dyL * 0.3, 4.2 * pChest, 12, glueA * 0.8);
        // Stretchy vertical glue strands across both pectorals (framing gold nipple studs cleanly!)
        drawStickyGlueStrand(ctx, 434, 348 + dyL * 0.3, 5.2 * pChest, 444, 404 + dyL * 0.8, 5.5 * pChest, 4, glueA * 0.9);
        drawStickyGlueStrand(ctx, 514, 352 + dyL * 0.4, 6.0 * pChest, 518, 402 + dyL * 0.7, 6.2 * pChest, 3, glueA * 0.92);
        drawStickyGlueStrand(ctx, 560, 342 + dyR * 0.3, 4.8 * pChest, 558, 392 + dyR * 0.7, 5.2 * pChest, 4, glueA * 0.88);
        drawStickyGlueStrand(ctx, 488, 412 + dyL * 0.8, 4.6 * pChest, 546, 404 + dyR * 0.7, 4.6 * pChest, 14 + dripSwing * 0.6, glueA * 0.86);
        // Hanging gooey glue threads from bottom pec pool down ribs
        drawStickyGlueStrand(ctx, 460, 424 + dyL, 5.0 * pChest, 464, 486 + dyL + dripSwing, 2.2 * pChest, 2, glueA * 0.9);
        drawStickyGlueStrand(ctx, 566, 410 + dyR, 4.6 * pChest, 572, 466 + dyR + dripSwing * 0.8, 2.0 * pChest, 2, glueA * 0.88);
      }

      // 3) Organic Sticky Clear Glue Coat + Webs on Left Thigh ("一条大腿" — strictly contoured inside skin!)
      if (pThigh > 0.04) {
        const leftThighWrapRaw = [
          [452, 668],
          [492, 686],
          [478, 748],
          [456, 808],
          [436, 862],
          [414, 886 + dripSwing * 0.8],
          [402, 846],
          [408, 788],
          [428, 728],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(leftThighWrapRaw, 664, pThigh, t, 3.6, 5.0, 3.5),
          [
            { pts: animateFluidPts([[470, 696], [446, 772], [416, 848]], t, 3.0, 4.0, 3.6), w: 6.5 },
            { pts: animateFluidPts([[432, 742], [416, 810]], t, 2.5, 3.2, 4.0), w: 4.5 },
          ],
          [
            { pts: animateFluidPts([[454, 686], [434, 762], [410, 840]], t, 2.6, 3.5, 3.7), w: 3.6 },
            { pts: animateFluidPts([[474, 718], [452, 792]], t, 2.2, 3.0, 3.9), w: 2.6 },
            { pts: animateFluidPts([[418, 842], [416, 876 + dripSwing * 0.6]], t, 1.8, 2.8, 4.2), w: 2.2 },
          ],
          [
            [450, 726, 2.6],
            [436, 778, 2.2],
            [422, 828, 2.4],
          ],
          slimeAppear * 0.94
        );
        // Stretchy sticky glue webs across left thigh slit & cloth border!
        drawStickyGlueStrand(ctx, 412, 748, 4.2 * pThigh, 476, 722, 4.4 * pThigh, 12, glueA * 0.88);
        drawStickyGlueStrand(ctx, 404, 802, 4.4 * pThigh, 460, 788, 4.2 * pThigh, 14 + dripSwing * 0.5, glueA * 0.88);
        drawStickyGlueStrand(ctx, 416, 862, 4.0 * pThigh, 422, 916 + dripSwing, 1.8 * pThigh, 2, glueA * 0.86);
      }

      // 4) Organic Sticky Clear Glue Coat + Webs on Right Calf ("一条小腿" — sculpted inside strapped calf, zero blue shin-guard!)
      if (pCalf > 0.04) {
        const rightCalfWrapRaw = [
          [550, 892],
          [598, 898],
          [608, 956],
          [602, 1024],
          [588, 1094],
          [574, 1134 + dripSwing * 0.7],
          [558, 1106],
          [548, 1042],
          [540, 968],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(rightCalfWrapRaw, 888, pCalf, t, 3.2, 5.0, 5.0),
          [
            { pts: animateFluidPts([[556, 918], [558, 994], [568, 1078]], t, 2.8, 4.0, 5.1), w: 6.0 },
            { pts: animateFluidPts([[594, 922], [592, 1004], [580, 1086]], t, 2.5, 3.6, 5.3), w: 5.5 },
          ],
          [
            { pts: animateFluidPts([[560, 910], [560, 986], [570, 1068]], t, 2.4, 3.4, 5.2), w: 3.4 },
            { pts: animateFluidPts([[588, 938], [584, 1022]], t, 2.0, 2.8, 5.4), w: 2.5 },
            { pts: animateFluidPts([[574, 1092], [575, 1126 + dripSwing * 0.6]], t, 1.6, 2.8, 5.5), w: 2.2 },
          ],
          [
            [574, 934, 2.4],
            [566, 994, 2.1],
            [584, 1026, 1.9],
          ],
          slimeAppear * 0.94
        );
        // Sticky clear glue webs stretching diagonally across black calf ribbons & dripping toward ankle!
        drawStickyGlueStrand(ctx, 544, 952, 4.2 * pCalf, 604, 938, 4.2 * pCalf, 12, glueA * 0.88);
        drawStickyGlueStrand(ctx, 548, 1018, 4.0 * pCalf, 600, 1002, 4.0 * pCalf, 14 + dripSwing * 0.4, glueA * 0.86);
        drawStickyGlueStrand(ctx, 574, 1110, 3.8 * pCalf, 576, 1156 + dripSwing, 1.8 * pCalf, 2, glueA * 0.84);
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
      // Smooth gradual slime pour & enveloping (~2.4s progressive flow when sprayed by Hydro Slime!)
      slimeAppear += (slimeTarget - slimeAppear) * Math.min(1, dt * 0.72);
      if (sprayTimer > 0) sprayTimer = Math.max(0, sprayTimer - dt);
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
      // Subtle grounded posture scale/tilt centered at feet (480, 1225)
      ctx.translate(480 + p.hipX * 0.35, 1225 + p.hipY * 0.25);
      ctx.scale(p.scale, p.scale);
      ctx.rotate((p.tiltDeg * 0.45 * Math.PI) / 180);
      ctx.translate(-480, -1225);

      // 1) Floating Left & Right Silk Ribbons
      drawSilkRibbonL(layers.ribbonL, p);
      drawSilkRibbonR(layers.ribbonR, p);

      // 2) Flowing Watery Slime Behind Limbs
      drawTentaclesBack(p);

      // 3) Seamless Articulated Continuous Body Mesh (0 broken cuts! Legs & Left Arm flex anatomically)
      drawArticulatedBody(layers.body, p);

      // 4) Localized Pectoral Muscle Quiver + Synced Nipple Barbells tracked with torso deformation
      const [tShiftX, tShiftY] = deformBodyPoint(500, 375, p);
      const tdx = tShiftX - 500;
      const tdy = tShiftY - 375;
      const drawPecQuiver = (pec, dy, sy) => {
        ctx.save();
        ctx.translate(pec.cx + tdx, pec.cy + tdy + dy);
        ctx.scale(1, sy);
        ctx.drawImage(pec.canvas, -pec.pw / 2, -pec.ph / 2);
        ctx.restore();
      };
      drawPecQuiver(layers.pecL, p.pecL_dy, p.pecScaleY);
      drawPecQuiver(layers.pecR, p.pecR_dy, p.pecScaleY);
      drawNippleStud(ctx, 466 + tdx, 376 + tdy, p.pecL_dy, p.pecScaleY);
      drawNippleStud(ctx, 580 + tdx, 358 + tdy, p.pecR_dy, p.pecScaleY);

      // 5) Cheek/Collarbone Blush ("脸色潮红")
      drawBlushAndEyes(p);

      // 6) Translucent Watery Slime Wrapping Chest, One Thigh & One Calf
      drawTentaclesFront(p);

      // 7) Articulated Right Forearm + Gold Gauntlet + Hand ("点一下鼠标手就捂住", seamless elbow cap!)
      drawArticulatedArmR(layers.armR, p);

      // 8) Genshin-style Hydro Slime Creature on Ground + Ballistic Spraying Water Jets
      drawHydroSlimeCreature(p);
      drawSlimeSprayJets(dt);

      // 9) Glows, Starlights & Floating Particles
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
