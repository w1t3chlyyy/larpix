(() => {
  const canvas = $("#aura"),
    ctx = canvas.getContext("2d"),
    toggle = $("#light");
  let enabled =
    localStorage.motion !== "off" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ac, analyser, bins, source, element;
  function wake() {
    if (!enabled) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        analyser = ac.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.36;
        bins = new Float32Array(analyser.frequencyBinCount);
      }
      if (ac.state === "suspended") ac.resume().catch(() => {});
    } catch {}
  }
  for (const e of ["pointerdown", "keydown", "touchend"])
    window.addEventListener(e, wake, { capture: true, passive: true });
  window.listenBass = () => {
    if (element === audio || !enabled || !audio.crossOrigin) return;
    wake();
    if (!analyser || ac.state !== "running") return;
    try {
      const next = ac.createMediaElementSource(audio);
      next.connect(ac.destination);
      next.connect(analyser);
      source?.disconnect();
      source = next;
      element = audio;
    } catch {}
  };
  let envelope = 0,
    average = 0.08;
  function bass() {
    if (
      !enabled ||
      audio.paused ||
      audio.muted ||
      !analyser ||
      element !== audio
    )
      return 0;
    analyser.getFloatFrequencyData(bins);
    const binHz = ac.sampleRate / analyser.fftSize;
    let power = 0;
    for (let k = Math.ceil(35 / binHz); k <= Math.floor(145 / binHz); k++)
      power += 10 ** (bins[k] / 10);
    const strength = Math.sqrt(power);
    average += 0.05 * (strength - average);
    return Math.min(1, strength * 3.4 + Math.max(0, strength - average) * 9);
  }
  function update() {
    toggle.classList.toggle("on", enabled);
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = enabled
      ? "Отключить реакцию на бас"
      : "Включить реакцию на бас";
    if (enabled && !audio.paused) window.listenBass();
    redraw = true;
  }
  toggle.onclick = () => {
    enabled = !enabled;
    localStorage.motion = enabled ? "on" : "off";
    update();
  };
  let redraw = true,
    w,
    h,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    phase = 0,
    previous = 0;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    redraw = true;
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    },
    { passive: true },
  );
  // Each crystal has a bevel along its spine and a second, darker face.
  const facets = [
    [-0.91, -0.38, 0.18, 0.17, 0],
    [-0.77, 0.07, -0.05, 0.14, 0],
    [-0.7, 0.46, -0.19, 0.19, 1],
    [-0.38, -0.75, 0.29, 0.14, 1],
    [0.18, -0.81, -0.23, 0.19, 0],
    [0.79, -0.59, -0.19, 0.21, 1],
    [0.98, -0.11, 0.09, 0.17, 0],
    [0.83, 0.43, -0.15, 0.19, 1],
    [0.49, 0.62, 0.2, 0.14, 0],
    [-0.97, 0.27, 0.23, 0.13, 0],
    [-0.62, -0.65, -0.15, 0.12, 0],
    [0.56, -0.73, 0.18, 0.1, 1],
    [0.91, 0.2, -0.15, 0.1, 0],
    [-0.77, 0.54, 0.17, 0.09, 1],
    [0.08, 0.63, 0.11, 0.18, 1],
    [-0.84, -0.13, -0.22, 0.08, 1],
    [0.74, 0.54, -0.02, 0.09, 1],
    [0.9, -0.39, 0.08, 0.065, 0],
  ];
  function face(points, colors, width) {
    const [a, b, c] = points;
    const paint = ctx.createLinearGradient(...a, ...c);
    colors.forEach((v, i) => paint.addColorStop(i / (colors.length - 1), v));
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineTo(...c);
    ctx.closePath();
    ctx.fillStyle = paint;
    ctx.fill();
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colors[0];
      ctx.stroke();
    }
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const unit = Math.min(w / 2.16, h / 1.76);
    ctx.save();
    ctx.translate(w / 2, h * 0.51);
    ctx.scale(unit, unit);
    for (const [p, c] of [
      [-0.32, "#0fe8d2"],
      [0.41, "#8248fa"],
    ]) {
      const glow = ctx.createRadialGradient(p, 0, 0, p, 0, 0.72);
      glow.addColorStop(0, c + "aa");
      glow.addColorStop(0.54, c + "45");
      glow.addColorStop(1, c + "00");
      ctx.fillStyle = glow;
      ctx.fillRect(-1.5, -1.5, 3, 3);
    }
    facets.forEach(([a, b, lean, width, v], i) => {
      const wave = Math.sin(phase + i * 3.1);
      const d = 0.91 + 0.04 * wave + envelope * (0.1 + (0.105 * (i % 3)) / 2);
      const tip = [a * d + x * 0.09, b * d + y * 0.08];
      const p = [a * 0.49 - b * lean, b * 0.49 + a * lean];
      const l = [p[0] - b * width, p[1] + a * width],
        r = [p[0] + b * width, p[1] - a * width];
      const root = [a * 0.13 + b * 0.18, b * 0.13 - a * 0.18];
      const bright = v ? "#ccafff" : "#b0fff7",
        mid = v ? "#9557ff" : "#1be6d2",
        dark = v ? "#280e5c" : "#004741";
      ctx.globalAlpha = 0.62 + wave * 0.12 + 0.24 * envelope;
      face([tip, l, root], [bright, mid, dark, "#04080c"], 0.0007);
      face([tip, r, root], [mid, dark, "#040812"], 0);
      face([tip, [l[0] * 1.13, l[1] * 1.13], l], [bright, mid, dark], 0);
      ctx.globalAlpha = 0.55 + envelope * 0.4;
      ctx.beginPath();
      ctx.moveTo(...tip);
      ctx.lineTo(...root);
      ctx.lineWidth = 0.0018;
      ctx.strokeStyle = bright;
      ctx.stroke();
    });
    ctx.restore();
  }
  function frame(ms) {
    if (
      !document.body.classList.contains("browsing") &&
      (redraw || (enabled && ms - previous >= 30))
    ) {
      const delta = Math.min(60, ms - previous);
      previous = ms;
      redraw = false;
      if (enabled) phase += delta * 0.00065;
      const signal = bass();
      envelope = enabled
        ? envelope + (signal - envelope) * (signal > envelope ? 0.82 : 0.22)
        : 0;
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      draw();
    }
    requestAnimationFrame(frame);
  }
  update();
  resize();
  requestAnimationFrame(frame);
})();
