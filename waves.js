(() => {
  const canvas = $("canvas"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    x = 0.68,
    y = 0.5,
    tx = x,
    ty = y,
    phase = 0,
    prev = 0,
    energy = 0,
    ripple = -5,
    now = 0;
  function resize() {
    const scale = Math.min(devicePixelRatio, 1.25);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.scale(scale, scale);
    draw();
  }
  function follow(e) {
    tx = e.clientX / w;
    ty = e.clientY / h;
  }
  addEventListener("pointermove", follow);
  addEventListener("pointerdown", (e) => {
    follow(e);
    ripple = now;
  });
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#087069");
    g.addColorStop(0.4, "#2ddac4");
    g.addColorStop(0.67, "#96fff9");
    g.addColorStop(1, "#139887");
    ctx.strokeStyle = g;
    const count = w < 650 ? 42 : 70;
    for (let i = 0; i < count; i++) {
      const t = i / count,
        a = phase * 0.62 + t * 2.9;
      ctx.beginPath();
      for (let j = 0; j <= 130; j++) {
        const u = j / 130,
          d = u - x;
        const lift = Math.exp(-d * d * 12);
        const wave =
          0.17 * Math.sin(u * 6 + a) +
          0.065 * Math.cos(u * 11 - phase + t * 4) +
          0.28 * (t - 0.5);
        const pulse = Math.exp(-8 * (Math.abs(d) - (now - ripple) * 0.55) ** 2);
        const v =
          0.48 +
          wave * (1 + energy * 0.24) +
          (y - 0.5) * lift * 0.83 +
          0.06 * pulse * Math.sin(24 * d - a);
        ctx.lineTo(w * u, h * v);
      }
      ctx.lineWidth = i % 12 === 0 ? 1.15 : 0.68;
      ctx.globalAlpha =
        0.11 + 0.43 * Math.pow(0.5 + 0.5 * Math.cos(t * 16 + phase), 4);
      ctx.stroke();
    }
    ctx.fillStyle = "#79ffed";
    for (let j = 0; j < 86; j++) {
      const u = (j * 0.618 + phase * 0.016) % 1;
      ctx.globalAlpha = 0.21 + 0.2 * Math.sin(phase + j);
      ctx.beginPath();
      ctx.arc(
        w * u,
        h * (0.48 + 0.32 * Math.sin(j * 8 + phase * 0.56)),
        0.6 + (j % 3) * 0.35,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  function frame(ms) {
    if (!reduced.matches && ms - prev > 31) {
      const dt = Math.min(0.06, (ms - prev) / 1000);
      prev = ms;
      now += dt;
      energy += ((audio.paused ? 0 : 1) - energy) * 0.09;
      phase += dt * (0.21 + 0.38 * energy);
      x += (tx - x) * 0.085;
      y += (ty - y) * 0.085;
      draw();
    }
    requestAnimationFrame(frame);
  }
  addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
})();
