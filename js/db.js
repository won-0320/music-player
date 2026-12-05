// 폰 안 저장공간(IndexedDB)에 곡과 재생목록을 저장합니다.
const DB_NAME = 'music-player';
const DB_VERSION = 1;

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('songs')) db.createObjectStore('songs', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('playlists')) db.createObjectStore('playlists', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('저장이 취소되었어요'));
  });
}

export async function getAll(store) {
  const db = await openDB();
  return reqToPromise(db.transaction(store).objectStore(store).getAll());
}

export async function get(store, id) {
  const db = await openDB();
  return reqToPromise(db.transaction(store).objectStore(store).get(id));
}

export async function put(store, value) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  return txDone(tx);
}

// 곡 정보와 파일을 한 번에 저장
export async function addSong(song, blob) {
  const db = await openDB();
  const tx = db.transaction(['songs', 'files'], 'readwrite');
  tx.objectStore('files').put({ id: song.id, blob });
  tx.objectStore('songs').put(song);
  return txDone(tx);
}

// 곡을 지우고, 모든 재생목록에서도 빼기
export async function deleteSong(id) {
  const db = await openDB();
  const tx = db.transaction(['songs', 'files', 'playlists'], 'readwrite');
  tx.objectStore('songs').delete(id);
  tx.objectStore('files').delete(id);
  const plStore = tx.objectStore('playlists');
  const req = plStore.getAll();
  req.onsuccess = () => {
    for (const pl of req.result) {
      if (pl.songIds.includes(id)) {
        pl.songIds = pl.songIds.filter((s) => s !== id);
        plStore.put(pl);
      }
    }
  };
  return txDone(tx);
}

export async function del(store, id) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(id);
  return txDone(tx);
}
