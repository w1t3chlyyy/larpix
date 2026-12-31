const pages = $("#pages"),
  collection = $("#collection"),
  find = $("#find"),
  mini = $("#mini"),
  field = $("#field input");
function node(root, tag, cls = "", label = "") {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = label;
  root.append(el);
  return el;
}
function toggleLike(t) {
  likes = has(likes, t) ? without(likes, t) : [t, ...likes];
  save("likes", likes);
  liked();
  sync();
}
function trackGrid(parent, tracks, mode, all = tracks) {
  const grid = node(parent, "div", "tracks");
  tracks.forEach((t, i) => {
    const row = node(grid, "div", "song");
    row.dataset.track = t.id;
    const b = button(row, t.title, () => choose(all, i));
    b.onpointerenter = () => {
      if (!t.url && !navigator.connection?.saveData) fetchTrack(t.id);
    };
    b.replaceChildren();
    const img = node(b, "img");
    img.alt = "";
    img.loading = "lazy";
    picture(img, t);
    const body = node(b, "div");
    node(body, "b", "", t.title);
    node(body, "small", "", t.artist);
    if (mode === "hidden") {
      b.onclick = () => {
        hidden = without(hidden, t);
        save("hidden", hidden);
        library();
      };
      button(row, "Вернуть", b.onclick, "plus", true);
    } else {
      const like = button(row, "Нравится", () => toggleLike(t), "heart", true);
      like.classList.add("heart");
      if (mode === "local")
        button(row, "Убрать из коллекции", () => removeFile(t), "x", true);
      else {
        const add = button(
          row,
          "В очередь",
          () => {
            if (!has(queue, t)) {
              queue.push(t);
              save("queue", [...queue.slice(pos), ...queue.slice(0, pos)]);
              notify("В очереди");
            } else notify("Уже в очереди");
            icon(add, "check");
          },
          has(queue, t) ? "check" : "plus",
          true,
        );
        add.classList.add("enqueue");
      }
    }
    node(row, "span", "duration", t.duration ? clock(t.duration) : "—");
  });
  paint();
}
function paint() {
  document.querySelectorAll(".song").forEach((row) => {
    row.classList.toggle("selected", row.dataset.track === current().id);
    row.querySelector(".heart")?.classList.toggle(
      "on",
      likes.some((t) => t.id === row.dataset.track),
    );
  });
}
function progress() {
  const input = $("#mini input");
  input.value = $("#timeline input").value;
  input.style.setProperty("--p", input.value / 10 + "%");
}
function sync() {
  if (mini.hidden) return;
  const t = current();
  if ($("#back").dataset.song !== t.id) {
    $("#back").dataset.song = t.id;
    picture($("#back img"), t);
    $("#back span").textContent = t.title;
    node($("#back span"), "small", "", t.artist);
  }
  icon($("#toggle"), audio.paused ? "play" : "pause");
  $("#toggle").title = audio.paused ? "Слушать" : "Пауза";
  $("#favorite").classList.toggle("on", has(likes, t));
  progress();
  if (!collection.hidden) library();
  else paint();
}
window.refreshPlayer = sync;
window.refreshProgress = progress;
$("#mini input").oninput = (e) => {
  if (audio.duration)
    audio.currentTime = (audio.duration * e.target.value) / 1000;
};
for (const [a, b] of Object.entries({
  toggle: "play",
  previous: "prev",
  forward: "next",
  line: "queue",
  back: "home",
}))
  $("#" + a).onclick = () => $("#" + b).click();
$("#favorite").onclick = () => toggleLike(current());
const expanded = new Set();
function block(root, title, art, list, mode, empty) {
  const wrap = node(root, "div", "group");
  const heading = node(wrap, "div", "heading");
  const badge = node(heading, "div", "badge");
  if (art.endsWith(".png")) {
    const img = node(badge, "img");
    img.src = art;
    img.alt = "";
  } else icon(node(badge, "i"), art);
  const body = node(heading, "div");
  node(body, "h3", "", title);
  node(
    body,
    "small",
    "",
    list.length +
      " " +
      (new Intl.PluralRules("ru").select(list.length) === "one"
        ? "трек"
        : new Intl.PluralRules("ru").select(list.length) === "few"
          ? "трека"
          : "треков"),
  );
  const playable = list;
  if (mode !== "hidden" && playable.length)
    button(heading, "Слушать", () => choose(playable), "play", true);
  if (list.length > 8)
    button(
      heading,
      expanded.has(title) ? "Свернуть" : "Все " + list.length,
      () => {
        if (expanded.has(title)) expanded.delete(title);
        else expanded.add(title);
        library();
      },
    );
  if (list.length)
    trackGrid(wrap, expanded.has(title) ? list : list.slice(0, 8), mode, list);
  else if (empty)
    button(
      wrap,
      empty,
      () => $(mode === "local" ? "#add" : "#search").click(),
      mode === "local" ? "upload" : "search",
    ).className = "empty";
}
function library() {
  collection.replaceChildren();
  node(collection, "h2", "", "Коллекция");
  node(collection, "p", "", "Ваша музыка на этом устройстве");
  block(
    collection,
    "Мне нравится",
    "liked",
    likes,
    "likes",
    "Найти первый трек",
  );
  block(
    collection,
    "Недавно слушали",
    "5.png",
    recent,
    "recent",
    "Перейти к поиску",
  );
  block(
    collection,
    "Мои файлы",
    "4.png",
    local,
    "local",
    "Добавить с устройства",
  );
  node(
    collection,
    "small",
    "",
    "Файлы хранятся в этом браузере. Очистка данных сайта удалит сохранённые копии.",
  );
  if (hidden.length)
    block(collection, "Скрытые", "heart-off", hidden, "hidden");
}
// Confirmed release identifiers for matching tagged imports, not stream URLs.
const releases = [
  {
    artist: "LUFNAEL",
    title: "Русский паспорт",
    isrc: "RUA6Y2533132",
    year: 2025,
    aliases: [
      "lufnael russkiy pasport",
      "луфнаел русский паспорт",
      "lufnael russkij pasport",
    ],
  },
];
const results = $("#results"),
  sources = $("#sources");
let controller;
function search() {
  const q = field.value.trim(),
    lower = q.toLowerCase(),
    query = encodeURIComponent(q);
  clearTimeout(searchTimer);
  controller?.abort();
  controller = null;
  sources.replaceChildren();
  results.replaceChildren();
  if (!q) {
    const rail = node(results, "div", "genres");
    names.forEach((name, i) => {
      const b = button(rail, name, () => {
        station(i);
        location.hash = "home";
      });
      const img = new Image();
      img.src = i + ".png";
      img.alt = "";
      b.prepend(img);
    });
    block(results, "В тренде", "0.png", mixes[0].slice(0, 8));
    return;
  }
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim();
  const key = clean(lower);
  if (!key || /^https?:\/\//i.test(q)) {
    node(sources, "small", "", "Введите название песни или имя исполнителя");
    return;
  }
  const words = key.split(" ");
  const release = releases.find((r) =>
    [
      r.isrc,
      r.title,
      r.artist + " " + r.title,
      r.title + " " + r.artist,
      ...r.aliases,
    ].some((name) => clean(name) === key),
  );
  function score(t) {
    if (release && t.isrc?.toUpperCase() === release.isrc) return 6;
    if (
      release &&
      clean(t.title) === clean(release.title) &&
      clean(t.artist) === clean(release.artist)
    )
      return 5;

    const artist = clean(t.artist),
      title = clean(t.title),
      full = artist + " " + title;
    if (t.isrc && clean(t.isrc) === key) return 6;
    if (title === key || artist === key || full === key) return 5;
    if ((" " + full + " ").includes(" " + key + " ")) return 4;
    if (words.every((w) => full.split(" ").includes(w))) return 3;
    if (words.every((w) => full.split(" ").some((part) => part.startsWith(w))))
      return 2;
    if (t.filename && words.every((w) => clean(t.filename).includes(w)))
      return 1;
    return 0;
  }
  const known = [
    ...new Map(
      [...mixes.flat(), ...recent, ...likes, ...local].map((t) => [t.id, t]),
    ).values(),
  ].filter(score);
  const box = node(results, "div", "group"),
    msg = node(box, "h3", "", "Ищем…"),
    grid = node(box, "div");
  const render = (found = [], error = false) => {
    const all = [
      ...new Map([...known, ...found].map((t) => [t.id, t])).values(),
    ].sort((a, b) => score(b) - score(a));
    grid.replaceChildren();
    if (release && !all.some((t) => score(t) >= 5)) {
      msg.textContent = release.artist + " — " + release.title;
      node(grid, "small", "", release.year + " · " + release.isrc);
      node(
        grid,
        "p",
        "",
        error
          ? "Не удалось проверить доступность записи."
          : "Полная запись недоступна в каталоге. Можно добавить свой аудиофайл.",
      );
      button(
        grid,
        "Добавить с устройства",
        () => $("#files").click(),
        "upload",
      ).className = "empty";
      if (error) button(grid, "Повторить поиск", search, "search");
      if (all.length) {
        node(grid, "h3", "related", "Похожие названия");
        trackGrid(grid, all);
      }
      return;
    }
    if (all.length) {
      msg.textContent = score(all[0]) > 2 ? "Треки" : "Похожие названия";
      trackGrid(grid, all);
    } else {
      msg.textContent = error ? "Каталог не ответил" : "Ничего не найдено";
      node(
        grid,
        "small",
        "",
        error
          ? "Проверьте соединение или повторите поиск."
          : "Попробуйте другое написание или добавьте файл с устройства.",
      );
      button(
        grid,
        error ? "Повторить поиск" : "Добавить файл",
        () => (error ? search() : $("#files").click()),
        error ? "search" : "plus",
      ).className = "empty";
    }
  };
  if (known.length) render();
  controller = new AbortController();
  const currentRequest = controller;
  searchTimer = setTimeout(async () => {
    const timeout = setTimeout(() => currentRequest.abort(), 9000);
    try {
      const res = await fetch(api + "search?query=" + query + "&limit=60", {
        signal: currentRequest.signal,
      });
      if (!res.ok) throw Error();
      const { data } = await res.json();
      if (currentRequest !== controller) return;
      render(
        data
          .filter((t) => t.is_streamable && !t.is_stream_gated)
          .map((t) => ({
            id: t.id,
            title: t.title,
            artist: t.user.name,
            cover: t.artwork?.["480x480"],
            duration: t.duration,
          }))
          .filter(score),
      );
    } catch {
      if (controller === currentRequest) render([], true);
    } finally {
      clearTimeout(timeout);
    }
  }, 250);
}
field.oninput = search;
function route() {
  const id = ["library", "search"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "home";
  $("main").hidden = id !== "home";
  mini.hidden = pages.hidden = id === "home";
  collection.hidden = id !== "library";
  find.hidden = id !== "search";
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.id === id));
  document.body.classList.toggle("browsing", id !== "home");
  if (id === "search") {
    search();
    field.focus();
  }
  sync();
  scrollTo(0, 0);
}
for (const b of document.querySelectorAll("nav button"))
  b.addEventListener("click", () => {
    location.hash = b.id;
    if (b.id === "search") field.focus();
  });
window.addEventListener("hashchange", route);
route();
