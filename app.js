const $ = (s) => document.querySelector(s);
const audio = new Audio(),
  dialog = $("dialog"),
  panel = $("article");
const api = "https://api.audius.co/v1/tracks/";
const names = [
  "В тренде",
  "Хип-хоп",
  "Поп",
  "Электроника",
  "Лоу-фай",
  "Альтернатива",
  "Хаус",
];
const saved = (key) => JSON.parse(localStorage.getItem("lp-" + key) || "[]");
const save = (key, list) =>
  localStorage.setItem("lp-" + key, JSON.stringify(list.filter((t) => !t.url)));
let likes = saved("likes"),
  recent = saved("history"),
  hidden = saved("hidden"),
  local = [];
let mix = 0,
  queue = saved("queue"),
  pos = 0,
  timer,
  searchTimer,
  searchRequest;
if (!queue.length) queue = mixes[0].filter(allowed);
if (!queue.length) queue = mixes.flat().filter(allowed).slice(0, 14);
if (!queue.length) {
  hidden = [];
  save("hidden", hidden);
  queue = mixes[0].slice();
}
const current = () => queue[pos];
function has(list, t) {
  return list.some((v) => v.id === t.id);
}
const without = (list, t) => list.filter((v) => v.id !== t.id);
function allowed(t) {
  return !has(hidden, t);
}
function icon(el, name) {
  el.style.setProperty("--icon", "url(icons/" + name + ".svg)");
  if (el.tagName === "BUTTON") el.innerHTML = "<i></i>";
}
document.querySelectorAll("[data-i]").forEach((el) => icon(el, el.dataset.i));
function button(parent, label, action, img, compact = false) {
  const b = document.createElement("button");
  b.title = label;
  b.onclick = action;
  if (!compact) b.textContent = label;
  if (img) {
    const i = document.createElement("i");
    icon(i, img);
    b.prepend(i);
  }
  parent.append(b);
  return b;
}
function notify(msg) {
  const el = $("output");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 3400);
}
function openPanel(title) {
  dialog.scrollTop = 0;
  panel.replaceChildren();
  const h = document.createElement("h2");
  h.textContent = title;
  panel.append(h);
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
const rail = $("#rail");
const options = names.map((name, i) => {
  const b = button(rail, name, () => station(i));
  const img = new Image();
  img.src = i + ".png";
  img.alt = "";
  b.prepend(img);
  return b;
});
function rotate(i) {
  mix = (i + 7) % 7;
  options.forEach((b, j) => {
    const offset = ((j - mix + 10) % 7) - 3,
      d = Math.abs(offset);
    b.style.cssText =
      "--offset:" +
      offset +
      ";--dist:" +
      d +
      ";--x:" +
      [9, 18, 37, 61][d] +
      "%;--y:" +
      (50 + offset * 20) +
      "%;opacity:" +
      [1, 0.92, 0.55, 0][d];
    b.inert = d === 3;
    b.classList.toggle("on", !d);
  });
}
function station(i) {
  const ids = mixes[i].filter(allowed);
  if (!ids.length)
    return notify("Все треки скрыты. Вернуть их можно в коллекции");
  rotate(i);
  choose(ids);
}
$("#up").onclick = () => rotate(mix - 1);
$("#down").onclick = () => rotate(mix + 1);
let lastWheel = 0,
  touch;
$("aside").onwheel = (e) => {
  e.preventDefault();
  if (Date.now() - lastWheel > 280) {
    rotate(mix + Math.sign(e.deltaY));
    lastWheel = Date.now();
  }
};
rail.ontouchstart = (e) => (touch = e.touches[0].clientX);
rail.ontouchend = (e) => {
  const dx = touch - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 30) {
    if (e.cancelable) e.preventDefault();
    rotate(mix + Math.sign(dx));
  }
};
$("#home").onclick = () => {
  rotate(
    Math.max(
      0,
      mixes.findIndex((m) => has(m, current())),
    ),
  );
  window.scrollTo(0, 0);
};
function clock(n) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}
function picture(img, t) {
  img.onerror = () => {
    img.onerror = null;
    img.src = "mountain.jpg";
  };
  img.src = t.cover || "mountain.jpg";
}
function updateTime() {
  const total = audio.duration || current().duration || 0;
  const p = total ? audio.currentTime / total : 0;
  $("time").textContent = clock(audio.currentTime);
  $("time:last-child").textContent = clock(total);
  const slider = $("#timeline input");
  slider.value = p * 1000;
  slider.style.setProperty("--p", p * 100 + "%");
}
function liked() {
  $("#like").classList.toggle("on", has(likes, current()));
  $("#like").title = has(likes, current())
    ? "Убрать из избранного"
    : "Нравится";
}
function load(autoplay = true) {
  const t = current();
  const genre = mixes.findIndex((m) => has(m, t));
  if (genre >= 0) rotate(genre);
  $("#station span").textContent =
    names[genre] || (t.url ? "Моя музыка" : "Audius");
  $("h1").textContent = $("h1").title = t.title;
  document.title = t.title + " — " + t.artist + " · Larpix";
  const artist = $(".meta a");
  artist.textContent = t.artist;
  if (t.path) artist.href = "https://audius.co" + t.path;
  else artist.removeAttribute("href");
  picture($("#cover"), t);
  if ("mediaSession" in navigator && "MediaMetadata" in window)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist,
      artwork: [{ src: t.cover || "mountain.jpg" }],
    });
  liked();
  save("queue", [...queue.slice(pos), ...queue.slice(0, pos)]);
  audio.src = t.url || api + encodeURIComponent(t.id) + "/stream";
  updateTime();
  if (autoplay) play();
}
function choose(list, i = 0) {
  dialog.close();
  queue = list.slice();
  pos = i;
  load();
}
async function play() {
  try {
    await audio.play();
  } catch (e) {
    if (e.name !== "AbortError")
      notify("Трек недоступен. Выберите другой или повторите позже");
  }
}
function step(d) {
  pos = (pos + d + queue.length) % queue.length;
  load();
}
$("#play").onclick = () => (audio.paused ? play() : audio.pause());
audio.onpause = audio.onplay = () => {
  document.body.classList.toggle("playing", !audio.paused);
  icon($("#play"), audio.paused ? "play" : "pause");
  $("#play").title = audio.paused ? "Слушать" : "Пауза";
};
audio.onplaying = () => {
  recent = [current(), ...without(recent, current())].slice(0, 60);
  save("history", recent);
};
audio.onended = $("#next").onclick = () => step(1);
$("#prev").onclick = () =>
  audio.currentTime > 4 ? (audio.currentTime = 0) : step(-1);
audio.ontimeupdate = audio.ondurationchange = updateTime;
$("#timeline input").oninput = (e) => {
  if (audio.duration)
    audio.currentTime = (audio.duration * e.target.value) / 1000;
};
$("#repeat").onclick = () =>
  $("#repeat").classList.toggle("on", (audio.loop = !audio.loop));
$("#shuffle").onclick = () => {
  const t = current(),
    rest = without(queue, t);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  queue = [t, ...rest];
  pos = 0;
  save("queue", queue);
  notify("Очередь перемешана");
};
$("#sound").onclick = () => {
  audio.muted = !audio.muted;
  icon($("#sound"), audio.muted ? "volume-x" : "volume-2");
};
$("#like").onclick = () => {
  const t = current();
  likes = has(likes, t) ? without(likes, t) : [t, ...likes];
  save("likes", likes);
  liked();
};
function rows(box, list, mode = "add") {
  box.replaceChildren();
  if (!list.length) box.textContent = "Здесь пока пусто";
  list.forEach((t, i) => {
    const row = document.createElement("div");
    row.className = "row";
    box.append(row);
    const b = button(row, t.title, () => choose(list, i));
    const img = new Image();
    img.alt = "";
    img.loading = "lazy";
    picture(img, t);
    const info = document.createElement("span"),
      artist = document.createElement("small");
    info.textContent = t.title;
    artist.textContent = t.artist;
    info.append(artist);
    b.replaceChildren(img, info);
    b.classList.toggle("on", t.id === current().id);
    if (mode === "queue") {
      if (i !== pos)
        button(
          row,
          "Удалить из очереди",
          () => {
            queue.splice(i, 1);
            if (i < pos) pos--;
            save("queue", [...queue.slice(pos), ...queue.slice(0, pos)]);
            showQueue();
          },
          "x",
          true,
        );
    } else if (mode === "hidden") {
      b.onclick = () => {
        hidden = without(hidden, t);
        save("hidden", hidden);
        rows(box, hidden, "hidden");
      };
      button(row, "Вернуть", b.onclick, "plus", true);
    } else {
      const add = button(
        row,
        "Добавить в очередь",
        () => {
          if (!has(queue, t)) {
            queue.push(t);
            save("queue", [...queue.slice(pos), ...queue.slice(0, pos)]);
          }
          icon(add, "check");
        },
        has(queue, t) ? "check" : "plus",
        true,
      );
    }
  });
}
function list(title, tracks, mode) {
  openPanel(title);
  const box = document.createElement("div");
  panel.append(box);
  rows(box, tracks, mode);
}
function showQueue() {
  list("Очередь · " + queue.length, queue, "queue");
  panel.querySelector(".on")?.scrollIntoView({ block: "nearest" });
}
$("#queue").onclick = showQueue;
$("#more").onclick = () => {
  openPanel("Трек");
  button(
    panel,
    has(likes, current()) ? "Убрать из избранного" : "В избранное",
    () => {
      $("#like").click();
      dialog.close();
    },
    "heart",
  );
  if (current().path)
    button(
      panel,
      "Открыть в Audius",
      () =>
        window.open("https://audius.co" + current().path, "_blank", "noopener"),
      "arrow-up-right",
    );
  if (queue.length > 1)
    button(
      panel,
      "Скрыть из миксов",
      () => {
        hidden = [current(), ...without(hidden, current())];
        save("hidden", hidden);
        queue.splice(pos, 1);
        pos %= queue.length;
        dialog.close();
        load();
      },
      "heart-off",
    );
  button(panel, "Очередь", showQueue, "list-music");
};
$("#library").onclick = () => {
  openPanel("Коллекция");
  button(
    panel,
    "Избранное · " + likes.length,
    () => list("Избранное", likes),
    "heart",
  );
  button(panel, "Недавно слушали", () => list("История", recent), "history");
  button(
    panel,
    "Скрытые · " + hidden.length,
    () => list("Скрытые", hidden, "hidden"),
    "heart-off",
  );
  button(
    panel,
    "Файлы · " + local.length,
    () => list("Моя музыка", local),
    "music-2",
  );
  button(panel, "Добавить с устройства", () => $("#files").click(), "upload");
  const note = document.createElement("small");
  note.textContent =
    "Музыка с устройства доступна до перезагрузки. История и лайки Audius сохраняются в браузере.";
  panel.append(note);
};
$("#add").onclick = () => $("#files").click();
$("#files").onchange = (e) => {
  const files = Array.from(e.target.files, (f) => {
    const url = URL.createObjectURL(f);
    return { url, id: url, title: f.name, artist: "С устройства" };
  });
  if (files.length) {
    local.push(...files);
    choose(files);
  }
  e.target.value = "";
};
$("#search").onclick = () => {
  openPanel("Поиск");
  const input = document.createElement("input"),
    box = document.createElement("div"),
    hint = document.createElement("small");
  input.placeholder = "Трек или исполнитель в Audius";
  input.type = "search";
  panel.append(input, hint, box);
  input.focus();
  input.oninput = () => {
    clearTimeout(searchTimer);
    searchRequest?.abort();
    const q = input.value.trim().toLowerCase();
    const known = [...local, ...mixes.flat()].filter((t) =>
      (t.title + " " + t.artist).toLowerCase().includes(q),
    );
    rows(box, known.slice(0, 12));
    hint.textContent = "";
    if (!q) return;
    hint.textContent = "Ищем в Audius…";
    searchTimer = setTimeout(async () => {
      const controller = new AbortController();
      searchRequest = controller;
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(
          api + "search?query=" + encodeURIComponent(q) + "&limit=30",
          { signal: controller.signal },
        );
        if (!res.ok) throw Error();
        const { data } = await res.json();
        const found = data
          .filter(
            (t) => t.is_streamable && !t.is_stream_gated && !has(known, t),
          )
          .map((t) => ({
            id: t.id,
            title: t.title,
            artist: t.user.name,
            cover: t.artwork?.["480x480"],
            duration: t.duration,
            path: t.permalink,
          }));
        if (searchRequest !== controller) return;
        const result = [...known, ...found];
        hint.textContent = result.length ? "" : "Ничего не найдено";
        rows(box, result);
        if (!result.length) box.replaceChildren();
      } catch {
        if (searchRequest === controller)
          hint.textContent =
            "Audius недоступен. Показаны локальные совпадения.";
      } finally {
        clearTimeout(timeout);
      }
    }, 380);
  };
  input.oninput();
};
document.onkeydown = (e) => {
  if (!dialog.open && e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    $("#play").click();
  }
};
audio.preload = "none";
rotate(0);
load(false);
if ("mediaSession" in navigator) {
  const actions = {
    play,
    pause: () => audio.pause(),
    nexttrack: () => step(1),
    previoustrack: () => step(-1),
    seekto: (e) => {
      audio.currentTime = e.seekTime;
    },
  };
  for (const [action, handler] of Object.entries(actions)) {
    try {
      navigator.mediaSession.setActionHandler(action, handler);
    } catch {
      /* Unsupported action on this device */
    }
  }
}
