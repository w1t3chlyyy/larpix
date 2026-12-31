function storageRequest(action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("larpix-library", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("songs", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("songs", "readwrite");
      const request = action(tx.objectStore("songs"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
function materialize({ file, id }) {
  const name = file.name.replace(/\.[^.]+$/, "");
  const parts = name.split(/\s+[–—-]\s+/);
  const artist = parts.length > 1 ? parts.shift() : "С устройства";
  return {
    id,
    url: URL.createObjectURL(file),
    title: parts.join(" — "),
    artist,
  };
}
function repaintLibrary() {
  if (!collection.hidden) library();
  if (!find.hidden) search();
}
async function restore() {
  try {
    const stored = await storageRequest((store) => store.getAll());
    for (const record of stored)
      if (!has(local, record)) local.push(materialize(record));
    const restoreList = (key, list) => [
      ...list,
      ...local.filter((t) => saved(key).includes(t.id) && !has(list, t)),
    ];
    likes = restoreList("localLikes", likes);
    recent = restoreList("localHistory", recent);
    repaintLibrary();
  } catch {
    notify(
      "Память браузера недоступна. Файлы останутся только до перезагрузки",
    );
  }
}
$("#files").onchange = (e) => {
  const files = Array.from(e.target.files);
  e.target.value = "";
  const tracks = [];
  for (const file of files) {
    const id = "file:" + file.name + ":" + file.size + ":" + file.lastModified;
    const existing = local.find((t) => t.id === id);
    const t = existing || materialize({ id, file });
    if (!existing) {
      local.push(t);
      storageRequest((store) => store.put({ id, file })).catch(() =>
        notify("Не удалось сохранить файл. Он доступен до перезагрузки"),
      );
    }
    if (!has(tracks, t)) tracks.push(t);
  }
  if (tracks.length) {
    choose(tracks);
    repaintLibrary();
  }
};
async function removeFile(t) {
  if (
    !confirm(
      "Убрать «" +
        t.title +
        "» из коллекции в этом браузере? Исходный файл останется на устройстве.",
    )
  )
    return;
  try {
    await storageRequest((store) => store.delete(t.id));
  } catch {
    return notify("Не удалось убрать файл");
  }
  const was = current();
  local = without(local, t);
  likes = without(likes, t);
  recent = without(recent, t);
  save("likes", likes);
  save("history", recent);
  queue = without(queue, t);
  if (!queue.length) queue = mixes.flat().filter(allowed).slice(0, 14);
  if (!queue.length) queue = mixes[0].slice();
  pos = Math.max(0, queue.indexOf(was));
  if (was.id === t.id) {
    pauseDeck();
    load(false);
    audio.onpause();
  }
  URL.revokeObjectURL(t.url);
  repaintLibrary();
}
restore();
