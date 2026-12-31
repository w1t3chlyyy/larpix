// Each deck owns its network requests. Only the active deck updates the UI.
const metadata = new Map();
let initialUsed = false;
function fetchTrack(id) {
  const cached = metadata.get(id);
  if (cached && Date.now() - cached.time < 90000) return cached.request;
  const base = api + encodeURIComponent(id);
  const request = (async () => {
    for (const suffix of [
      "",
      "?app_name=Larpix",
      "?app_name=Larpix&include_stream_url=true",
    ]) {
      try {
        const res = await (id === firstId && !initialUsed && !suffix
          ? initialTrack
          : fetch(base + suffix, {
              cache: "no-store",
              signal: AbortSignal.timeout(3800),
            }));
        if (!res?.ok) continue;
        const { data } = await res.json();
        if (data.is_streamable === false || data.is_stream_gated) return [];
        const stream = data.stream;
        if (!stream?.url) continue;
        const u = new URL(stream.url);
        const urls = [u.href];
        for (const mirror of stream.mirrors || []) {
          if (typeof mirror !== "string" || !mirror.startsWith("https://"))
            continue;
          urls.push(new URL(u.pathname + u.search, mirror).href);
        }
        return [...new Set(urls)];
      } catch {
        /* Metadata endpoints can return incomplete or expired responses. */
      }
    }
    return [base + "/stream"];
  })();
  if (id === firstId) initialUsed = true;
  metadata.set(id, { time: Date.now(), request });
  if (metadata.size > 50) metadata.delete(metadata.keys().next().value);
  return request;
}
let standby, active;
function dispose(deck) {
  if (!deck) return;
  deck.dead = true;
  clearTimeout(deck.timer);
  const el = deck.el;
  el.onerror = el.oncanplay = el.onloadedmetadata = null;
  el.pause();
  el.removeAttribute("src");
  el.load();
}
function deckFor(track) {
  const el = new Audio();
  el.crossOrigin = "anonymous";
  const deck = { id: track.id, el, want: false, offset: 0 };
  el.preload = navigator.connection?.saveData ? "metadata" : "auto";
  function nextSource() {
    if (deck.dead) return;
    clearTimeout(deck.timer);
    deck.offset = el.currentTime || deck.offset;
    let url = deck.urls.shift();
    if (!url && deck.fallback && !deck.connected) {
      el.removeAttribute("crossorigin");
      url = deck.fallback;
      deck.fallback = null;
    }
    if (!url) {
      el.pause();
      deck.failed = true;
      deck.want = false;
      if (active === deck) {
        loading(false);
        notify("Трек недоступен. Попробуйте другой");
      }
      return;
    }
    el.src = url;
    if (deck.want || el.preload === "auto")
      deck.timer = setTimeout(nextSource, 4500);
    if (deck.want) startDeck(deck);
  }
  deck.watch = () => {
    clearTimeout(deck.timer);
    if (!deck.want || deck.dead || !deck.urls || deck.failed) return;
    const position = el.currentTime;
    deck.timer = setTimeout(() => {
      if (deck.want && !deck.dead && el.currentTime <= position + 0.02)
        nextSource();
    }, 3500);
  };
  el.onerror = nextSource;
  el.oncanplay = () => {
    if (!deck.want) clearTimeout(deck.timer);
  };
  el.onloadedmetadata = () => {
    if (!deck.want) clearTimeout(deck.timer);
    if (deck.offset) el.currentTime = deck.offset;
  };
  const init = (urls) => {
    if (!deck.dead) {
      deck.urls = urls.slice();
      deck.fallback = track.url ? null : urls[0];
      nextSource();
    }
  };
  if (track.url) init([track.url]);
  else fetchTrack(track.id).then(init);
  return deck;
}
function loading(on) {
  document.body.classList.toggle("loading", on);
  $("#play").setAttribute("aria-busy", String(on));
}
function startDeck(deck) {
  if (deck.dead || deck !== active) return;
  deck.want = true;
  loading(deck.el.readyState < 3);
  if (!deck.el.src) return;
  deck.watch();
  deck.el.play().catch((e) => {
    if (e.name === "NotAllowedError" && deck === active) {
      deck.want = false;
      loading(false);
      notify("Нажмите воспроизведение ещё раз");
    }
  });
}
function prepareNext() {
  const track = queue[(pos + 1) % queue.length];
  if (
    navigator.connection?.saveData ||
    track.id === active.id ||
    standby?.id === track.id
  )
    return;
  dispose(standby);
  standby = deckFor(track);
}
function switchDeck(t) {
  const old = audio;
  const ready = standby?.id === t.id && !standby.failed;
  if (active) {
    for (const key of [
      "onpause",
      "onplay",
      "onplaying",
      "onended",
      "ontimeupdate",
      "ondurationchange",
      "onwaiting",
    ])
      old[key] = null;
    dispose(active);
  }
  active = ready ? standby : deckFor(t);
  if (ready) standby = null;
  else if (standby) {
    dispose(standby);
    standby = null;
  }
  audio = active.el;
  audio.loop = old.loop;
  audio.muted = old.muted;
  bindAudio();
  audio.onpause();
  loading(false);
}
