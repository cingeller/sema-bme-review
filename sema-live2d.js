(function () {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 1360;

  const LAYER_URLS = {
    ribbonL: "sema-atlas/home-stage3-ribbon-l.png?v=1",
    train: "sema-atlas/home-stage3-train.png?v=1",
    legBack: "sema-atlas/home-stage3-leg-back.png?v=1",
    upper: "sema-atlas/home-stage3-upper.png?v=1",
    legFront: "sema-atlas/home-stage3-leg-front.png?v=1",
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
      hud: "SEMA // GAZE · 魅惑回眸",
      duration: 3.6,
      tint: "rgba(255, 178, 168, 0.24)",
      glowPos: [446, 250],
      glowR: 135,
    },
    chest: {
      hud: "SEMA // BREATH · 胸链轻震",
      duration: 3.8,
      tint: "rgba(255, 198, 152, 0.26)",
      glowPos: [528, 392],
      glowR: 175,
    },
    waist: {
      hud: "SEMA // SWAY · 蛇腰飘带狂舞",
      duration: 4.0,
      tint: "rgba(116, 168, 255, 0.25)",
      glowPos: [534, 598],
      glowR: 195,
    },
    thighs: {
      hud: "SEMA // PARTED · 双腿大开圣袍",
      duration: 4.2,
      tint: "rgba(255, 168, 176, 0.28)",
      glowPos: [498, 768],
      glowR: 215,
    },
    ankles: {
      hud: "SEMA // ANKLET · 足链翻涌",
      duration: 3.8,
      tint: "rgba(130, 182, 255, 0.26)",
      glowPos: [442, 1118],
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

  function actionEnvelope(u) {
    if (u <= 0 || u >= 1) return 0;
    if (u < 0.16) return Math.sin((u / 0.16) * (Math.PI / 2));
    if (u < 0.56) return 1.0 - 0.14 * ((u - 0.16) / 0.4);
    const tail = (u - 0.56) / 0.44;
    return 0.86 * (0.5 + 0.5 * Math.cos(tail * Math.PI));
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
      return map;
    });
  }

  function createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: 160 + Math.random() * 640,
        y: 120 + Math.random() * 1140,
        r: 2.2 + Math.random() * 4.4,
        vy: 14 + Math.random() * 26,
        vxPhase: Math.random() * Math.PI * 2,
        vxFreq: 0.6 + Math.random() * 1.1,
        alpha: 0.25 + Math.random() * 0.5,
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

  // Crack-free affine triangle blit: pushes clip edges outward by 0.9px from triangle centroid so zero seams appear
  function drawTexturedTri(ctx, img, u0, v0, u1, v1, u2, v2, x0, y0, x1, y1, x2, y2, cropPad) {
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

    const suMin = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - cropPad);
    const svMin = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - cropPad);
    const suMax = Math.min(CANVAS_W, Math.ceil(Math.max(u0, u1, u2)) + cropPad);
    const svMax = Math.min(CANVAS_H, Math.ceil(Math.max(v0, v1, v2)) + cropPad);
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

  function drawMeshGrid(ctx, img, us, vs, deformFn) {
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
        drawTexturedTri(ctx, img, u0, v0, u1, v0, u0, v1, x00, y00, x10, y10, x01, y01, 4);
        drawTexturedTri(ctx, img, u1, v0, u1, v1, u0, v1, x10, y10, x11, y11, x01, y01, 4);
      }
    }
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
    let actionDuration = 3.6;

    const motes = createMotes(26);
    const windWisps = [];

    function spawnWindBurst(cx, cy, count, isWarm) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
        const spd = 65 + Math.random() * 145;
        windWisps.push({
          x: cx + (Math.random() - 0.5) * 90,
          y: cy + (Math.random() - 0.5) * 90,
          vx: Math.cos(ang) * spd - 22,
          vy: Math.sin(ang) * spd - 65,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.9,
          r: 3 + Math.random() * 6,
          warm: isWarm || i % 2 === 1,
        });
      }
      if (windWisps.length > 72) windWisps.splice(0, windWisps.length - 72);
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
      const z = ZONE_META[zone] ? zone : "thighs";
      activeZone = z;
      actionElapsed = 0;
      actionDuration = ZONE_META[z].duration;
      const gp = ZONE_META[z].glowPos;
      const bx = typeof clientRelX === "number" ? clientRelX * CANVAS_W : gp[0];
      const by = typeof clientRelY === "number" ? clientRelY * CANVAS_H : gp[1];
      spawnWindBurst(bx, by, 18, z === "head" || z === "chest" || z === "thighs");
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
      if (inside) hoverEnergy = Math.min(1, hoverEnergy + 0.16);
    }

    function computePoseParams() {
      const breath = Math.sin(t * 1.48);
      const swaySlow = Math.sin(t * 0.92);
      const flirtWave = Math.sin(t * 1.95);

      let legBackDeg = -2.2 - swaySlow * 1.8;
      let legFrontDeg = 3.0 + swaySlow * 2.1;
      let hipSwayX = swaySlow * 7.5;
      let pelvisDropY = (1 - breath) * 2.5;
      let chestScaleX = 1 + breath * 0.015;
      let chestScaleY = 1 + breath * 0.018;
      let headTiltDeg = Math.sin(t * 0.84) * 2.2 + smoothPx * 2.8;
      let globalScale = 1 + smoothPy * -0.01;
      let globalYShift = 0;
      let torsoLeanDeg = swaySlow * 1.1 + smoothPx * 1.2;
      let ribbonGust = 0.55 + hoverEnergy * 0.65 + 0.25 * Math.sin(t * 1.1);
      let trainGust = 0.45 + hoverEnergy * 0.55;
      let glowAlpha = 0;
      let glowZone = null;

      if (activeZone) {
        const u = clamp(actionElapsed / actionDuration, 0, 1);
        const env = actionEnvelope(u);
        glowZone = activeZone;
        glowAlpha = env;

        if (activeZone === "head") {
          const coyOsc = Math.sin(u * Math.PI * 2.2);
          headTiltDeg += env * (-8.2 + coyOsc * 2.4);
          globalScale += env * 0.068;
          globalYShift += env * 14;
          chestScaleX += env * 0.025;
          chestScaleY += env * 0.03;
          ribbonGust += env * 1.2;
          torsoLeanDeg += env * -2.6;
        } else if (activeZone === "chest") {
          const heave = 0.65 + 0.35 * Math.sin(u * Math.PI * 3.0);
          chestScaleX += env * heave * 0.056;
          chestScaleY += env * heave * 0.052;
          torsoLeanDeg += env * -3.8;
          hipSwayX += env * -15;
          headTiltDeg += env * 5.2;
          legFrontDeg += env * 6.0;
          legBackDeg += env * -3.5;
          ribbonGust += env * 1.75;
          trainGust += env * 1.1;
        } else if (activeZone === "waist") {
          const sWave = Math.sin(u * Math.PI * 3.2);
          hipSwayX += env * sWave * 34;
          torsoLeanDeg += env * -sWave * 4.8;
          headTiltDeg += env * sWave * 5.5;
          pelvisDropY += env * 12;
          legFrontDeg += env * (5.5 + sWave * 3.5);
          legBackDeg += env * (-5.0 + sWave * 2.5);
          ribbonGust += env * 2.75;
          trainGust += env * 2.1;
        } else if (activeZone === "thighs") {
          const openPulse = 0.85 + 0.15 * Math.sin(u * Math.PI * 2.5);
          legBackDeg += env * openPulse * -10.8;
          legFrontDeg += env * openPulse * 13.8;
          pelvisDropY += env * 24;
          globalYShift += env * 8;
          globalScale += env * 0.045;
          headTiltDeg += env * 6.0;
          torsoLeanDeg += env * 2.2;
          chestScaleY += env * 0.032;
          ribbonGust += env * 2.0;
          trainGust += env * 1.85;
        } else if (activeZone === "ankles") {
          const kickWave = Math.sin(u * Math.PI * 2.8);
          legFrontDeg += env * (8.5 + kickWave * 5.5);
          legBackDeg += env * (-6.5 - kickWave * 3.0);
          hipSwayX += env * (18 + kickWave * 12);
          headTiltDeg += env * -5.4;
          trainGust += env * 2.9;
          ribbonGust += env * 1.8;
        }
      } else {
        legFrontDeg += Math.max(0, flirtWave) * 1.2;
      }

      return {
        legBackDeg,
        legFrontDeg,
        hipSwayX,
        pelvisDropY,
        chestScaleX,
        chestScaleY,
        headTiltDeg,
        globalScale,
        globalYShift,
        torsoLeanDeg,
        ribbonGust,
        trainGust,
        glowAlpha,
        glowZone,
      };
    }

    const RIB_L_US = [135, 240, 355];
    const RIB_L_VS = [238, 290, 345, 400, 460, 520, 580, 640, 700, 760, 820, 880];

    function drawMeshRibbonL(img, p) {
      drawMeshGrid(ctx, img, RIB_L_US, RIB_L_VS, (u, v) => {
        const dist = clamp((v - 242) / 560, 0, 1.25);
        const rootFollowX = p.hipSwayX * 0.35 + Math.sin((p.torsoLeanDeg * Math.PI) / 180) * (580 - 252) * 0.45;
        const w1 = Math.sin(v * 0.017 - t * (3.1 + p.ribbonGust * 0.85));
        const w2 = Math.cos(v * 0.031 - t * (4.7 + p.ribbonGust * 1.1) + 0.9);
        const dx =
          rootFollowX * (1 - dist * 0.65) +
          (-14 - 30 * p.ribbonGust) * Math.pow(dist, 1.12) +
          (10 + 24 * p.ribbonGust) * dist * (w1 + 0.42 * w2);
        const dy = (-8 * p.ribbonGust) * dist + (5 + 5 * p.ribbonGust) * dist * w2;
        return [u + dx, v + dy];
      });
    }

    const TRAIN_US = [140, 320, 480, 640, 800];
    const TRAIN_VS = [920, 985, 1050, 1115, 1180, 1250, 1320];

    function drawMeshTrain(img, p) {
      drawMeshGrid(ctx, img, TRAIN_US, TRAIN_VS, (u, v) => {
        const wy = clamp((v - 920) / 380, 0, 1);
        const wing = Math.abs(u - 480) / 340;
        const wave = Math.sin(v * 0.019 + u * 0.008 - t * (2.6 + p.trainGust * 0.7)) +
          0.42 * Math.cos(v * 0.032 - t * 3.9);
        const dx = p.hipSwayX * 0.32 * (1 - wy * 0.8) + (10 + 22 * p.trainGust) * wy * (0.35 + wing * 0.65) * wave;
        const dy = p.pelvisDropY * 0.38 * (1 - wy * 0.8) - (8 * p.trainGust) * wy * (0.25 + wing * 0.75) * Math.abs(wave);
        return [u + dx, v + dy];
      });
    }

    const UPPER_US = [145, 340, 445, 520, 580, 680, 805];
    const UPPER_VS = [0, 120, 210, 285, 345, 415, 495, 580, 645, 725, 815, 920, 1085];

    function drawMeshUpper(img, p) {
      const angHead = (p.headTiltDeg * Math.PI) / 180;
      const cosH = Math.cos(angHead);
      const sinH = Math.sin(angHead);
      const leanRad = (p.torsoLeanDeg * Math.PI) / 180;

      drawMeshGrid(ctx, img, UPPER_US, UPPER_VS, (u, v) => {
        const wHead = smoothstep(315, 225, v);
        const wChest = smoothstep(265, 345, v) * smoothstep(555, 445, v);
        const wPelvis = smoothstep(415, 595, v) * smoothstep(790, 650, v);
        const wSkirtL = smoothstep(625, 760, v) * smoothstep(505, 435, u);
        const wRightVeil = smoothstep(600, 710, v) * smoothstep(565, 625, u);

        // Smooth head rotation around neck pivot (448, 285) with zero slice breaks
        let rx = u;
        let ry = v;
        if (wHead > 0.001) {
          const hx = u - 448;
          const hy = v - 285;
          const rotX = 448 + hx * cosH - hy * sinH;
          const rotY = 285 + hx * sinH + hy * cosH;
          rx = u + (rotX - u) * wHead;
          ry = v + (rotY - v) * wHead;
        }

        const shiftX =
          p.hipSwayX * (wPelvis + wHead * 0.25 + wChest * 0.52) +
          Math.sin(leanRad) * (580 - v) * 0.42;
        const shiftY =
          p.pelvisDropY * smoothstep(360, 640, v) - wChest * ((p.chestScaleY - 1) * 145);

        // Pecs chest breathing expansion around sternum x=518
        const chestDx = (rx - 518) * wChest * (p.chestScaleX - 1);

        // Left tattered skirt flows outward seamlessly with back thigh
        const slitDx = wSkirtL * (p.legBackDeg * 3.4 + Math.sin(v * 0.024 - t * 3.2) * (5 + 8 * p.ribbonGust));

        // Right hanging sanctuary silk veil billows outward gracefully in counter-wave
        const rDist = clamp((v - 605) / 450, 0, 1.2);
        const rWave = Math.sin(v * 0.018 - t * (3.0 + p.ribbonGust * 0.8) + 0.6) + 0.45 * Math.cos(v * 0.032 - t * 4.5);
        const veilDx = wRightVeil * ((10 + 28 * p.ribbonGust) * rDist * (0.45 + rWave) + p.legFrontDeg * 1.35 * rDist);
        const veilDy = wRightVeil * (-10 * p.ribbonGust * rDist * Math.abs(rWave));

        return [rx + shiftX + chestDx + slitDx + veilDx, ry + shiftY + veilDy];
      });
    }

    function drawRotatedLeg(img, pivotX, pivotY, deg, tx, ty) {
      ctx.save();
      ctx.translate(pivotX + tx, pivotY + ty);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.translate(-pivotX, -pivotY);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }

    function drawSensualEffects(dt, p) {
      if (p.glowAlpha > 0.02 && p.glowZone && ZONE_META[p.glowZone]) {
        const meta = ZONE_META[p.glowZone];
        const [gx, gy] = meta.glowPos;
        const r = meta.glowR * (0.92 + 0.14 * Math.sin(t * 6));
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = p.glowAlpha * 0.92;
        const g = ctx.createRadialGradient(gx + p.hipSwayX * 0.5, gy + p.pelvisDropY * 0.5, 6, gx + p.hipSwayX * 0.5, gy + p.pelvisDropY * 0.5, r);
        g.addColorStop(0, meta.tint);
        g.addColorStop(0.55, "rgba(186, 208, 255, 0.14)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx + p.hipSwayX * 0.5, gy + p.pelvisDropY * 0.5, r, 0, Math.PI * 2);
        ctx.fill();

        if (p.ribbonGust > 1.25) {
          ctx.strokeStyle = "rgba(218, 234, 255, 0.55)";
          ctx.lineWidth = 2.6;
          for (let a = 0; a < 2; a++) {
            const ph = t * 4.5 + a * Math.PI;
            ctx.beginPath();
            ctx.moveTo(gx - 150, gy + Math.sin(ph) * 45);
            ctx.bezierCurveTo(gx - 30, gy - 70 * Math.cos(ph), gx + 60, gy + 70 * Math.sin(ph), gx + 170, gy - 35 * Math.cos(ph));
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      const glintBase = 0.35 + 0.3 * Math.sin(t * 2.6) + p.glowAlpha * 0.45;
      drawFourPointStar(ctx, 496 + p.hipSwayX * 0.35, 308 + p.pelvisDropY * 0.4, 8.5, glintBase * 0.78, "212, 184, 120");
      drawFourPointStar(ctx, 536 + p.hipSwayX * 0.5, 404 + p.pelvisDropY * 0.6, 12.5, glintBase, "255, 218, 150");
      drawFourPointStar(ctx, 637 + p.hipSwayX * 0.75 + p.ribbonGust * 6, 744 + p.pelvisDropY * 0.75, 9.5, glintBase * 0.85, "150, 198, 255");

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.vy * (1 + p.ribbonGust * 0.45) * dt;
        const driftX = Math.sin(t * m.vxFreq + m.vxPhase) * (16 + p.ribbonGust * 10);
        if (m.y < 70) {
          m.y = 1260;
          m.x = 180 + Math.random() * 600;
        }
        const mx = m.x + driftX;
        const fadeEdge = smoothstep(70, 210, m.y) * smoothstep(1300, 1120, m.y);
        ctx.globalAlpha = m.alpha * fadeEdge * (0.75 + p.glowAlpha * 0.45);
        ctx.fillStyle =
          m.kind === 1
            ? "rgba(255, 224, 160, 0.9)"
            : m.kind === 2
            ? "rgba(255, 184, 192, 0.85)"
            : "rgba(182, 214, 255, 0.88)";
        ctx.save();
        ctx.translate(mx, m.y);
        ctx.rotate(Math.PI / 4 + t * 0.4);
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
        w.vy -= 26 * dt;
        const prog = w.life / w.maxLife;
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
        ctx.fillStyle = w.warm ? "rgba(255, 214, 178, 0.95)" : "rgba(176, 212, 255, 0.95)";
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r * (1 - prog * 0.45), 0, Math.PI * 2);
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

      smoothPx += (pointerX - smoothPx) * Math.min(1, dt * 6);
      smoothPy += (pointerY - smoothPy) * Math.min(1, dt * 6);
      hoverEnergy = Math.max(0, hoverEnergy - dt * 0.45);

      if (activeZone) {
        actionElapsed += dt;
        if (actionElapsed >= actionDuration) {
          activeZone = null;
          actionElapsed = 0;
        }
      }

      const p = computePoseParams();
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      ctx.translate(CANVAS_W * 0.5, CANVAS_H * 0.92 + p.globalYShift);
      ctx.scale(p.globalScale, p.globalScale);
      ctx.translate(-CANVAS_W * 0.5, -CANVAS_H * 0.92);

      drawMeshRibbonL(layers.ribbonL, p);
      drawMeshTrain(layers.train, p);
      drawRotatedLeg(layers.legBack, 462, 675, p.legBackDeg, p.hipSwayX * 0.6, p.pelvisDropY * 0.72);
      drawMeshUpper(layers.upper, p);
      drawRotatedLeg(layers.legFront, 558, 670, p.legFrontDeg, p.hipSwayX * 0.72, p.pelvisDropY * 0.82);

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
