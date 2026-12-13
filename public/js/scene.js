// Animated honey scene: the hero photo + flying bees, honey drips and golden sparkles (canvas).
// Positions are fractions of the square picture (0..1) so they line up with the honeycomb.
const DRIPS = [[0.092, 0.70, 0.30], [0.245, 0.585, 0.26], [0.345, 0.585, 0.12], [0.175, 0.66, 0.2], [0.52, 0.44, 0.1]];
const PERCH = [[0.46, 0.5], [0.6, 0.3], [0.3, 0.6], [0.4, 0.58], [0.66, 0.14], [0.53, 0.42], [0.2, 0.64]];
const rnd = (a, b) => a + Math.random() * (b - a);

export function mountScene(box) {
  const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now(), visible = true, alive = true;
  const fit = () => { const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); const ro = new ResizeObserver(fit); ro.observe(box);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(box);

  // ---- bees
  const bees = [...Array(6)].map((_, i) => newBee(i));
  function newBee(i) {
    const z = rnd(0.55, 1.35);
    return { x: rnd(0.55, 1.05), y: rnd(0.1, 0.95), vx: 0, vy: 0, z, t: rnd(0, 100), state: 'fly', target: pickTarget(), wait: 0, ph: rnd(0, 6), id: i };
  }
  function pickTarget() { return Math.random() < 0.45 ? { perch: true, p: PERCH[Math.floor(Math.random() * PERCH.length)] } : { perch: false, p: [rnd(0.45, 1.1), rnd(0.05, 0.98)] }; }
  // ---- drips
  const drips = DRIPS.map(([x, y, len]) => ({ x, y, len, t: rnd(0, 1), speed: rnd(0.12, 0.22), drops: [] }));
  // ---- sparkles
  const sparks = [...Array(26)].map(() => ({ x: Math.random(), y: Math.random(), r: rnd(1, 4.5), s: rnd(0.004, 0.02), ph: rnd(0, 6) }));

  function drawBee(b, now) {
    const s = Math.max(W, H) * 0.046 * b.z, x = b.x * W, y = b.y * H;
    const dir = Math.atan2(b.vy, b.vx || 0.0001), face = b.vx < -0.0004 ? -1 : 1;
    ctx.save(); ctx.translate(x, y);
    if (b.z < 0.8) ctx.globalAlpha = 0.75;
    ctx.rotate(b.state === 'landed' ? -0.5 : Math.max(-0.6, Math.min(0.6, dir * 0.35 * face)) * face);
    ctx.scale(face, 1);
    // shadow on picture when close to comb
    // wings (flap fast in flight, slow when landed)
    const flap = b.state === 'landed' ? Math.sin(now / 160 + b.ph) * 0.25 + 0.2 : Math.abs(Math.sin(now / 18 + b.ph));
    ctx.fillStyle = 'rgba(235,245,255,.55)'; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.6;
    for (const [ox, a, sc] of [[-0.05, -1.1, 1], [0.15, -0.8, 0.8]]) { ctx.save(); ctx.translate(s * ox, -s * 0.35); ctx.rotate(a + (1 - flap) * 0.9); ctx.scale(1, 0.35 + flap * 0.65); ctx.beginPath(); ctx.ellipse(0, -s * 0.55 * sc, s * 0.32 * sc, s * 0.62 * sc, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    // abdomen
    const g = ctx.createLinearGradient(0, -s * 0.4, 0, s * 0.4); g.addColorStop(0, '#ffd166'); g.addColorStop(0.55, '#e09a1a'); g.addColorStop(1, '#9a5b08');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-s * 0.35, s * 0.05, s * 0.62, s * 0.4, 0.12, 0, 7); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(30,18,6,.88)'; for (const k of [-0.62, -0.32, -0.02]) { ctx.beginPath(); ctx.ellipse(s * k - s * 0.18, s * 0.05, s * 0.09, s * 0.5, 0.15, 0, 7); ctx.fill(); } ctx.restore();
    // thorax + head
    ctx.fillStyle = '#3b2410'; ctx.beginPath(); ctx.ellipse(s * 0.28, -s * 0.02, s * 0.3, s * 0.28, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,90,.55)'; ctx.beginPath(); ctx.ellipse(s * 0.28, -s * 0.1, s * 0.22, s * 0.12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1d1207'; ctx.beginPath(); ctx.ellipse(s * 0.62, s * 0.02, s * 0.2, s * 0.19, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1d1207'; ctx.lineWidth = Math.max(0.6, s * 0.04); ctx.beginPath(); ctx.moveTo(s * 0.7, -s * 0.12); ctx.quadraticCurveTo(s * 0.85, -s * 0.4, s * 0.95, -s * 0.35); ctx.stroke();
    for (const k of [0.1, 0.28, 0.42]) { ctx.beginPath(); ctx.moveTo(s * k, s * 0.2); ctx.lineTo(s * (k - 0.08), s * (b.state === 'landed' ? 0.5 : 0.42)); ctx.stroke(); }
    // shine
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-s * 0.4, -s * 0.18, s * 0.25, s * 0.07, 0.1, 0, 7); ctx.fill();
    ctx.restore();
  }
  function honey(x, y, w, h, a = 1) {
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, `rgba(170,90,5,${a})`); g.addColorStop(0.45, `rgba(255,196,60,${a})`); g.addColorStop(1, `rgba(190,110,10,${a})`);
    ctx.fillStyle = g; return g;
  }
  function drawDrip(d, dt) {
    d.t += dt * d.speed; const x = d.x * W, y0 = d.y * H, maxL = d.len * H;
    const phase = d.t % 1, grow = phase < 0.75 ? phase / 0.75 : 1;
    const L = maxL * (0.25 + 0.75 * grow), w = Math.max(2, W * 0.008);
    // strand
    honey(x, 0, w); ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.quadraticCurveTo(x - w * 0.35, y0 + L * 0.6, x - w * 0.3, y0 + L); ctx.lineTo(x + w * 0.3, y0 + L); ctx.quadraticCurveTo(x + w * 0.35, y0 + L * 0.6, x + w, y0); ctx.fill();
    const br = w * (0.9 + grow * 0.9); honey(x, 0, br); ctx.beginPath(); ctx.ellipse(x, y0 + L + br * 0.6, br, br * 1.25, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - br * 0.35, y0 + L + br * 0.2, br * 0.22, br * 0.4, 0, 0, 7); ctx.fill();
    if (phase > 0.75 && !d.fell) { d.fell = true; d.drops.push({ y: y0 + L + br, v: 0, r: br }); }
    if (phase < 0.75) d.fell = false;
    for (const p of d.drops) { p.v += 1600 * dt * (H / 600); p.y += p.v * dt; honey(x, 0, p.r); ctx.beginPath(); ctx.ellipse(x, p.y, p.r * 0.8, p.r * 1.3, 0, 0, 7); ctx.fill(); }
    d.drops = d.drops.filter(p => p.y < H + 20);
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    // sparkles
    for (const p of sparks) { p.y -= p.s * dt * 6; p.x += Math.sin(now / 2000 + p.ph) * 0.0004; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      const a = 0.35 + 0.35 * Math.sin(now / 700 + p.ph); const g = ctx.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, p.r * 3); g.addColorStop(0, `rgba(255,220,120,${a})`); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * 3, 0, 7); ctx.fill(); }
    for (const d of drips) drawDrip(d, dt);
    // bees: far ones first
    bees.sort((a, b) => a.z - b.z);
    for (const b of bees) {
      b.t += dt;
      if (b.state === 'landed') { b.wait -= dt; b.x += Math.sin(now / 400 + b.ph) * 0.00008; if (b.wait <= 0) { b.state = 'fly'; b.target = pickTarget(); b.vy = -0.002; } }
      else {
        const [tx, ty] = b.target.p, dx = tx - b.x, dy = ty - b.y, dist = Math.hypot(dx, dy);
        const sp = 0.09 * b.z;
        b.vx += (dx / (dist || 1) * sp - b.vx) * dt * 2.2 + Math.sin(b.t * 3.1 + b.ph) * 0.004 * dt * 60;
        b.vy += (dy / (dist || 1) * sp - b.vy) * dt * 2.2 + Math.cos(b.t * 2.3 + b.ph) * 0.004 * dt * 60;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (dist < 0.02) { if (b.target.perch) { b.state = 'landed'; b.wait = rnd(1.6, 4); b.vx = 0.0001; b.vy = 0; } else b.target = pickTarget(); }
      }
      drawBee(b, now);
    }
  }
  const loop = (now) => { if (!alive) return; if (visible && !document.hidden && document.documentElement.classList.contains('anim')) step(now); else last = now; raf = requestAnimationFrame(loop); };
  if (document.documentElement.classList.contains('anim')) raf = requestAnimationFrame(loop);
  else { for (let i = 0; i < 120; i++) step(performance.now() + i * 16); }
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
