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
function external(root, label, href) {
  const link = node(root, "a", "link", label + " ↗");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}
function embed(t) {
  audio.pause();
  openPanel("Слушать");
  panel.querySelector("h2").textContent = t.title;
  if (t.apple && t.preview) {
    const promo = node(panel, "div", "promo");
    picture(node(promo, "img"), t);
    node(promo, "div", "", t.artist);
    node(promo, "small", "", "Фрагмент предоставлен Apple Music");
    const clip = node(promo, "audio");
    clip.controls = true;
    clip.controlsList = "nodownload";
    clip.src = t.preview;
    clip.play().catch(() => {});
    external(promo, "Слушать в Apple Music", t.href);
    return;
  }
  const iframe = node(panel, "iframe");
  iframe.title = t.title;
  iframe.allow = "autoplay; encrypted-media; fullscreen";
  iframe.height = t.apple ? 175 : t.video ? 260 : 180;
  iframe.src = t.embed;
  external(panel, "Открыть в " + t.service, t.href);
}
dialog.addEventListener("close", () => {
  panel.querySelector("audio")?.pause();
  panel.querySelector(".promo,iframe")?.remove();
});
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
    const b = button(row, t.title, () =>
      t.embed
        ? embed(t)
        : choose(
            all.filter((v) => !v.embed),
            tracks.slice(0, i).filter((v) => !v.embed).length,
          ),
    );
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
      if (!t.embed) {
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
    node(
      row,
      "span",
      "duration",
      t.apple ? "Превью" : t.duration ? clock(t.duration) : "—",
    );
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
for (const e of ["play", "pause", "playing", "loadedmetadata", "emptied"])
  audio.addEventListener(e, sync);
audio.addEventListener("timeupdate", progress);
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
  const playable = list.filter((t) => !t.embed);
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
    "Файлы с устройства доступны до обновления страницы.",
  );
  if (hidden.length)
    block(collection, "Скрытые", "heart-off", hidden, "hidden");
}
function fromLink(q) {
  let u;
  try {
    u = new URL(q);
  } catch {
    return;
  }
  if (!["https:", "http:"].includes(u.protocol)) return;
  const host = u.hostname.replace(/^(www|m)\./, "");
  const id =
    host === "youtu.be"
      ? u.pathname.slice(1)
      : host === "youtube.com" || host === "music.youtube.com"
        ? u.searchParams.get("v") ||
          u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
        : "";
  if (/^[\w-]{11}$/.test(id))
    return {
      video: true,
      title: "YouTube",
      service: "YouTube",
      href: u.href,
      embed: "https://www.youtube-nocookie.com/embed/" + id,
    };
  if (host === "soundcloud.com" && u.pathname.split("/").length >= 3)
    return {
      title: "SoundCloud",
      service: "SoundCloud",
      href: u.href,
      embed:
        "https://w.soundcloud.com/player/?url=" +
        encodeURIComponent(u.href) +
        "&color=%2358efdc",
    };
}
const results = $("#results"),
  sources = $("#sources");
let controller;
function search() {
  const q = field.value.trim(),
    lower = q.toLowerCase(),
    query = encodeURIComponent(q);
  clearTimeout(searchTimer);
  controller?.abort();
  sources.replaceChildren();
  results.replaceChildren();
  if (!q) {
    node(
      sources,
      "small",
      "",
      "Можно вставить ссылку на YouTube или SoundCloud",
    );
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
  const link = fromLink(q);
  if (link) {
    button(sources, "Открыть плеер " + link.service, () => embed(link), "play");
    external(sources, link.service, link.href);
    return;
  }
  external(
    sources,
    "YouTube Music",
    "https://music.youtube.com/search?q=" + query,
  );
  external(
    sources,
    "SoundCloud",
    "https://soundcloud.com/search/sounds?q=" + query,
  );
  const known = [
    ...new Map(
      [...local, ...likes, ...recent, ...mixes.flat()]
        .filter(
          (t) =>
            !t.embed &&
            (t.title + " " + t.artist).toLowerCase().includes(lower),
        )
        .map((t) => [t.id, t]),
    ).values(),
  ];
  const tabs = node(results, "div", "tabs");
  const full = node(results, "div", "group"),
    apple = node(results, "div", "group");
  ["Все", "Полные треки", "Apple Music"].forEach((title, index) => {
    const tab = button(tabs, title, () => {
      full.hidden = index === 2;
      apple.hidden = index === 1;
      for (const el of tabs.children) el.classList.toggle("chosen", el === tab);
    });
    tab.classList.toggle("chosen", !index);
  });
  node(full, "h3", "", "Полные треки");
  const msg = node(full, "small", "", "Поиск в Audius…"),
    box = node(full, "div");
  trackGrid(box, known);
  node(apple, "h3", "", "Apple Music");
  const info = node(apple, "small", "", "Поиск фрагментов…");
  controller = new AbortController();
  const { signal } = controller;
  async function fetchTracks(url, callback, label) {
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!signal.aborted) callback(data);
    } catch {
      if (!signal.aborted) label.textContent = "Сервис временно недоступен";
    }
  }
  searchTimer = setTimeout(() => {
    const request = controller;
    const timeout = setTimeout(() => {
      request.abort();
      for (const el of [msg, info])
        if (el.textContent.startsWith("Поиск"))
          el.textContent = "Сервис не ответил вовремя";
    }, 15000);
    Promise.all([
      fetchTracks(
        api + "search?query=" + query + "&limit=30",
        ({ data }) => {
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
          const rank = (t) => {
            const name = t.title.toLowerCase(),
              artist = t.artist.toLowerCase();
            if (name === lower || artist === lower) return 3;
            if (
              (artist + " " + name).includes(lower) ||
              (name + " " + artist).includes(lower)
            )
              return 2;
            return lower
              .split(/\s+/)
              .every((k) => (name + " " + artist).includes(k))
              ? 1
              : 0;
          };
          const all = [...known, ...found].sort((a, b) => rank(b) - rank(a));
          if (!all.length || !rank(all[0])) results.insertBefore(apple, full);
          msg.textContent = all.length
            ? "Audius и ваша музыка · " + all.length
            : "Совпадений в Audius и вашей музыке нет";
          box.replaceChildren();
          trackGrid(box, all);
        },
        msg,
      ),
      fetchTracks(
        "https://itunes.apple.com/search?term=" +
          query +
          "&country=us&entity=song&limit=10",
        (data) => {
          const list = data.results
            .filter((t) =>
              t.trackViewUrl?.startsWith("https://music.apple.com/"),
            )
            .map((t) => ({
              id: "apple-" + t.trackId,
              title: t.trackName,
              artist: t.artistName,
              apple: true,
              preview: t.previewUrl,
              service: "Apple Music",
              cover: t.artworkUrl100,
              href: t.trackViewUrl,
              embed: t.trackViewUrl.replace(
                "music.apple.com",
                "embed.music.apple.com",
              ),
            }));
          info.textContent = list.length
            ? "Фрагменты в плеере Apple Music. Для полной версии может потребоваться подписка."
            : "Ничего не найдено";
          trackGrid(apple, list);
        },
        info,
      ),
    ]).finally(() => clearTimeout(timeout));
  }, 350);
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
