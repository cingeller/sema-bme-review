(function () {
  "use strict";

  const CANVAS_W = 960;
  const CANVAS_H = 1360;

  const LAYER_URLS = {
    ribbonL: "sema-atlas/home-stage3-ribbon-l.png?v=3",
    ribbonR: "sema-atlas/home-stage3-ribbon-r.png?v=2",
    body: "sema-atlas/home-stage3-body.png?v=5",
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
      // Calibrated on sculpted fuller 960x1360 Stage III torso
      map.pecL = buildFeatheredPatch(map.body, 464, 381, 52, 46);
      map.pecR = buildFeatheredPatch(map.body, 580, 363, 46, 44);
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

  // Optical wet-skin viscous sticky glue shader ("更像粘腻的胶水质感"):
  // 1) Wet-skin multiply darkening so skin beneath looks genuinely soaked & glossy
  // 2) Ultra-clear sapphire-aqua gel interior (zero flat milky paint)
  // 3) Swollen 3D bottom-rim caustic dome + razor-sharp double white wet-resin specular highlights
  function drawJellySheet(ctx, pts, innerCurves, sheenCurves, bubbles, alpha, glowPhase) {
    if (alpha <= 0.02 || pts.length < 4) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1) Warm skin-contact refraction shadow shifted downward under gravity belly
    ctx.save();
    ctx.translate(1.4, 3.6);
    drawClosedCatmull(ctx, pts);
    ctx.fillStyle = "rgba(56, 24, 18, 0.26)";
    ctx.fill();
    ctx.restore();

    // 2) Wet-skin multiply soak coat (makes skin under glue look rich, wet & glistening rather than chalky!)
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    drawClosedCatmull(ctx, pts);
    ctx.fillStyle = "rgba(182, 222, 246, 0.44)";
    ctx.fill();
    ctx.restore();

    // 3) Glossy sapphire-aqua translucent jelly volume (lab-slime anime sheen + clear skin visibility!)
    drawClosedCatmull(ctx, pts);
    let minY = Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;
    pts.forEach((pt) => {
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
      sumX += pt[0];
      sumY += pt[1];
    });
    const jg = ctx.createLinearGradient(0, minY, 0, maxY);
    jg.addColorStop(0, "rgba(168, 244, 255, 0.24)");
    jg.addColorStop(0.5, "rgba(56, 194, 255, 0.36)");
    jg.addColorStop(1, "rgba(20, 124, 228, 0.44)");
    ctx.fillStyle = jg;
    ctx.fill();

    // 4) Clip inside glue body for 3D swollen meniscus rim, caustic light, wet resin glares & bubbles
    ctx.save();
    drawClosedCatmull(ctx, pts);
    ctx.clip();

    // Subtle internal pale aqua-mint luminescence
    const cx = sumX / pts.length;
    const cy = sumY / pts.length;
    const pulse = 0.22 + 0.12 * Math.sin((glowPhase || 0) * 2.2);
    const bioG = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(45, (maxY - minY) * 0.62));
    bioG.addColorStop(0, `rgba(196, 254, 252, ${pulse})`);
    bioG.addColorStop(0.6, `rgba(68, 212, 255, ${pulse * 0.48})`);
    bioG.addColorStop(1, "rgba(24, 126, 232, 0)");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = bioG;
    ctx.fillRect(cx - 220, minY - 40, 440, maxY - minY + 80);

    // Crisp glossy inner caustic rim (high-shine sapphire jelly contour!)
    ctx.save();
    ctx.translate(0, -2.8);
    drawClosedCatmull(ctx, pts);
    ctx.strokeStyle = "rgba(222, 253, 255, 0.74)";
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Clean sapphire jelly silhouette edge (bulging anime slime thickness)
    drawClosedCatmull(ctx, pts);
    ctx.strokeStyle = "rgba(20, 108, 204, 0.46)";
    ctx.lineWidth = 3.0;
    ctx.stroke();

    if (innerCurves) {
      innerCurves.forEach((c) => {
        drawStrokeCatmull(ctx, c.pts);
        ctx.strokeStyle = "rgba(24, 86, 158, 0.20)";
        ctx.lineWidth = c.w || 6.0;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }

    // Organic anime liquid kidney/bean specular highlights (NO straight neon glass tubes!)
    if (sheenCurves) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      sheenCurves.forEach((s) => {
        if (s.blob) {
          const [bx, by, rx, ry, rot] = s.blob;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(((rot || 0) * Math.PI) / 180);
          ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (s.pts) {
          drawStrokeCatmull(ctx, s.pts);
          ctx.strokeStyle = "rgba(236, 252, 255, 0.72)";
          ctx.lineWidth = s.w || 2.6;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    // Glossy trapped micro-bubbles & pinpoint wet glints inside glue
    if (bubbles) {
      bubbles.forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = 0.95;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.beginPath();
        ctx.arc(bx - br * 0.35, by - br * 0.35, Math.max(0.8, br * 0.32), 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
    ctx.restore();
  }

  // Swollen viscous clear-blue glue teardrop hanging off skin/gel boundary ("粘腻挂滴")
  function drawGlueBeadDrip(ctx, x, y, dropLen, r, alpha) {
    if (alpha <= 0.02 || dropLen < 4) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.48, y);
      ctx.bezierCurveTo(x - r * 0.14, y + dropLen * 0.48, x - r * 1.1, y + dropLen * 0.74, x - r * 0.96, y + dropLen);
      ctx.bezierCurveTo(x - r * 0.78, y + dropLen + r * 1.15, x + r * 0.78, y + dropLen + r * 1.15, x + r * 0.96, y + dropLen);
      ctx.bezierCurveTo(x + r * 1.1, y + dropLen * 0.74, x + r * 0.14, y + dropLen * 0.48, x + r * 0.48, y);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(1.0, 2.4);
    trace();
    ctx.fillStyle = "rgba(56, 24, 18, 0.24)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    trace();
    ctx.fillStyle = "rgba(182, 224, 248, 0.42)";
    ctx.fill();
    ctx.restore();

    trace();
    const g = ctx.createRadialGradient(x - r * 0.22, y + dropLen * 0.78, 0.8, x, y + dropLen * 0.85, r * 1.25);
    g.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    g.addColorStop(0.65, "rgba(116, 218, 252, 0.28)");
    g.addColorStop(1, "rgba(44, 152, 232, 0.40)");
    ctx.fillStyle = g;
    ctx.fill();

    // Bright bottom caustic crescent + crisp white teardrop glint
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.beginPath();
    ctx.arc(x, y + dropLen + r * 0.1, r * 0.65, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.strokeStyle = "rgba(210, 250, 255, 0.78)";
    ctx.lineWidth = Math.max(1.2, r * 0.26);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y + dropLen - r * 0.1, Math.max(1.2, r * 0.28), Math.max(0.9, r * 0.16), -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // Plump glossy translucent octopus-style slime tentacle with rounded suction cups ("章鱼触手史莱姆+半透明吸盘")
  // Supports growProg (0..1) so tentacles visibly climb upward from bottom to top!
  function drawBiolumTentacle(ctx, pts, rStart, rEnd, alpha, timeSec, phase, suctionSide, growProg) {
    const prog = typeof growProg === "number" ? clamp(growProg, 0, 1) : 1;
    if (pts.length < 3 || alpha <= 0.02 || prog <= 0.05) return;
    const totalSteps = 32;
    const activeSteps = Math.max(3, Math.round(totalSteps * prog));
    const samples = [];
    for (let i = 0; i <= activeSteps; i++) {
      const u = i / totalSteps;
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
      const localU = activeSteps > 0 ? i / activeSteps : 1;
      const r = Math.max(1.8, rStart + (rEnd - rStart) * Math.pow(localU, 0.85));
      samples.push({ x, y, r, u: localU });
    }
    const side = suctionSide === -1 ? -1 : 1;
    const leftPts = [];
    const rightPts = [];
    const hiPts = [];
    const normals = [];
    for (let i = 0; i < samples.length; i++) {
      const cur = samples[i];
      const nxt = samples[Math.min(samples.length - 1, i + 1)];
      const prv = samples[Math.max(0, i - 1)];
      const tx = nxt.x - prv.x;
      const ty = nxt.y - prv.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const ang = Math.atan2(ty, tx);
      normals.push({ nx, ny, ang });
      leftPts.push([cur.x + nx * cur.r, cur.y + ny * cur.r]);
      rightPts.push([cur.x - nx * cur.r, cur.y - ny * cur.r]);
      hiPts.push([cur.x - nx * side * cur.r * 0.42, cur.y - ny * side * cur.r * 0.42]);
    }
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
      for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
      ctx.closePath();
    };

    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft warm skin-contact shadow + wet-skin multiply soak underneath tentacle
    ctx.save();
    ctx.translate(1.2, 2.8);
    trace();
    ctx.fillStyle = "rgba(48, 22, 18, 0.25)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    trace();
    ctx.fillStyle = "rgba(174, 220, 248, 0.42)";
    ctx.fill();
    ctx.restore();

    // Translucent rounded octopus suction-cup bumps ("吸盘") protruding along inner curve
    for (let i = 4; i <= activeSteps - 3; i += 4) {
      const cur = samples[i];
      const nrm = normals[i];
      const cupR = Math.max(2.3, cur.r * 0.42);
      const cx = cur.x + nrm.nx * side * (cur.r * 0.88);
      const cy = cur.y + nrm.ny * side * (cur.r * 0.88);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(nrm.ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, cupR * 1.18, cupR * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(138, 232, 255, 0.54)";
      ctx.fill();
      ctx.strokeStyle = "rgba(24, 118, 214, 0.50)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, side * cupR * 0.12, cupR * 0.62, cupR * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(32, 134, 226, 0.32)";
      ctx.fill();
      ctx.strokeStyle = "rgba(220, 252, 255, 0.72)";
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.beginPath();
      ctx.arc(-cupR * 0.35, -side * cupR * 0.16, Math.max(0.85, cupR * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Translucent glossy sapphire-aqua octopus tentacle body with supple rounded tip
    ctx.save();
    ctx.shadowColor = "rgba(72, 204, 255, 0.52)";
    ctx.shadowBlur = 8;
    trace();
    const lastSample = samples[samples.length - 1];
    const g = ctx.createLinearGradient(samples[0].x, samples[0].y, lastSample.x, lastSample.y);
    g.addColorStop(0, "rgba(42, 174, 248, 0.46)");
    g.addColorStop(0.52, "rgba(92, 222, 255, 0.42)");
    g.addColorStop(1, "rgba(182, 250, 252, 0.38)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(22, 118, 216, 0.48)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lastSample.x, lastSample.y, lastSample.r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Flowing internal pale-aqua bioluminescent pulse + crisp double wet specular ridge!
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const glowPos = (timeSec * 0.52 + phase) % 1.0;
    const gi = Math.min(samples.length - 1, Math.floor(glowPos * (samples.length - 1)));
    const gp = samples[gi];
    const bg = ctx.createRadialGradient(gp.x, gp.y, 1, gp.x, gp.y, Math.max(13, gp.r * 3.4));
    bg.addColorStop(0, "rgba(218, 255, 254, 0.94)");
    bg.addColorStop(0.5, "rgba(82, 226, 255, 0.48)");
    bg.addColorStop(1, "rgba(40, 160, 255, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(gp.x, gp.y, Math.max(13, gp.r * 3.4), 0, Math.PI * 2);
    ctx.fill();

    if (hiPts.length > 3) {
      ctx.beginPath();
      ctx.moveTo(hiPts[1][0], hiPts[1][1]);
      for (let i = 2; i < hiPts.length - 1; i++) ctx.lineTo(hiPts[i][0], hiPts[i][1]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = Math.max(1.4, rStart * 0.22);
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // Glossy sticky transparent glue strand ("粘腻拉丝") with skin shadow, wet glare & sliding bead!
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
    const waist = Math.max(0.85, Math.min(r1, r2) * 0.22);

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
    // Soft warm skin shadow underneath stretched glue filament
    ctx.save();
    ctx.translate(0.9, 2.0);
    trace();
    ctx.fillStyle = "rgba(56, 24, 18, 0.20)";
    ctx.fill();
    ctx.restore();

    trace();
    ctx.fillStyle = "rgba(154, 232, 255, 0.26)";
    ctx.fill();

    // Crisp pure-white wet resin glare right down the filament + shiny bead at midpoint
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my - waist * 0.25, x2, y2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = Math.max(0.95, waist * 0.55);
    ctx.lineCap = "round";
    ctx.stroke();

    // Tiny glossy glue droplet bead clinging to midpoint of stretched strand
    if (len > 28) {
      const br = Math.max(1.8, waist * 1.45);
      ctx.fillStyle = "rgba(176, 240, 255, 0.42)";
      ctx.beginPath();
      ctx.arc(mx, my + br * 0.3, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(mx - br * 0.3, my, br * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

  // Crisp, clearly visible champagne-gold & sapphire-drop nipple barbell piercing ("清晰精致的金属乳钉与蓝晶小坠")
  function drawNippleStud(ctx, cx, cy, dy, sy, swingRad) {
    ctx.save();
    ctx.translate(cx, cy + dy);
    ctx.scale(1, sy);
    // Warm skin contact shadow behind barbell
    ctx.fillStyle = "rgba(82, 34, 24, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 8.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark bronze outline + bright champagne-gold horizontal barbell & lower hoop
    ctx.lineCap = "round";
    ctx.strokeStyle = "#5A3D14";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-6.8, 0);
    ctx.lineTo(6.8, 0);
    ctx.stroke();

    ctx.strokeStyle = "#F5DF98";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-6.4, 0);
    ctx.lineTo(6.4, 0);
    ctx.stroke();

    // Delicate gold hoop ring hanging below barbell
    ctx.strokeStyle = "#5A3D14";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 2.2, 5.2, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "#F5DF98";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 2.2, 5.2, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    // Two crisp metallic gold end spheres with white specular glints
    [-6.6, 6.6].forEach((bx) => {
      ctx.fillStyle = "#5A3D14";
      ctx.beginPath();
      ctx.arc(bx, 0, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F3DC92";
      ctx.beginPath();
      ctx.arc(bx, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(bx - 0.8, -0.8, 0.95, 0, Math.PI * 2);
      ctx.fill();
    });

    // Tiny matching sapphire-blue crystal teardrop charm swaying beneath hoop
    ctx.save();
    ctx.translate(0, 7.2);
    ctx.rotate(swingRad || 0);
    ctx.fillStyle = "#2E6FD8";
    ctx.strokeStyle = "#F3DC92";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-2.6, 3.0, -2.4, 6.2, 0, 7.2);
    ctx.bezierCurveTo(2.4, 6.2, 2.6, 3.0, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(-0.7, 3.4, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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

    // Seamless drop-in <video> overlay for Codex-generated waist-string tease clip (sema-atlas/stage3-waist-tease.webm / .mp4)
    const videoEl = document.createElement("video");
    videoEl.className = "sema-live2d-video" + (opts.extraClass ? " " + opts.extraClass + "-video" : "");
    videoEl.setAttribute("aria-hidden", "true");
    videoEl.playsInline = true;
    videoEl.muted = true;
    videoEl.preload = "none";
    videoEl.hidden = true;
    container.appendChild(videoEl);
    let videoPlaying = false;
    let videoAvailable = null; // null = unchecked, true = ready, false = not yet added

    function stopWaistVideo() {
      if (!videoPlaying && videoEl.hidden) return;
      videoPlaying = false;
      canvas.classList.remove("is-video-hidden");
      videoEl.classList.remove("is-playing");
      try {
        videoEl.pause();
        videoEl.currentTime = 0;
      } catch {}
      setTimeout(() => {
        if (!videoPlaying) videoEl.hidden = true;
      }, 180);
    }

    videoEl.addEventListener("ended", stopWaistVideo);
    videoEl.addEventListener("error", () => {
      if (videoEl.dataset.fallbackTried !== "1" && videoEl.src.includes(".webm")) {
        videoEl.dataset.fallbackTried = "1";
        videoEl.src = "sema-atlas/stage3-waist-tease.mp4";
        videoEl.load();
        videoEl.play().catch(() => {
          videoAvailable = false;
          stopWaistVideo();
        });
        return;
      }
      videoAvailable = false;
      stopWaistVideo();
    });

    function tryPlayWaistVideo() {
      if (videoAvailable === false || !enabled) return false;
      if (videoPlaying) return true;
      videoEl.dataset.fallbackTried = "0";
      if (!videoEl.src) {
        videoEl.src = "sema-atlas/stage3-waist-tease.webm";
      }
      videoEl.hidden = false;
      videoEl.currentTime = 0;
      const pPlay = videoEl.play();
      if (pPlay && typeof pPlay.then === "function") {
        pPlay
          .then(() => {
            videoAvailable = true;
            videoPlaying = true;
            // Clear slime and hide underlying Live2D canvas 1:1 so idle sprite NEVER bleeds through transparent video!
            slimePopTarget = 0;
            slimeTarget = 0;
            slimeIdleRemaining = 0;
            videoEl.classList.add("is-playing");
            canvas.classList.add("is-video-hidden");
          })
          .catch(() => {
            if (videoEl.dataset.fallbackTried !== "1" && videoEl.src.includes(".webm")) {
              videoEl.dataset.fallbackTried = "1";
              videoEl.src = "sema-atlas/stage3-waist-tease.mp4";
              videoEl.play().then(() => {
                videoAvailable = true;
                videoPlaying = true;
                slimePopTarget = 0;
                slimeTarget = 0;
                slimeIdleRemaining = 0;
                videoEl.classList.add("is-playing");
                canvas.classList.add("is-video-hidden");
              }).catch(() => {
                videoAvailable = false;
                stopWaistVideo();
              });
            } else {
              videoAvailable = false;
              stopWaistVideo();
            }
          });
      }
      return true;
    }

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
    let slimeAppear = 0.0;
    let slimeTarget = 0.0;
    let slimePop = 0.0; // Hidden at idle -> suddenly pops/splashes into view when clicked!
    let slimePopTarget = 0.0;
    let slimeIdleRemaining = 0.0; // Auto-vanishes 5 seconds after last click!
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
      blush: 0.26,
      squeeze: 0.14,
      glowAlpha: 0,
      eyelidHalf: 0,
      armRCurl: 0, // Seamless anatomical inward arm curl (0..1, zero broken elbow cut!)
      armLSway: 0,
      kneeBend: 0,
      legSway: 0,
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
        stopWaistVideo();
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
      // Dedicated waist-string hotspot -> seamlessly play Codex waist-tease video if present!
      const hitWaistString =
        typeof clientRelX === "number" &&
        typeof clientRelY === "number" &&
        clientRelX >= 0.41 &&
        clientRelX <= 0.65 &&
        clientRelY >= 0.46 &&
        clientRelY <= 0.63;
      if (hitWaistString) {
        tryPlayWaistVideo();
      } else if (videoPlaying) {
        stopWaistVideo();
      }
      activeZone = z;
      actionElapsed = 0;
      actionDuration = ZONE_META[z].duration;
      quiverBoost = z === "chest" ? 1.0 : z === "waist" || z === "thighs" ? 0.8 : 0.58;
      // Sudden Hydro Slime pop-in + reset 5-second auto-disappear countdown on every click!
      slimePopTarget = 1.0;
      slimeTarget = 1.0;
      slimeIdleRemaining = 5.0;
      sprayTimer = 1.3;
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
      // Strictly anatomical unbroken biomechanics ("严格遵循人体结构以及人物动态")
      let armRCurl = Math.sin(t * 1.0) * 0.06 + hoverEnergy * 0.22;
      let armLSway = Math.sin(t * 1.05) * 4.5 + hoverEnergy * 5;
      let kneeBend = 0.06 + 0.04 * Math.sin(t * 0.9) + hoverEnergy * 0.12;
      let legSway = Math.sin(t * 0.72) * 0.28 + smoothPx * 0.28;

      if (activeZone) {
        const meta = ZONE_META[activeZone];
        const u = clamp(actionElapsed / actionDuration, 0, 1);
        const env = intimacyHoldEnvelope(u, meta.holdEnd);
        glowAlpha = env;
        blush = Math.max(blush, 0.34 + env * 0.62);
        squeeze += env * 0.72;
        eyelidHalf = env * 0.26;

        if (activeZone === "head") {
          scale += env * 0.036;
          hipY += env * 8;
          tiltDeg += env * -1.4;
          breathExtra += env * 0.016;
          silkGustL += env * -26;
          silkGustR += env * 18;
          armRCurl = env * 0.85;
          armLSway += env * 10;
          kneeBend += env * 0.36;
          legSway += env * -0.4;
        } else if (activeZone === "chest") {
          tiltDeg += env * -1.8;
          hipX += env * -6;
          hipY += env * 6;
          breathExtra += env * 0.025;
          silkGustL += env * -32;
          silkGustR += env * 26;
          armRCurl = env * 1.0;
          armLSway += env * -10;
          kneeBend += env * 0.52;
          legSway += env * -0.45;
        } else if (activeZone === "waist") {
          hipX += env * 10;
          hipY += env * 10;
          tiltDeg += env * -1.8;
          silkGustL += env * -48;
          silkGustR += env * 42;
          armRCurl = env * 0.82;
          armLSway += env * 8;
          kneeBend += env * 0.62;
          legSway += env * 0.55;
        } else if (activeZone === "thighs") {
          hipY += env * 12;
          scale += env * 0.02;
          tiltDeg += env * 1.4;
          breathExtra += env * 0.018;
          silkGustL += env * -38;
          silkGustR += env * 34;
          armRCurl = env * 0.75;
          armLSway += env * 7;
          kneeBend += env * 0.78;
          legSway += env * -0.6;
        } else if (activeZone === "ankles") {
          hipX += env * -8;
          hipY += env * 8;
          tiltDeg += env * -1.2;
          silkGustL += env * -30;
          silkGustR += env * 48;
          armRCurl = env * 0.7;
          kneeBend += env * 0.55;
          legSway += env * 0.45;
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
      springs.setTarget("armRCurl", armRCurl);
      springs.setTarget("armLSway", armLSway);
      springs.setTarget("kneeBend", kneeBend);
      springs.setTarget("legSway", legSway);

      springs.step(dt, 32, 9.5);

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
        armRCurl: springs.get("armRCurl"),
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
      // Strictly anatomical human skeletal kinematics (feet grounded, coupled pelvis drop + knee bend, spine S-curve, unbroken arm curl!)
      const groundPin = smoothstep(1175, 950, v);
      const hipZone = smoothstep(1175, 600, v);
      const chestZone = smoothstep(560, 320, v);
      const headZone = smoothstep(300, 180, v);

      // 1) Coupled Pelvis Drop + Contrapposto Spine S-Curve (head stabilizes naturally against hip sway!)
      let dx = p.legSway * 7.5 * hipZone - p.legSway * 2.8 * chestZone + p.hipX * 0.25 * chestZone;
      let dy = p.kneeBend * 10.5 * hipZone + p.breath * -2.2 * chestZone + p.breath * -0.8 * headZone;

      // 2) Grounded Knee Flexion preserving femur/tibia proportions (feet anchored strictly to floor!)
      const distKneeL = Math.hypot((u - 405) * 1.15, (v - 865) * 0.68);
      const infKneeL = Math.exp(-(distKneeL * distKneeL) / (2 * 135 * 135)) * groundPin;
      dx += (-p.kneeBend * 14 + p.legSway * 10) * infKneeL;
      dy += p.kneeBend * 9 * infKneeL;

      const distKneeR = Math.hypot((u - 575) * 1.15, (v - 865) * 0.68);
      const infKneeR = Math.exp(-(distKneeR * distKneeR) / (2 * 130 * 130)) * groundPin;
      dx += (p.kneeBend * 11 + p.legSway * 9) * infKneeR;
      dy += p.kneeBend * 8 * infKneeR;

      // 3) Left Raised Arm natural breathing float around shoulder/elbow (0 seams!)
      const distArmL = Math.hypot(u - 285, v - 225);
      const infArmL = Math.exp(-(distArmL * distArmL) / (2 * 120 * 120)) * smoothstep(375, 290, u) * smoothstep(365, 260, v);
      dx += -p.armLSway * 0.55 * infArmL;
      dy += p.armLSway * 0.85 * infArmL;

      const distHandL = Math.hypot(u - 395, v - 130);
      const infHandL = Math.exp(-(distHandL * distHandL) / (2 * 80 * 80)) * smoothstep(190, 130, v);
      dy += p.armLSway * 0.5 * infHandL;

      // 4) Unbroken Right Arm smooth anatomical inward curl & lift (shoulder -> elbow -> hand, 0 broken elbow!)
      const distForearmR = Math.hypot((u - 645) * 1.2, (v - 620) * 0.68);
      const infForearmR = Math.exp(-(distForearmR * distForearmR) / (2 * 115 * 115)) * smoothstep(580, 628, u) * smoothstep(420, 520, v);
      dx += -p.armRCurl * 16 * infForearmR;
      dy += -p.armRCurl * 12 * infForearmR;

      return [u + dx, v + dy];
    }

    function drawArticulatedBody(img, p) {
      drawSilkMesh(ctx, img, BODY_US, BODY_VS, (u, v) => deformBodyPoint(u, v, p));
    }

    // Amorphous translucent wet-jelly Monster-Manual floor slime with melted puddle skirt (pops in on click, auto-fades after 5s!)
    function drawHydroSlimeCreature(p) {
      if (slimePop <= 0.02) return;
      const spraying = sprayTimer > 0;
      const popElastic = slimePop < 0.85 ? Math.sin(slimePop * Math.PI * 0.65) * 1.14 : 1.0 + Math.sin(t * 3.2) * 0.03;
      const squishCycle = spraying
        ? Math.sin(clamp((1.3 - sprayTimer) / 0.45, 0, 1) * Math.PI) * 0.20
        : Math.sin(t * 3.8) * 0.045;
      const sx = popElastic * (1 + squishCycle);
      const sy = popElastic * (1 - squishCycle * 0.82);
      const cx = 724;
      const baseY = 1154;

      ctx.save();
      ctx.globalAlpha = clamp(slimePop * 1.18, 0, 1);

      // Pop-in splash ripple ring on floor right when it suddenly appears!
      if (slimePop < 0.95) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, 1156, 34 + slimePop * 96, 9 + slimePop * 22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(148, 238, 255, ${(1 - slimePop) * 0.85})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.translate(cx, baseY);
      ctx.scale(sx, sy);

      // Melted wavy translucent watery puddle skirt spreading organically on floor
      const wob = Math.sin(t * 2.4) * 3.5;
      const puddlePts = [
        [-106, -4 + wob * 0.4],
        [-84, -20],
        [-58, -14],
        [0, -24],
        [62, -16],
        [94, -18 - wob * 0.3],
        [112, 2 + wob * 0.4],
        [82, 16],
        [36, 12 - wob * 0.3],
        [0, 22 + wob * 0.4],
        [-42, 14],
        [-88, 18 - wob * 0.4],
      ];
      ctx.save();
      drawClosedCatmull(ctx, puddlePts);
      const pg = ctx.createRadialGradient(-8, -4, 14, 0, 2, 116);
      pg.addColorStop(0, "rgba(74, 198, 252, 0.46)");
      pg.addColorStop(0.65, "rgba(128, 226, 255, 0.30)");
      pg.addColorStop(1, "rgba(182, 246, 255, 0.16)");
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = "rgba(192, 246, 255, 0.62)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Amorphous translucent wet-jelly slime dome (Monster Manual + pastel aqua glow!)
      const domePts = [
        [-86, 0],
        [-74, -22],
        [-64, -56 + wob * 0.4],
        [-38, -96 - wob * 0.5],
        [-2, -110 + wob * 0.4],
        [36, -94 - wob * 0.3],
        [64, -52 + wob * 0.5],
        [78, -16],
        [86, 2],
        [44, 12],
        [0, 14],
        [-48, 10],
      ];
      ctx.save();
      ctx.shadowColor = "rgba(76, 206, 255, 0.48)";
      ctx.shadowBlur = 18;
      drawClosedCatmull(ctx, domePts);
      const dg = ctx.createRadialGradient(-16, -68, 10, 0, -34, 98);
      dg.addColorStop(0, "rgba(218, 254, 254, 0.54)");
      dg.addColorStop(0.42, "rgba(86, 204, 252, 0.46)");
      dg.addColorStop(0.82, "rgba(32, 134, 224, 0.54)");
      dg.addColorStop(1, "rgba(18, 96, 186, 0.46)");
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "rgba(188, 246, 255, 0.72)";
      ctx.stroke();
      ctx.restore();

      // Internal pale aqua-mint gelatinous core glow
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const coreG = ctx.createRadialGradient(-6, -48, 6, 0, -40, 58);
      coreG.addColorStop(0, "rgba(196, 254, 248, 0.58)");
      coreG.addColorStop(0.6, "rgba(74, 206, 255, 0.28)");
      coreG.addColorStop(1, "rgba(40, 150, 240, 0)");
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, -42, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Trapped glossy internal air bubbles (Monster Manual translucent jelly realism)
      [
        [-24, -42, 5.2],
        [18, -58, 3.8],
        [34, -26, 6.2],
        [-42, -18, 4.4],
        [4, -24, 3.2],
        [-10, -76, 2.8],
        [52, -8, 3.4],
      ].forEach(([bx, by, br], idx) => {
        const floatY = Math.sin(t * 1.9 + idx * 1.3) * 2.2;
        ctx.beginPath();
        ctx.arc(bx, by + floatY, br, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(220, 252, 255, 0.24)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.beginPath();
        ctx.arc(bx - br * 0.35, by + floatY - br * 0.35, Math.max(0.9, br * 0.3), 0, Math.PI * 2);
        ctx.fill();
      });

      // Broad glossy anime dome specular highlight + melted puddle wet glints
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.beginPath();
      ctx.ellipse(-26, -78, 22, 9.0, -0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(22, -82, 8.5, 4.0, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-66, 2, 12, 3.6, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(58, 4, 11, 3.4, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Bottom inner caustic crescent
      ctx.beginPath();
      ctx.arc(0, -18, 56, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.strokeStyle = "rgba(222, 252, 255, 0.66)";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.stroke();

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
      const [hx, hy] = deformBodyPoint(430, 240, p);
      const hdx = hx - 430;
      const hdy = hy - 240;
      const restrain = clamp(slimeAppear * 1.15, 0, 1);

      // 1) Flushed Cheeks, Nose Bridge & Collarbone ("脸色潮红") anchored to head mesh offset
      if (p.blush > 0.04 || restrain > 0.04) {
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
        const aCheek = clamp(Math.max(p.blush * 0.58, restrain * 0.68), 0, 0.72);
        drawFlushOval(398, 250, 15, 8.5, -16, aCheek);
        drawFlushOval(452, 234, 17, 9.5, -15, aCheek);
        drawFlushOval(424, 241, 13, 6.5, -15, aCheek * 0.60);
        drawFlushOval(488, 304, 38, 16, -6, aCheek * 0.55);
        drawFlushOval(470, 368, 36, 22, 0, aCheek * 0.44);
        drawFlushOval(566, 356, 36, 22, 0, aCheek * 0.44);
        ctx.restore();
      }

      // 2) Restrained / Enduring Expression ("隐忍表情"): soft half-lidded gaze, furrowed brow shadow, glistening eye rim, tightened lips & tiny temple sweat bead (ZERO harsh black bars!)
      if (restrain > 0.05) {
        ctx.save();
        ctx.translate(hdx, hdy);

        // Soft warm-skin upper eyelid shadow gently half-lowering his gaze ("微眯隐忍眼神")
        const lidA = restrain * 0.72;
        const drawSoftLid = (ex, ey, rx, ry, rotDeg) => {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate((rotDeg * Math.PI) / 180);
          const g = ctx.createLinearGradient(0, -ry, 0, ry * 0.85);
          g.addColorStop(0, `rgba(176, 114, 82, ${lidA})`);
          g.addColorStop(0.55, `rgba(148, 86, 60, ${lidA * 0.78})`);
          g.addColorStop(1, "rgba(148, 86, 60, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, -ry * 0.25, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          // Subtle glistening lower-eye moisture sheen ("含水微颤")
          ctx.fillStyle = `rgba(255, 248, 244, ${restrain * 0.70})`;
          ctx.beginPath();
          ctx.ellipse(1.5, ry * 0.72, rx * 0.36, 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        drawSoftLid(397, 239, 10.5, 5.2, -16);
        drawSoftLid(449, 222, 11.5, 5.4, -15);

        // Subtle knitted inner-brow furrow shadow ("微蹙眉头")
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        const drawFurrow = (fx, fy, rx, ry, rotDeg) => {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate((rotDeg * Math.PI) / 180);
          const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, rx);
          g.addColorStop(0, `rgba(92, 46, 32, ${restrain * 0.52})`);
          g.addColorStop(1, "rgba(92, 46, 32, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        drawFurrow(415, 224, 9.5, 4.2, -26);
        drawFurrow(432, 218, 9.5, 4.2, 8);
        // Tightened slightly-parted restrained mouth shadow ("轻抿屏息")
        drawFurrow(436, 267, 8.0, 3.2, -15);
        ctx.restore();

        // Delicate translucent sweat bead sliding gently down right cheek/temple ("隐忍微汗")
        const sweatSlide = (t * 6.5) % 14;
        const sweatA = restrain * Math.sin(clamp(sweatSlide / 14, 0, 1) * Math.PI);
        if (sweatA > 0.05) {
          const sx = 466 - sweatSlide * 0.14;
          const sy = 238 + sweatSlide;
          ctx.save();
          ctx.globalAlpha = sweatA * 0.88;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 5.2);
          ctx.bezierCurveTo(sx + 2.8, sy - 1.0, sx + 2.6, sy + 3.2, sx, sy + 3.8);
          ctx.bezierCurveTo(sx - 2.6, sy + 3.2, sx - 2.8, sy - 1.0, sx, sy - 5.2);
          ctx.closePath();
          ctx.fillStyle = "rgba(218, 248, 255, 0.52)";
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
          ctx.lineWidth = 0.85;
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
          ctx.beginPath();
          ctx.arc(sx - 0.8, sy + 0.6, 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }
    }

    function drawTentaclesBack(p) {
      if (slimeAppear <= 0.04) return;
      const a = slimeAppear * 0.92;
      // Bottom-to-top sequential slime residue behind limbs (NO outward restraint bands!)
      const gCalf = smoothstep(0.08, 0.44, slimeAppear);
      const gThigh = smoothstep(0.32, 0.72, slimeAppear);
      const gChest = smoothstep(0.58, 0.96, slimeAppear);

      if (gCalf > 0.04) {
        const calfBackRaw = [
          [534, 890],
          [612, 892],
          [620, 976],
          [606, 1084],
          [546, 1108],
          [530, 996],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(calfBackRaw, 1108, gCalf, t, 2.8, 4.2, 3.7),
          [{ pts: animateFluidPts([[604, 922], [598, 1028]], t, 2.0, 3.0, 3.8), w: 5.5 }],
          [{ blob: [610, 960, 4.2, 14, 4] }],
          [[600, 965, 2.0]],
          a * 0.86,
          t + 1.2
        );
      }
      if (gThigh > 0.04) {
        const thighBackRaw = [
          [496, 672],
          [512, 728],
          [482, 814],
          [440, 868],
          [398, 844],
          [452, 722],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(thighBackRaw, 868, gThigh, t, 3.0, 4.0, 2.1),
          [{ pts: animateFluidPts([[490, 726], [460, 812]], t, 2.0, 2.8, 2.3), w: 5.5 }],
          [{ blob: [496, 742, 4.5, 12, 16] }],
          [[480, 756, 2.0]],
          a * 0.84,
          t + 0.5
        );
      }
      if (gChest > 0.04) {
        const torsoBackRaw = [
          [404, 340],
          [606, 338],
          [618, 378],
          [612, 418],
          [598, 448],
          [410, 450],
          [398, 412],
          [396, 374],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(torsoBackRaw, 452, gChest, t, 2.6, 3.6, 1.1),
          null,
          [
            { blob: [404, 384, 5.2, 12, -6] },
            { blob: [610, 382, 5.2, 12, 6] },
          ],
          [[606, 410, 2.2]],
          a * 0.80,
          t + 0.2
        );
      }
    }

    function drawTentaclesFront(p) {
      if (slimeAppear <= 0.04) return;
      const sq = p.squeeze;
      // Strict BOTTOM-TO-TOP climbing sequence: Calf (1st) -> Thigh (2nd) -> Chest/Torso (3rd)!
      const pCalfTent = smoothstep(0.02, 0.36, slimeAppear);
      const pCalfSlime = smoothstep(0.10, 0.46, slimeAppear);
      const pThighTent = smoothstep(0.24, 0.64, slimeAppear);
      const pThighSlime = smoothstep(0.34, 0.74, slimeAppear);
      const pChestTent = smoothstep(0.50, 0.90, slimeAppear);
      const pChestSlime = smoothstep(0.58, 0.98, slimeAppear);

      const dyL = p.pecL_dy * 0.7 - sq * 3.5;
      const dyR = p.pecR_dy * 0.7 - sq * 3.5;
      const dripSwing = Math.sin(t * 1.6) * 5.0;
      const glueA = slimeAppear * 0.94;

      // 1) STAGE 1 (BOTTOM): RIGHT CALF SLIME RESIDUE + OCTOPUS TENTACLE CLIMBING UP FROM FLOOR SLIME!
      if (pCalfSlime > 0.04) {
        const rightCalfWrapRaw = [
          [550, 896],
          [598, 902],
          [608, 962],
          [602, 1028],
          [592, 1094 + dripSwing * 0.5],
          [578, 1072],
          [570, 1126 + dripSwing * 0.7],
          [558, 1084],
          [544, 1106 + dripSwing * 0.4],
          [542, 1034],
          [540, 964],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(rightCalfWrapRaw, 1122, pCalfSlime, t, 2.6, 4.2, 5.0),
          [
            { pts: animateFluidPts([[554, 926], [556, 998], [566, 1072]], t, 2.0, 3.2, 5.1), w: 5.5 },
            { pts: animateFluidPts([[592, 932], [590, 1006], [582, 1074]], t, 1.8, 3.0, 5.3), w: 5.0 },
          ],
          [
            { blob: [562, 934, 6.8, 11.5, -6] },
            { blob: [586, 986, 5.5, 10.0, 5] },
            { blob: [570, 1106 + dripSwing * 0.5, 3.4, 7.6, 2] },
            { blob: [588, 1076 + dripSwing * 0.4, 2.8, 5.8, -4] },
          ],
          [
            [574, 944, 2.4],
            [566, 1004, 2.1],
            [582, 1038, 1.9],
          ],
          pCalfSlime * 0.96,
          t + 2.2
        );
        drawGlueBeadDrip(ctx, 570, 1122 + dripSwing * 0.5, 20 + 8 * (0.5 + 0.5 * Math.sin(t * 1.3 + 2.4)), 4.6 * pCalfSlime, pCalfSlime * 0.92);
        drawGlueBeadDrip(ctx, 548, 1102 + dripSwing * 0.4, 15 + 6 * (0.5 + 0.5 * Math.cos(t * 1.1 + 0.4)), 3.6 * pCalfSlime, pCalfSlime * 0.88);
      }
      if (pCalfTent > 0.04) {
        const c1 = Math.sin(t * 1.95) * 5.0 * pCalfTent;
        const c2 = Math.sin(t * 1.95 - 1.1) * 6.5 * pCalfTent;
        const c3 = Math.sin(t * 1.95 - 2.2) * 5.5 * pCalfTent;
        drawBiolumTentacle(
          ctx,
          [
            [704, 1112],
            [638, 1044 + c1 * 0.6],
            [564, 1006 + c1],
            [542, 946 + c2 * 0.7],
            [594, 912 + c2],
            [616, 868 + c3],
          ],
          15.5,
          4.4,
          slimeAppear * 0.96,
          t,
          0.62,
          1,
          pCalfTent
        );
      }

      // 2) STAGE 2 (MIDDLE): LEFT THIGH SLIME RESIDUE + OCTOPUS TENTACLE CLIMBING UP & CURLING BETWEEN THIGHS!
      if (pThighSlime > 0.04) {
        const leftThighWrapRaw = [
          [454, 666],
          [494, 682],
          [484, 738],
          [464, 796],
          [450, 846 + dripSwing * 0.6],
          [436, 824],
          [424, 878 + dripSwing * 0.8],
          [410, 834],
          [396, 862 + dripSwing * 0.5],
          [398, 796],
          [422, 728],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(leftThighWrapRaw, 872, pThighSlime, t, 2.8, 4.4, 3.5),
          [
            { pts: animateFluidPts([[472, 696], [450, 768], [426, 842]], t, 2.2, 3.2, 3.6), w: 6.5 },
          ],
          [
            { blob: [452, 704, 11, 4.8, -24] },
            { blob: [432, 764, 10, 4.4, -22] },
            { blob: [424, 858 + dripSwing * 0.5, 3.6, 8.0, -8] },
            { blob: [446, 828 + dripSwing * 0.4, 3.0, 6.2, -10] },
          ],
          [
            [452, 732, 2.5],
            [436, 786, 2.2],
            [422, 836, 2.0],
          ],
          pThighSlime * 0.96,
          t + 1.5
        );
        drawGlueBeadDrip(ctx, 424, 874 + dripSwing * 0.5, 22 + 9 * (0.5 + 0.5 * Math.sin(t * 1.35 + 0.8)), 4.8 * pThighSlime, pThighSlime * 0.94);
        drawGlueBeadDrip(ctx, 448, 842 + dripSwing * 0.4, 16 + 7 * (0.5 + 0.5 * Math.cos(t * 1.2 + 1.9)), 3.8 * pThighSlime, pThighSlime * 0.90);
      }
      if (pThighTent > 0.04) {
        const s0 = Math.sin(t * 2.05) * 4.5 * pThighTent;
        const s1 = Math.sin(t * 2.05 - 1.0) * 7.5 * pThighTent;
        const s2 = Math.sin(t * 2.05 - 2.0) * 8.5 * pThighTent;
        const s3 = Math.sin(t * 2.05 - 3.0) * 7.5 * pThighTent;
        const s4 = Math.sin(t * 2.05 - 4.0) * 6.0 * pThighTent;
        drawBiolumTentacle(
          ctx,
          [
            [416, 858],
            [442, 796 + s0 * 0.5],
            [444, 740 + s0],
            [482, 704 + s1],
            [514, 682 + s2 * 0.7],
            [534, 690 + s4 * 0.6],
          ],
          15.0,
          4.8,
          slimeAppear * 0.98,
          t,
          0.25,
          -1,
          pThighTent
        );
      }

      // 3) STAGE 3 (TOP): TORSO/CHEST SLIME RESIDUE + OCTOPUS TENTACLE CLIMBING UP RIBS & CHEST!
      if (pChestSlime > 0.04) {
        const torsoGlueRaw = [
          [422, 336 + dyL * 0.3],
          [466, 330 + dyL * 0.4],
          [512, 342 + dyL * 0.4],
          [558, 324 + dyR * 0.3],
          [598, 336 + dyR * 0.3],
          [610, 368 + dyR * 0.5],
          [604, 404 + dyR * 0.7],
          [590, 434 + dyR * 0.8],
          [578, 476 + dyR + dripSwing * 0.7],
          [564, 432 + dyR * 0.8],
          [546, 446 + dyR * 0.8],
          [534, 492 + dyL + dripSwing * 0.9],
          [520, 438 + dyL * 0.7],
          [498, 448 + dyL * 0.8],
          [482, 498 + dyL + dripSwing],
          [466, 442 + dyL * 0.8],
          [446, 456 + dyL * 0.8],
          [434, 488 + dyL + dripSwing * 0.6],
          [418, 436 + dyL * 0.7],
          [404, 404 + dyL * 0.6],
          [408, 366 + dyL * 0.4],
        ];
        drawJellySheet(
          ctx,
          pourFromTopPts(torsoGlueRaw, 492, pChestSlime, t, 2.6, 4.2, 1.8),
          [
            { pts: animateFluidPts([[420, 406 + dyL * 0.7], [468, 418 + dyL * 0.9], [510, 404 + dyL * 0.7]], t, 2.2, 2.8, 2.1), w: 7.5 },
            { pts: animateFluidPts([[532, 400 + dyR * 0.7], [568, 396 + dyR * 0.7], [600, 376 + dyR * 0.5]], t, 2.2, 2.6, 2.5), w: 6.5 },
            { pts: animateFluidPts([[514, 348], [516, 410]], t, 1.4, 2.2, 1.9), w: 5.5 },
          ],
          [
            { blob: [446, 354 + dyL * 0.6, 14, 5.0, -12] },
            { blob: [560, 342 + dyR * 0.6, 13, 4.6, 14] },
            { blob: [480, 476 + dyL + dripSwing * 0.7, 3.8, 8.5, 4] },
            { blob: [533, 472 + dyL + dripSwing * 0.6, 3.4, 7.5, -3] },
            { blob: [576, 458 + dyR + dripSwing * 0.5, 3.2, 6.8, 6] },
            { blob: [434, 468 + dyL + dripSwing * 0.4, 3.0, 6.2, -5] },
          ],
          [
            [452, 406 + dyL, 2.6],
            [515, 376 + dyL, 2.2],
            [568, 394 + dyR, 2.4],
            [482, 456 + dyL, 1.9],
          ],
          pChestSlime * 0.96,
          t + 0.6
        );
        if (pChestSlime > 0.35) {
          drawGlueBeadDrip(ctx, 482, 494 + dyL + dripSwing * 0.7, 22 + 9 * (0.5 + 0.5 * Math.sin(t * 1.4)), 5.4 * pChestSlime, pChestSlime * 0.94);
          drawGlueBeadDrip(ctx, 534, 488 + dyL + dripSwing * 0.6, 18 + 8 * (0.5 + 0.5 * Math.cos(t * 1.2 + 1.1)), 4.6 * pChestSlime, pChestSlime * 0.90);
          drawGlueBeadDrip(ctx, 578, 472 + dyR + dripSwing * 0.5, 16 + 7 * (0.5 + 0.5 * Math.sin(t * 1.5 + 2.0)), 4.2 * pChestSlime, pChestSlime * 0.88);
        }
      }
      if (pChestTent > 0.04) {
        const rw1 = Math.sin(t * 2.1) * 4.5 * pChestTent;
        const rw2 = Math.sin(t * 2.1 - 1.2) * 6.0 * pChestTent;
        const rw3 = Math.sin(t * 2.1 - 2.3) * 5.0 * pChestTent;
        drawBiolumTentacle(
          ctx,
          [
            [616, 548],
            [608, 480 + rw1 * 0.5],
            [578, 430 + rw2 * 0.6],
            [528, 418 + rw2],
            [474, 426 + rw3],
            [440, 404 + rw3 * 0.7],
          ],
          13.0,
          4.2,
          glueA * 0.95,
          t,
          0.75,
          1,
          pChestTent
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
      // Auto-fade Hydro Slime & body slime 5s after last mouse click!
      if (slimeIdleRemaining > 0) {
        slimeIdleRemaining = Math.max(0, slimeIdleRemaining - dt);
        if (slimeIdleRemaining <= 0) {
          slimePopTarget = 0.0;
          slimeTarget = 0.0;
        }
      }
      const popRate = slimePopTarget > slimePop ? 6.5 : 3.2;
      const appearRate = slimeTarget > slimeAppear ? 0.78 : 2.2;
      slimePop += (slimePopTarget - slimePop) * Math.min(1, dt * popRate);
      slimeAppear += (slimeTarget - slimeAppear) * Math.min(1, dt * appearRate);
      if (slimePop < 0.01 && slimePopTarget === 0) slimePop = 0;
      if (slimeAppear < 0.01 && slimeTarget === 0) slimeAppear = 0;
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

      // 5) Cheek/Collarbone Blush ("脸色潮红")
      drawBlushAndEyes(p);

      // 6) Q-Bouncy Translucent Blue Jelly ONLY on Chest, Left Thigh (with 1 supple bioluminescent tentacle) & Right Calf
      drawTentaclesFront(p);

      // 6b) Crisp Gold & Sapphire Nipple Piercings drawn cleanly so metallic glints shine clearly right through the clear glue!
      const charmSwing = Math.sin(t * 2.6) * 0.14 + (p.pecL_dy * 0.03);
      drawNippleStud(ctx, 464 + tdx, 381 + tdy, p.pecL_dy, p.pecScaleY, charmSwing);
      drawNippleStud(ctx, 581 + tdx, 363 + tdy, p.pecR_dy, p.pecScaleY, -charmSwing * 0.9);

      // 7) Bigger, More Transparent Genshin Hydro Slime Creature (pops in suddenly on click!) + Spray Jets
      drawHydroSlimeCreature(p);
      drawSlimeSprayJets(dt);

      // 8) Glows, Starlights & Floating Particles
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
