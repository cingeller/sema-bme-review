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

  // Draw glossy, body-hugging transparent viscous sea-slime with wet caustic & specular layers
  function sampleSpline(pts, steps) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const idxF = u * (pts.length - 1);
      const idx0 = Math.min(pts.length - 2, Math.floor(idxF));
      const f = idxF - idx0;
      const pPrev = pts[Math.max(0, idx0 - 1)];
      const p0 = pts[idx0];
      const p1 = pts[idx0 + 1];
      const pNext = pts[Math.min(pts.length - 1, idx0 + 2)];
      const f2 = f * f;
      const f3 = f2 * f;
      const x =
        0.5 *
        (2 * p0[0] +
          (-pPrev[0] + p1[0]) * f +
          (2 * pPrev[0] - 5 * p0[0] + 4 * p1[0] - pNext[0]) * f2 +
          (-pPrev[0] + 3 * p0[0] - 3 * p1[0] + pNext[0]) * f3);
      const y =
        0.5 *
        (2 * p0[1] +
          (-pPrev[1] + p1[1]) * f +
          (2 * pPrev[1] - 5 * p0[1] + 4 * p1[1] - pNext[1]) * f2 +
          (-pPrev[1] + 3 * p0[1] - 3 * p1[1] + pNext[1]) * f3);
      out.push({ x, y, u });
    }
    return out;
  }

  function drawViscousSlime(ctx, pts, rStart, rEnd, opacity, revealU, timeSec, seed) {
    if (pts.length < 3 || opacity <= 0.02 || revealU <= 0.04) return;
    const rawSamples = sampleSpline(pts, 36);
    const maxIdx = Math.max(2, Math.floor(revealU * (rawSamples.length - 1)));
    const samples = rawSamples.slice(0, maxIdx + 1).map((s, idx) => {
      const localU = idx / Math.max(1, maxIdx);
      const pinchHead = smoothstep(0.0, 0.09, localU);
      const taperTip = 1 - 0.55 * smoothstep(0.76, 1.0, localU);
      const gelWave = 1 + 0.16 * Math.sin(s.u * 14 - timeSec * 1.9 + seed) + 0.09 * Math.cos(s.u * 8 + timeSec * 1.25);
      const baseR = rStart + (rEnd - rStart) * Math.pow(s.u, 0.95);
      return { ...s, r: Math.max(2.2, baseR * pinchHead * taperTip * gelWave) };
    });

    const leftPts = [];
    const rightPts = [];
    const hiPts = [];
    for (let i = 0; i < samples.length; i++) {
      const cur = samples[i];
      const nxt = samples[Math.min(samples.length - 1, i + 1)];
      const prv = samples[Math.max(0, i - 1)];
      const tx = nxt.x - prv.x;
      const ty = nxt.y - prv.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      leftPts.push([cur.x + nx * cur.r, cur.y + ny * cur.r]);
      rightPts.push([cur.x - nx * cur.r, cur.y - ny * cur.r]);
      hiPts.push([cur.x + nx * cur.r * 0.36, cur.y + ny * cur.r * 0.36]);
    }

    const traceGelPath = () => {
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
      const tip = samples[samples.length - 1];
      ctx.quadraticCurveTo(tip.x + 2, tip.y + 2, rightPts[rightPts.length - 1][0], rightPts[rightPts.length - 1][1]);
      for (let i = rightPts.length - 2; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
      ctx.closePath();
    };

    ctx.save();
    ctx.globalAlpha = opacity;

    // 1) Soft skin-contact indent shadow underneath gel so it tightly contours muscles
    ctx.save();
    ctx.translate(0, 3.2);
    traceGelPath();
    ctx.fillStyle = "rgba(26, 68, 86, 0.24)";
    ctx.fill();
    ctx.restore();

    // 2) Clear translucent aqua slime body (skin shows clearly through!)
    traceGelPath();
    const first = samples[0];
    const last = samples[samples.length - 1];
    const gelGrad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
    gelGrad.addColorStop(0, "rgba(74, 212, 232, 0.28)");
    gelGrad.addColorStop(0.5, "rgba(126, 238, 248, 0.34)");
    gelGrad.addColorStop(1, "rgba(178, 250, 255, 0.24)");
    ctx.fillStyle = gelGrad;
    ctx.fill();

    // Soft refractive meniscus rim (NO heavy dark cartoon outline)
    ctx.lineWidth = 1.65;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(42, 168, 192, 0.46)";
    ctx.stroke();

    // 3) Inner caustic gel sheen
    ctx.globalCompositeOperation = "screen";
    traceGelPath();
    ctx.fillStyle = "rgba(148, 244, 255, 0.16)";
    ctx.fill();

    // 4) Crisp glossy specular highlights gliding over curved liquid membrane
    if (hiPts.length > 5) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
      ctx.lineWidth = Math.max(1.8, rStart * 0.22);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hiPts[1][0], hiPts[1][1]);
      for (let i = 2; i < hiPts.length - 1; i++) {
        ctx.lineTo(hiPts[i][0], hiPts[i][1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlimeDroplet(ctx, x, y, dropLen, r, alpha) {
    if (alpha <= 0.02 || dropLen < 4) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y);
    ctx.quadraticCurveTo(x - r * 0.2, y + dropLen * 0.55, x - r, y + dropLen);
    ctx.arc(x, y + dropLen, r, Math.PI, 0, true);
    ctx.quadraticCurveTo(x + r * 0.2, y + dropLen * 0.55, x + r * 0.45, y);
    ctx.closePath();
    ctx.fillStyle = "rgba(132, 242, 252, 0.36)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 178, 200, 0.44)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y + dropLen - r * 0.25, Math.max(1.2, r * 0.28), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
      blush: 0.34, // Subtle baseline warm flush even at idle!
      squeeze: 0.18,
      glowAlpha: 0,
      eyelidHalf: 0.14,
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
      let blush = 0.34 + hoverEnergy * 0.16;
      let squeeze = 0.18 + Math.sin(t * 1.1) * 0.12 + hoverEnergy * 0.18;
      let glowAlpha = 0;
      let eyelidHalf = 0.14 + hoverEnergy * 0.12;

      if (activeZone) {
        const meta = ZONE_META[activeZone];
        const u = clamp(actionElapsed / actionDuration, 0, 1);
        const env = intimacyHoldEnvelope(u, meta.holdEnd);
        glowAlpha = env;
        blush = Math.max(blush, 0.34 + env * 0.62);
        squeeze += env * 0.72;
        eyelidHalf = Math.max(eyelidHalf, 0.12 + env * 0.26);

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
        const aCheek = clamp(p.blush * 0.65, 0, 0.72);
        drawFlushOval(414, 248, 21, 12, -12, aCheek);
        drawFlushOval(470, 234, 22, 12, -12, aCheek);
        drawFlushOval(444, 240, 16, 8, -12, aCheek * 0.65);
        // Subtle collarbone & pectoral top flush
        drawFlushOval(488, 304, 38, 16, -6, aCheek * 0.52);
        drawFlushOval(470, 368, 36, 22, 0, aCheek * 0.42);
        drawFlushOval(552, 362, 36, 22, 0, aCheek * 0.42);

        // Anime blush hatch lines ("////") over cheeks when strongly flushed
        if (p.blush > 0.45) {
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = `rgba(218, 86, 92, ${(p.blush - 0.35) * 0.38})`;
          ctx.lineWidth = 1.15;
          ctx.lineCap = "round";
          for (let i = -1; i <= 1; i++) {
            const ox = i * 5.2;
            ctx.beginPath();
            ctx.moveTo(412 + ox, 249);
            ctx.lineTo(415 + ox, 244);
            ctx.moveTo(466 + ox, 236);
            ctx.lineTo(469 + ox, 231);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2) Delicate Surgical Eyelids matching exact iris slits (never overlapping nose bridge or hair!)
      if (p.eyeShut > 0.08) {
        const drawEyeLid = (ex, ey, ew, eh, tiltDeg) => {
          const drop = eh * clamp(p.eyeShut, 0, 0.95);
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate((tiltDeg * Math.PI) / 180);
          ctx.fillStyle = "rgba(168, 120, 96, 0.94)";
          ctx.beginPath();
          ctx.moveTo(-ew * 0.5, -eh * 0.45);
          ctx.lineTo(ew * 0.5, -eh * 0.45);
          ctx.lineTo(ew * 0.5, -eh * 0.28 + drop);
          ctx.quadraticCurveTo(0, -eh * 0.16 + drop * 1.12, -ew * 0.5, -eh * 0.25 + drop);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(42, 26, 22, 0.92)";
          ctx.lineWidth = 1.75;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-ew * 0.48, -eh * 0.25 + drop);
          ctx.quadraticCurveTo(0, -eh * 0.14 + drop * 1.12, ew * 0.48, -eh * 0.28 + drop);
          ctx.stroke();
          ctx.restore();
        };
        drawEyeLid(422, 233, 18, 9, -14);
        drawEyeLid(462, 223, 19, 9, -15);
      }
    }

    function drawTentaclesBack(p) {
      if (slimeAppear <= 0.05) return;
      const sq = p.squeeze;
      const wr = Math.sin(t * 1.7) * (2.5 + sq * 4);
      const rev = smoothstep(0.06, 0.85, slimeAppear);
      // Soft viscous trail emerging softly around lifted upper arm edge
      drawViscousSlime(
        ctx,
        [
          [322, 326],
          [272, 304 + wr * 0.4],
          [258, 278 + wr * 0.6],
        ],
        10,
        4.5,
        slimeAppear * 0.82,
        rev,
        t,
        0.5
      );
      // Left rib trailing gel behind silk
      drawViscousSlime(
        ctx,
        [
          [402, 412],
          [378, 428 + wr * 0.3],
          [388, 472],
          [408, 498],
        ],
        11,
        7,
        slimeAppear * 0.78,
        rev,
        t,
        1.7
      );
    }

    function drawTentaclesFront(p) {
      if (slimeAppear <= 0.04) return;
      const sq = p.squeeze;
      const pinchY = -sq * 5.2 + p.pecL_dy * 0.45;
      const wr = Math.sin(t * 1.9) * (2.2 + sq * 3.8);
      const revChest = smoothstep(0.04, 0.75, slimeAppear);
      const revLower = smoothstep(0.22, 1.0, slimeAppear);

      // 1) Contour-hugging Under-Pec Slime ("点击缓慢出现勒出胸肌") cupping under both pecs cleanly without blocking studs
      drawViscousSlime(
        ctx,
        [
          [408, 404 + pinchY * 0.5],
          [452, 415 + pinchY],
          [492, 412 + pinchY],
          [526, 402 + pinchY * 0.6],
          [562, 401 + pinchY * 0.8],
          [594, 384 + pinchY * 0.5],
          [608, 366 + wr * 0.3],
        ],
        12.5,
        6.5,
        slimeAppear * 0.96,
        revChest,
        t,
        2.1
      );
      // Upper pectoral bridge hugging top pec curve (frames chest bulge clearly!)
      drawViscousSlime(
        ctx,
        [
          [424, 350 + pinchY * 0.3],
          [470, 353 + pinchY * 0.4],
          [532, 344 + pinchY * 0.3],
          [582, 336 + pinchY * 0.2],
          [602, 346],
        ],
        9.5,
        5,
        slimeAppear * 0.88,
        revChest,
        t,
        3.4
      );
      // Slow-stretching clear droplets from bottom pectoral gel
      if (revChest > 0.55) {
        const drip1 = 10 + 9 * (0.5 + 0.5 * Math.sin(t * 1.4));
        const drip2 = 8 + 7 * (0.5 + 0.5 * Math.cos(t * 1.15 + 1.1));
        drawSlimeDroplet(ctx, 466, 416 + pinchY, drip1, 4.2, slimeAppear * 0.82);
        drawSlimeDroplet(ctx, 566, 402 + pinchY * 0.7, drip2, 3.6, slimeAppear * 0.78);
      }

      // 2) Raised Upper Arm Wet Slime Wrap
      drawViscousSlime(
        ctx,
        [
          [268, 326 + wr * 0.2],
          [295, 314],
          [326, 338 + wr * 0.15],
        ],
        10.5,
        6,
        slimeAppear * 0.85,
        revChest,
        t,
        4.2
      );

      // 3) Waist & Oblique Contour Gel (strictly waist/obliques only — zero groin coverage!)
      drawViscousSlime(
        ctx,
        [
          [408, 494 - sq * 1.8],
          [492, 512 + pinchY * 0.25],
          [566, 502],
          [602, 488],
        ],
        11.5,
        5.5,
        slimeAppear * 0.90,
        revLower,
        t,
        5.0
      );

      // 4) Inner/Outer Parted Thigh Contour Gel (smooth wet bands cupping thigh curves only)
      drawViscousSlime(
        ctx,
        [
          [402, 766],
          [436, 782 - sq * 2.5],
          [478, 792 + wr * 0.2],
        ],
        11.5,
        5.0,
        slimeAppear * 0.88,
        revLower,
        t,
        6.3
      );
      drawViscousSlime(
        ctx,
        [
          [524, 764 + wr * 0.2],
          [568, 772 - sq * 2.5],
          [614, 750],
        ],
        10.5,
        5.0,
        slimeAppear * 0.88,
        revLower,
        t,
        7.1
      );
      if (revLower > 0.65) {
        const drip3 = 9 + 8 * (0.5 + 0.5 * Math.sin(t * 1.25 + 2.0));
        drawSlimeDroplet(ctx, 444, 786, drip3, 3.8, slimeAppear * 0.78);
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
