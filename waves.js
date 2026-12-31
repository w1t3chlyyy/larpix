(() => {
  const aura = $("#aura"),
    toggle = $("#light");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = localStorage.motion !== "off" && !motion.matches;
  function update() {
    aura.classList.toggle("still", !enabled);
    toggle.classList.toggle("on", enabled);
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = enabled ? "Остановить фон" : "Оживить фон";
  }
  toggle.onclick = () => {
    enabled = !enabled;
    localStorage.motion = enabled ? "on" : "off";
    update();
  };
  update();
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!enabled) return;
      aura.style.setProperty("--x", (e.clientX / innerWidth - 0.5) * 10 + "%");
      aura.style.setProperty("--y", (e.clientY / innerHeight - 0.5) * 12 + "%");
    },
    { passive: true },
  );
})();
