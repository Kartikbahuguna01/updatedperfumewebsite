/* Footer: live scene — premium sunshine (god rays, bloom, lens flare), golden glints,
   drifting light dust & birds. Canvas is paused when off-screen. */
(() => {
  'use strict';
  const wrap = document.querySelector('.site-footer__live');
  if (!wrap) return;
  const panel = document.querySelector('.site-footer__panel');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = wrap.querySelector('canvas'),
    ctx = cv.getContext('2d');
  const IW = 1672,
    IH = 941,
    SUN = { x: 1668, y: 368 };
  const BOTTLES = [
    { x: 705, y: 652, r: 56 },
    { x: 830, y: 650, r: 60 },
    { x: 967, y: 648, r: 58 },
  ];
  const TAU = Math.PI * 2;
  let W = 0,
    H = 0,
    S = 1,
    OX = 0,
    OY = 0,
    DPR = 1,
    run = false,
    last = 0,
    dt = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const P = (x, y) => [OX + x * S, OY + y * S];
  function size() {
    const b = wrap.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = b.width;
    H = b.height;
    if (!W || !H) return;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    S = Math.max(W / IW, H / IH);
    OX = (W - IW * S) / 2;
    OY = (H - IH * S) / 2;
  }

  /* ---- 4-point glint: soft bloom + concave star + hairline cross flare ---- */
  function star(x, y, s, a, rot) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.0);
    g.addColorStop(0, 'rgba(255,246,214,' + a * 0.7 + ')');
    g.addColorStop(0.3, 'rgba(255,224,150,' + a * 0.26 + ')');
    g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 2.0, 0, TAU);
    ctx.fill();
    const k = s * 0.1;
    ctx.fillStyle = 'rgba(255,252,240,' + a + ')';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(k, -k, s, 0);
    ctx.quadraticCurveTo(k, k, 0, s);
    ctx.quadraticCurveTo(-k, k, -s, 0);
    ctx.quadraticCurveTo(-k, -k, 0, -s);
    ctx.fill();
    ctx.rotate(-rot);
    const L = s * 2.4,
      h = ctx.createLinearGradient(-L, 0, L, 0);
    h.addColorStop(0, 'rgba(255,236,180,0)');
    h.addColorStop(0.5, 'rgba(255,248,224,' + a * 0.55 + ')');
    h.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = h;
    ctx.fillRect(-L, -0.5, L * 2, 1);
    ctx.restore();
  }

  /* ---- sunshine: bloom, halo, anamorphic streak, god rays, lens-flare ghosts ---- */
  const GHOSTS = [
    { f: 0.28, r: 30, a: 0.085, c: '255,222,150' },
    { f: 0.5, r: 74, a: 0.05, c: '255,196,176' },
    { f: 0.68, r: 20, a: 0.11, c: '190,230,255' },
    { f: 0.86, r: 46, a: 0.06, c: '255,228,164' },
    { f: 1.0, r: 96, a: 0.04, c: '255,206,204' },
  ];
  function sun(t) {
    const [sx, sy] = P(SUN.x, SUN.y),
      br = 0.5 + 0.5 * Math.sin(t * 0.0009),
      pr = 1 + 0.06 * Math.sin(t * 0.0011);
    ctx.globalCompositeOperation = 'lighter';

    // god rays — a slowly breathing fan biased down toward the bottles
    const fan = Math.sin(t * 0.00011) * 0.035;
    for (let i = 0; i < 11; i++) {
      const a = Math.PI - 0.16 + (i - 5) * 0.13 + fan + Math.sin(t * 0.00021 + i * 1.7) * 0.025;
      const w = 0.02 + 0.022 * (0.5 + 0.5 * Math.sin(t * 0.00033 + i * 1.3));
      const L = 1750 * S,
        al = 0.042 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.0006 + i * 2.1));
      const g = ctx.createLinearGradient(sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L);
      g.addColorStop(0, 'rgba(255,238,184,' + al * 2.4 + ')');
      g.addColorStop(0.5, 'rgba(255,230,168,' + al * 0.9 + ')');
      g.addColorStop(1, 'rgba(255,230,168,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a - w) * L, sy + Math.sin(a - w) * L);
      ctx.lineTo(sx + Math.cos(a + w) * L, sy + Math.sin(a + w) * L);
      ctx.fill();
    }

    // wide warm bloom + bright core
    let r = 640 * S * pr,
      gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, 'rgba(255,238,190,.34)');
    gr.addColorStop(0.35, 'rgba(255,214,140,.14)');
    gr.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    r = 270 * S * pr;
    gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, 'rgba(255,250,230,.85)');
    gr.addColorStop(0.2, 'rgba(255,240,196,.5)');
    gr.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

    // fine halo ring
    ctx.strokeStyle = 'rgba(255,236,190,' + (0.05 + 0.05 * br) + ')';
    ctx.lineWidth = Math.max(1, 1.4 * S);
    ctx.beginPath();
    ctx.arc(sx, sy, 200 * S * pr, 0, TAU);
    ctx.stroke();

    // anamorphic streak (cinematic horizontal flare)
    const sl = 980 * S,
      sg = ctx.createLinearGradient(sx - sl, 0, sx, 0);
    sg.addColorStop(0, 'rgba(255,232,170,0)');
    sg.addColorStop(1, 'rgba(255,244,210,' + (0.26 + 0.12 * br) + ')');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sl, sy - 1.8 * S, sl, 3.6 * S);
    ctx.fillStyle = 'rgba(255,252,238,' + (0.18 + 0.1 * br) + ')';
    ctx.fillRect(sx - sl * 0.55, sy - 0.5, sl * 0.55, 1);

    // lens-flare ghosts along the sun → scene axis
    const tx = OX + IW * 0.38 * S,
      ty = OY + IH * 0.66 * S;
    GHOSTS.forEach((o, i) => {
      const x = sx + (tx - sx) * o.f + Math.sin(t * 0.0003 + i) * 6 * S,
        y = sy + (ty - sy) * o.f + Math.cos(t * 0.00027 + i) * 4 * S;
      const rr = o.r * S,
        a = o.a * (0.7 + 0.3 * Math.sin(t * 0.0008 + i * 1.9));
      const gg = ctx.createRadialGradient(x, y, rr * 0.1, x, y, rr);
      gg.addColorStop(0, 'rgba(' + o.c + ',0)');
      gg.addColorStop(0.7, 'rgba(' + o.c + ',' + a * 0.5 + ')');
      gg.addColorStop(0.92, 'rgba(' + o.c + ',' + a + ')');
      gg.addColorStop(1, 'rgba(' + o.c + ',0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, TAU);
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- light dust (rises into the sun-beams) + soft bokeh ---- */
  const motes = Array.from({ length: 54 }, () => ({
    x: R(620, IW),
    y: R(150, 780),
    v: R(3, 9),
    ph: R(0, 6.3),
    r: R(0.8, 2.2),
  }));
  const bokeh = Array.from({ length: 11 }, () => ({
    x: R(300, IW),
    y: R(260, 880),
    v: R(2, 5),
    ph: R(0, 6.3),
    r: R(12, 34),
    a: R(0.05, 0.1),
  }));
  function dust(t) {
    ctx.globalCompositeOperation = 'lighter';
    bokeh.forEach((b) => {
      b.y -= b.v * dt;
      b.x -= b.v * 0.5 * dt;
      if (b.y < 120 || b.x < 200) {
        b.x = R(900, IW);
        b.y = R(700, 900);
      }
      const [x, y] = P(b.x, b.y),
        rr = b.r * S,
        a = b.a * (0.55 + 0.45 * Math.sin(t * 0.0009 + b.ph));
      const g = ctx.createRadialGradient(x, y, rr * 0.2, x, y, rr);
      g.addColorStop(0, 'rgba(255,236,180,0)');
      g.addColorStop(0.75, 'rgba(255,230,168,' + a * 0.6 + ')');
      g.addColorStop(1, 'rgba(255,230,168,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, TAU);
      ctx.fill();
    });
    motes.forEach((m) => {
      m.x -= m.v * dt;
      m.y -= m.v * 0.35 * dt + Math.sin(t * 0.001 + m.ph) * 0.08;
      if (m.x < 560 || m.y < 120) {
        m.x = R(1300, IW + 60);
        m.y = R(260, 780);
      }
      const [x, y] = P(m.x, m.y),
        a = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.002 + m.ph)),
        q = Math.max(0, Math.min(1, (m.x - 560) / 500));
      ctx.fillStyle = 'rgba(255,238,196,' + a * q + ')';
      ctx.beginPath();
      ctx.arc(x, y, m.r * S * 1.3, 0, TAU);
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- twinkling golden sparkles across the scene ---- */
  const mk = (first) => {
    const big = Math.random() < 0.08;
    return {
      x: R(90, IW - 90),
      y: R(100, 880),
      s: big ? R(7, 10) : R(2.5, 5.5),
      L: R(2.4, 5.2),
      age: first ? R(0, 5) : 0,
      rot: R(-0.4, 0.4),
      spin: R(-0.25, 0.25),
    };
  };
  const sparks = Array.from({ length: 30 }, () => mk(true));
  function twinkle() {
    ctx.globalCompositeOperation = 'lighter';
    sparks.forEach((p, i) => {
      p.age += dt;
      if (p.age > p.L) sparks[i] = Object.assign(p, mk(false));
      const k = Math.min(1, p.age / p.L),
        a = Math.pow(Math.sin(Math.PI * k), 2.2),
        [x, y] = P(p.x, p.y);
      star(x, y, p.s * S * 1.2, a, p.rot + p.age * p.spin);
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- glass glints: a brief sparkle catching each bottle (no droplets) ---- */
  function glints(t) {
    ctx.globalCompositeOperation = 'lighter';
    BOTTLES.forEach((b, i) => {
      const per = 5200,
        ph = ((t + i * 1700) % per) / per;
      if (ph > 0.24) return;
      const a = Math.sin((ph / 0.24) * Math.PI),
        [x, y] = P(b.x + b.r * (0.3 + 0.05 * i), b.y - b.r * 0.5);
      star(x, y, (6 + 2 * (i % 2)) * S * 1.2, a, ph * 2.2);
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- birds ---- */
  let flocks = [];
  function flock(fresh) {
    const dir = Math.random() < 0.75 ? 1 : -1,
      n = 1 + Math.floor(Math.random() * 5),
      y0 = R(110, 470),
      sp = R(34, 60),
      x0 = fresh ? R(80, 1300) : dir > 0 ? -120 : IW + 120;
    flocks.push({
      dir,
      sp,
      drift: R(-5, 5),
      birds: Array.from({ length: n }, (_, i) => ({
        dx: -dir * Math.ceil(i / 2) * R(24, 32),
        dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * R(10, 16),
        ph: R(0, 6.3),
        fr: R(5.5, 8),
        sz: R(0.75, 1.25) * (1 - y0 / 1600),
      })),
      x: x0,
      y: y0,
    });
  }
  function birds(t) {
    flocks.forEach((f) => {
      f.x += f.dir * f.sp * dt;
      f.y += f.drift * dt;
      f.birds.forEach((b) => {
        b.ph += b.fr * dt;
        const glide = Math.sin(t * 0.0007 + b.dx) > 0.55 ? 0.25 : 1;
        const fl = Math.sin(b.ph) * glide,
          [x, y] = P(f.x + b.dx, f.y + b.dy + Math.sin(t * 0.0012 + b.dx) * 5),
          z = b.sz * S * 1.5;
        const w = 12 * z,
          tip = -fl * 8 * z - 1.5 * z,
          c = -3.5 * z + fl * 1.5 * z;
        ctx.strokeStyle = 'rgba(38,48,58,.82)';
        ctx.lineWidth = Math.max(1, 1.5 * z);
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x - w, y + tip);
        ctx.quadraticCurveTo(x - w * 0.5, y + c, x, y);
        ctx.quadraticCurveTo(x + w * 0.5, y + c, x + w, y + tip);
        ctx.stroke();
      });
    });
    flocks = flocks.filter((f) => f.x > -260 && f.x < IW + 260);
    if (flocks.length < 2 && Math.random() < dt * 0.35) flock(false);
  }

  function draw(now) {
    if (!W || !H) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    sun(now);
    dust(now);
    birds(now);
    twinkle();
    glints(now);
  }
  function frame(now) {
    if (!run) return;
    dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    draw(now);
    requestAnimationFrame(frame);
  }

  /* ---- sparkles on the frosted glass panel (animated in CSS) ---- */
  if (panel && !reduce && !panel.querySelector('.ftsp')) {
    [
      [0, 0, 15],
      [100, 0, 15],
      [0, 100, 13],
      [100, 100, 13],
      [50, 0, 11],
      [14, 0, 8],
      [86, 0, 8],
      [0, 38, 8],
      [100, 46, 9],
      [100, 82, 8],
      [0, 72, 9],
      [30, 100, 8],
      [72, 100, 9],
      [38, 13, 6],
      [63, 11, 6],
      [50, 21, 7],
      [22, 6, 5],
      [78, 7, 5],
    ].forEach(([x, y, s], i) => {
      const e = document.createElement('span');
      e.className = 'ftsp';
      e.setAttribute('aria-hidden', 'true');
      e.style.cssText =
        'left:' +
        x +
        '%;top:' +
        y +
        '%;--s:' +
        (s * 0.6).toFixed(1) +
        'px;animation-delay:' +
        ((i * 0.83) % 6).toFixed(2) +
        's;animation-duration:' +
        (3.6 + (i % 5) * 0.75).toFixed(2) +
        's';
      panel.appendChild(e);
    });
  }

  size();
  if (reduce) {
    // static, still-beautiful frame for reduced-motion users
    draw(600);
    new ResizeObserver(() => {
      size();
      draw(600);
    }).observe(wrap);
    return;
  }
  new ResizeObserver(size).observe(wrap);
  flock(true);
  flock(true);
  new IntersectionObserver(
    (en) => {
      const v = en[0].isIntersecting;
      if (v && !run) {
        run = true;
        last = 0;
        requestAnimationFrame(frame);
      } else if (!v) run = false;
    },
    { threshold: 0 },
  ).observe(wrap);
})();
