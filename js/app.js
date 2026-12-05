import * as db from './db.js';
import { readTags } from './tags.js';

// ---------- 아이콘 ----------
const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15.4 4.6 14 3.2 5.2 12l8.8 8.8 1.4-1.4L8 12z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4.5" height="16" rx="1.2"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M5 5.2v13.6a1 1 0 0 0 1.55.83L16 13.2V18a1 1 0 0 0 2 0V6a1 1 0 0 0-2 0v4.8L6.55 4.37A1 1 0 0 0 5 5.2z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M19 5.2v13.6a1 1 0 0 1-1.55.83L8 13.2V18a1 1 0 0 1-2 0V6a1 1 0 0 1 2 0v4.8l9.45-6.43A1 1 0 0 1 19 5.2z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M14.5 4H20v5.5l-2.04-2.04-3.2 3.2-1.42-1.42 3.2-3.2zM4 5.41 5.41 4 20 18.59V14.5h0L20 20h-5.5l2.04-2.04L4 5.41zM9.1 13.48l1.42 1.42-5.1 5.1L4 18.58z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',
  repeatOne: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2zm-4-2V9h-1l-2 1v1h1.5v4z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M5.4 8.6 4 10l8 8 8-8-1.4-1.4L12 15.2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm14-5v6.18A3 3 0 1 0 19 20v-7h3v-2z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8zm15.7-9.5a1 1 0 0 0 0-1.4l-2-2a1 1 0 0 0-1.4 0l-1.6 1.6 2.8 2.8z"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 5.2 4.6 12.6 6 14l5-5v10h2V9l5 5 1.4-1.4z"/></svg>',
  dn: '<svg viewBox="0 0 24 24"><path d="M12 18.8 4.6 11.4 6 10l5 5V5h2v10l5-5 1.4 1.4z"/></svg>',
  remove: '<svg viewBox="0 0 24 24"><path d="M5 11h14v2H5z"/></svg>',
  addTo: '<svg viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm14-3h-2v-2h2v-2h2v2h2v2h-2v2h-2z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z"/></svg>',
  playNext: '<svg viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 5h8v2H3zm0 5h8v2H3zm11-3v8l6-4z"/></svg>',
};

const $ = (id) => document.getElementById(id);
const audio = $('audio');
const view = $('view');

// ---------- 데이터 ----------
let songs = new Map();      // id -> 곡 정보
let playlists = [];         // 재생목록
const thumbUrls = new Map(); // id -> 작은 사진 주소
let nav = { type: 'library' }; // 지금 보는 화면
let searchText = '';

const STATE_KEY = 'music-player-state';
const state = {
  queue: [],        // 재생할 곡 id (원래 순서)
  order: [],        // 실제 재생 순서 (queue의 번호)
  pos: -1,          // order 안에서 지금 위치
  ctx: '',          // "전체 곡" 또는 재생목록 이름
  shuffle: false,
  repeat: 'off',    // off | all | one
};
let currentId = null;
let currentUrl = null;
let coverUrl = null;
let errorStreak = 0;

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  s = Math.floor(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

// 받침에 따라 '을/를' 고르기
function eul(word) {
  const c = String(word).trim().slice(-1).charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? '을' : '를';
  return '을(를)';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function sortedSongs() {
  return [...songs.values()].sort((a, b) => a.title.localeCompare(b.title, 'ko'));
}

function thumbHtml(song) {
  if (!song) return I.note;
  if (song.thumb) {
    let url = thumbUrls.get(song.id);
    if (!url) { url = URL.createObjectURL(song.thumb); thumbUrls.set(song.id, url); }
    return `<img src="${url}" alt="">`;
  }
  return I.note;
}

// ---------- 알림 ----------
let toastTimer = null;
function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  if (ms > 0) toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// ---------- 뒤로 가기 버튼 처리 (안드로이드 뒤로 버튼) ----------
const layers = [];
const popWaiters = [];
function pushLayer(close) {
  layers.push(close);
  history.pushState({ layer: layers.length }, '');
}
function popLayer() {
  return new Promise((resolve) => {
    if (!layers.length) return resolve();
    popWaiters.push(resolve);
    history.back();
  });
}
window.addEventListener('popstate', () => {
  const close = layers.pop();
  if (close) close();
  const w = popWaiters.shift();
  if (w) w();
});

// ---------- 아래에서 올라오는 창 ----------
let sheetResolve = null;
function openSheet(html, onClose) {
  $('sheetPanel').innerHTML = html;
  $('sheet').hidden = false;
  pushLayer(() => {
    $('sheet').hidden = true;
    $('sheetPanel').innerHTML = '';
    if (onClose) onClose();
  });
}
$('sheetBackdrop').addEventListener('click', () => popLayer());

// 메뉴: [{label, icon, danger, run}]
function showActions(title, items) {
  const html = `${title ? `<div class="sheet-title">${esc(title)}</div>` : ''}
    <div class="sheet-scroll">${items.map((it, i) => `
      <button class="sheet-item ${it.danger ? 'danger' : ''}" data-i="${i}">${it.icon || ''}<span>${esc(it.label)}</span></button>`).join('')}
    </div>`;
  openSheet(html);
  $('sheetPanel').querySelectorAll('.sheet-item').forEach((b) => {
    b.addEventListener('click', async () => {
      const it = items[+b.dataset.i];
      await popLayer();
      it.run();
    });
  });
}

function showPrompt(title, value = '', okLabel = '확인') {
  return new Promise((resolve) => {
    let result = null;
    openSheet(`<div class="sheet-title">${esc(title)}</div>
      <div class="sheet-body"><input class="text-input" id="promptInput" maxlength="40" value="${esc(value)}" autocomplete="off"></div>
      <div class="sheet-buttons"><button class="btn" id="promptCancel">취소</button><button class="btn primary" id="promptOk">${esc(okLabel)}</button></div>`,
      () => resolve(result));
    const input = $('promptInput');
    setTimeout(() => { input.focus(); input.select(); }, 60);
    const ok = () => {
      const v = input.value.trim();
      if (!v) { input.focus(); return; }
      result = v;
      popLayer();
    };
    $('promptOk').onclick = ok;
    input.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    $('promptCancel').onclick = () => popLayer();
  });
}

function showConfirm(message, okLabel = '확인', danger = false) {
  return new Promise((resolve) => {
    let result = false;
    openSheet(`<div class="sheet-body" style="padding-top:8px"><p>${message}</p></div>
      <div class="sheet-buttons"><button class="btn" id="cfCancel">취소</button><button class="btn ${danger ? 'danger' : 'primary'}" id="cfOk">${esc(okLabel)}</button></div>`,
      () => resolve(result));
    $('cfOk').onclick = () => { result = true; popLayer(); };
    $('cfCancel').onclick = () => popLayer();
  });
}

// ---------- 화면 그리기 ----------
function setHeader({ title, back, menu }) {
  $('pageTitle').textContent = title;
  $('backBtn').hidden = !back;
  $('headMenuBtn').hidden = !menu;
  $('tabs').hidden = !!back;
}

function render() {
  if (nav.type === 'library') renderLibrary();
  else if (nav.type === 'playlists') renderPlaylists();
  else if (nav.type === 'playlist') renderPlaylist();
  document.querySelectorAll('#tabs button').forEach((b) => {
    b.classList.toggle('on', b.dataset.tab === nav.type);
  });
}

function songRow(song, extraAttr = '') {
  const playing = song.id === currentId;
  const eq = playing ? `<span class="eq ${audio.paused ? 'paused' : ''}"><i></i><i></i><i></i></span>` : '';
  return `<li class="row ${playing ? 'playing' : ''}" data-id="${song.id}" ${extraAttr}>
    <div class="thumb">${thumbHtml(song)}${eq}</div>
    <div class="meta"><div class="t">${esc(song.title)}</div><div class="a">${esc(song.artist || '알 수 없는 가수')}</div></div>
    <button class="icon-btn more" aria-label="더 보기">${I.more}</button>
  </li>`;
}

function filterSongs(list) {
  const q = searchText.trim().toLowerCase();
  if (!q) return list;
  return list.filter((s) => `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(q));
}

function renderLibrary() {
  setHeader({ title: '내 음악' });
  const all = sortedSongs();
  if (!all.length) {
    view.innerHTML = `
      <div class="actions"><button class="btn primary" id="addBtn">${I.plus}곡 추가</button></div>
      <div class="empty"><b>아직 곡이 없어요</b>폰에 받아둔 mp3·m4a 파일을<br>'곡 추가'로 넣어 주세요.<br>한 번 넣으면 인터넷 없이 들을 수 있어요.</div>`;
    $('addBtn').onclick = () => $('fileInput').click();
    return;
  }
  const list = filterSongs(all);
  view.innerHTML = `
    <div class="search">${I.search}<input id="searchInput" type="search" placeholder="곡, 가수 검색" value="${esc(searchText)}"></div>
    <div class="actions">
      <button class="btn primary" id="playAllBtn">${I.play}전체 재생</button>
      <button class="btn" id="shuffleAllBtn">${I.shuffle}셔플</button>
      <button class="btn" id="addBtn">${I.plus}곡 추가</button>
    </div>
    <ul class="list" id="songList">${list.map((s) => songRow(s)).join('')}</ul>
    ${list.length ? '' : '<div class="empty">찾는 곡이 없어요</div>'}
    <div class="foot" id="foot">곡 ${all.length}개</div>`;

  const input = $('searchInput');
  input.oninput = () => {
    searchText = input.value;
    const filtered = filterSongs(sortedSongs());
    $('songList').innerHTML = filtered.map((s) => songRow(s)).join('');
  };
  $('addBtn').onclick = () => $('fileInput').click();
  $('playAllBtn').onclick = () => playContext(filterSongs(sortedSongs()).map((s) => s.id), 0, '전체 곡', false);
  $('shuffleAllBtn').onclick = () => playContext(filterSongs(sortedSongs()).map((s) => s.id), -1, '전체 곡', true);
  $('songList').onclick = (e) => {
    const row = e.target.closest('.row');
    if (!row) return;
    const id = row.dataset.id;
    if (e.target.closest('.more')) return songMenu(id);
    const ids = filterSongs(sortedSongs()).map((s) => s.id);
    playContext(ids, ids.indexOf(id), '전체 곡');
  };
  updateStorageInfo(all.length);
}

async function updateStorageInfo(count) {
  if (!navigator.storage?.estimate) return;
  try {
    const { usage } = await navigator.storage.estimate();
    const foot = $('foot');
    if (foot && nav.type === 'library') {
      const mb = usage / 1024 / 1024;
      foot.textContent = `곡 ${count}개 · ${mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB'} 사용 중`;
    }
  } catch { /* 표시 생략 */ }
}

function renderPlaylists() {
  setHeader({ title: '재생목록' });
  view.innerHTML = `
    <div class="actions"><button class="btn primary" id="newPlBtn">${I.plus}새 재생목록</button></div>
    ${playlists.length ? '' : '<div class="empty"><b>재생목록이 없어요</b>\'새 재생목록\'을 눌러 만들어 보세요.</div>'}
    <ul class="list" id="plList">${playlists.map((pl) => `
      <li class="row" data-id="${pl.id}">
        <div class="thumb pl">${I.list}</div>
        <div class="meta"><div class="t">${esc(pl.name)}</div><div class="a">곡 ${pl.songIds.filter((id) => songs.has(id)).length}개</div></div>
        <button class="icon-btn more" aria-label="더 보기">${I.more}</button>
      </li>`).join('')}</ul>`;
  $('newPlBtn').onclick = () => createPlaylist();
  $('plList').onclick = (e) => {
    const row = e.target.closest('.row');
    if (!row) return;
    const id = row.dataset.id;
    if (e.target.closest('.more')) return playlistMenu(id);
    openPlaylist(id);
  };
}

function currentPlaylist() {
  return playlists.find((p) => p.id === nav.id);
}

function renderPlaylist() {
  const pl = currentPlaylist();
  if (!pl) { nav = { type: 'playlists' }; return render(); }
  setHeader({ title: pl.name, back: true, menu: true });
  const list = pl.songIds.map((id) => songs.get(id)).filter(Boolean);
  view.innerHTML = `
    <div class="actions">
      <button class="btn primary" id="plPlay" ${list.length ? '' : 'disabled'}>${I.play}전체 재생</button>
      <button class="btn" id="plShuffle" ${list.length ? '' : 'disabled'}>${I.shuffle}셔플</button>
      <button class="btn" id="plAdd">${I.plus}곡 넣기</button>
    </div>
    ${list.length ? '' : '<div class="empty"><b>곡이 없어요</b>\'곡 넣기\'로 이 재생목록에 곡을 넣어 보세요.</div>'}
    <ul class="list" id="plSongs">${list.map((s, i) => songRow(s, `data-i="${i}"`)).join('')}</ul>
    ${list.length ? `<div class="foot">곡 ${list.length}개 · ${fmtTime(list.reduce((t, s) => t + (s.duration || 0), 0))}</div>` : ''}`;
  const ids = list.map((s) => s.id);
  $('plPlay').onclick = () => playContext(ids, 0, pl.name, false);
  $('plShuffle').onclick = () => playContext(ids, -1, pl.name, true);
  $('plAdd').onclick = () => addSongsToPlaylistSheet(pl.id);
  $('plSongs').onclick = (e) => {
    const row = e.target.closest('.row');
    if (!row) return;
    const i = +row.dataset.i;
    if (e.target.closest('.more')) return playlistSongMenu(pl.id, i);
    playContext(ids, i, pl.name);
  };
}

function openPlaylist(id) {
  nav = { type: 'playlist', id };
  window.scrollTo(0, 0);
  render();
  pushLayer(() => {
    nav = { type: 'playlists' };
    render();
  });
}

$('backBtn').innerHTML = I.back;
$('backBtn').onclick = () => popLayer();
$('headMenuBtn').innerHTML = I.more;
$('headMenuBtn').onclick = () => { if (nav.type === 'playlist') playlistMenu(nav.id); };

document.querySelectorAll('#tabs button').forEach((b) => {
  b.onclick = () => {
    nav = { type: b.dataset.tab };
    window.scrollTo(0, 0);
    render();
  };
});

// ---------- 메뉴 ----------
function songMenu(id) {
  const s = songs.get(id);
  if (!s) return;
  showActions(s.title, [
    { label: '다음에 재생', icon: I.playNext, run: () => playNext(id) },
    { label: '재생목록에 넣기', icon: I.addTo, run: () => addToPlaylistSheet([id]) },
    { label: '곡 삭제', icon: I.trash, danger: true, run: () => removeSong(id) },
  ]);
}

function playlistSongMenu(plId, index) {
  const pl = playlists.find((p) => p.id === plId);
  const visible = pl.songIds.filter((id) => songs.has(id));
  const id = visible[index];
  const s = songs.get(id);
  const items = [{ label: '다음에 재생', icon: I.playNext, run: () => playNext(id) }];
  if (index > 0) items.push({ label: '위로 이동', icon: I.up, run: () => moveInPlaylist(plId, index, -1) });
  if (index < visible.length - 1) items.push({ label: '아래로 이동', icon: I.dn, run: () => moveInPlaylist(plId, index, 1) });
  items.push({ label: '다른 재생목록에도 넣기', icon: I.addTo, run: () => addToPlaylistSheet([id]) });
  items.push({ label: '이 재생목록에서 빼기', icon: I.remove, danger: true, run: () => removeFromPlaylist(plId, id) });
  showActions(s.title, items);
}

function playlistMenu(id) {
  const pl = playlists.find((p) => p.id === id);
  if (!pl) return;
  showActions(pl.name, [
    { label: '이름 바꾸기', icon: I.edit, run: () => renamePlaylist(id) },
    { label: '재생목록 삭제', icon: I.trash, danger: true, run: () => deletePlaylist(id) },
  ]);
}

// ---------- 재생목록 ----------
async function savePlaylist(pl) {
  await db.put('playlists', pl);
}

async function createPlaylist(withSongIds = []) {
  const name = await showPrompt('새 재생목록 이름', `재생목록 ${playlists.length + 1}`, '만들기');
  if (!name) return null;
  const pl = { id: uid(), name, songIds: [...withSongIds], createdAt: Date.now() };
  playlists.push(pl);
  await savePlaylist(pl);
  render();
  toast(withSongIds.length ? `'${name}'${eul(name)} 만들고 곡을 넣었어요` : `'${name}'${eul(name)} 만들었어요`);
  return pl;
}

async function renamePlaylist(id) {
  const pl = playlists.find((p) => p.id === id);
  const name = await showPrompt('재생목록 이름 바꾸기', pl.name, '저장');
  if (!name) return;
  pl.name = name;
  await savePlaylist(pl);
  if (state.ctxPlaylist === id) state.ctx = name;
  render();
}

async function deletePlaylist(id) {
  const pl = playlists.find((p) => p.id === id);
  const ok = await showConfirm(`'${esc(pl.name)}' 재생목록을 삭제할까요?<br>곡 파일은 그대로 남아요.`, '삭제', true);
  if (!ok) return;
  playlists = playlists.filter((p) => p.id !== id);
  await db.del('playlists', id);
  if (nav.type === 'playlist' && nav.id === id) await popLayer();
  render();
  toast('재생목록을 삭제했어요');
}

function addToPlaylistSheet(ids) {
  const items = playlists.map((pl) => ({
    label: pl.name,
    icon: I.list,
    run: async () => {
      const add = ids.filter((id) => !pl.songIds.includes(id));
      if (!add.length) return toast(`이미 '${pl.name}'에 있어요`);
      pl.songIds.push(...add);
      await savePlaylist(pl);
      render();
      toast(`'${pl.name}'에 넣었어요`);
    },
  }));
  items.unshift({ label: '새 재생목록 만들기', icon: I.plus, run: () => createPlaylist(ids) });
  showActions('재생목록에 넣기', items);
}

function addSongsToPlaylistSheet(plId) {
  const pl = playlists.find((p) => p.id === plId);
  const all = sortedSongs();
  if (!all.length) return toast('먼저 전체 곡에서 곡을 추가해 주세요');
  const picked = new Set();
  let q = '';
  openSheet(`<div class="sheet-title">'${esc(pl.name)}'에 곡 넣기</div>
    <div class="search" style="flex:none">${I.search}<input id="pickSearch" type="search" placeholder="곡, 가수 검색"></div>
    <div class="sheet-scroll" id="pickList"></div>
    <div class="sheet-buttons"><button class="btn" id="pickAll">보이는 곡 모두 선택</button><button class="btn primary" id="pickOk" disabled>넣기</button></div>`);
  const draw = () => {
    const list = all.filter((s) => !q || `${s.title} ${s.artist}`.toLowerCase().includes(q));
    $('pickList').innerHTML = list.map((s) => {
      const already = pl.songIds.includes(s.id);
      return `<div class="check-row ${already ? 'already on' : ''} ${picked.has(s.id) ? 'on' : ''}" data-id="${s.id}">
        <div class="thumb">${thumbHtml(s)}</div>
        <div class="meta"><div class="t">${esc(s.title)}</div><div class="a">${already ? '이미 들어 있음' : esc(s.artist || '알 수 없는 가수')}</div></div>
        <span class="check">${I.check}</span></div>`;
    }).join('') || '<div class="empty">찾는 곡이 없어요</div>';
    $('pickOk').disabled = !picked.size;
    $('pickOk').textContent = picked.size ? `${picked.size}곡 넣기` : '넣기';
  };
  draw();
  $('pickSearch').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
  $('pickList').onclick = (e) => {
    const row = e.target.closest('.check-row');
    if (!row || row.classList.contains('already')) return;
    const id = row.dataset.id;
    if (picked.has(id)) picked.delete(id); else picked.add(id);
    draw();
  };
  $('pickAll').onclick = () => {
    $('pickList').querySelectorAll('.check-row:not(.already)').forEach((r) => picked.add(r.dataset.id));
    draw();
  };
  $('pickOk').onclick = async () => {
    const add = all.filter((s) => picked.has(s.id)).map((s) => s.id);
    pl.songIds.push(...add);
    await savePlaylist(pl);
    await popLayer();
    render();
    toast(`${add.length}곡을 넣었어요`);
  };
}

async function moveInPlaylist(plId, index, dir) {
  const pl = playlists.find((p) => p.id === plId);
  const visible = pl.songIds.filter((id) => songs.has(id));
  const j = index + dir;
  [visible[index], visible[j]] = [visible[j], visible[index]];
  pl.songIds = visible;
  await savePlaylist(pl);
  render();
}

async function removeFromPlaylist(plId, songId) {
  const pl = playlists.find((p) => p.id === plId);
  pl.songIds = pl.songIds.filter((id) => id !== songId);
  await savePlaylist(pl);
  render();
  toast('재생목록에서 뺐어요');
}

// ---------- 곡 추가 ----------
function probeAudio(blob) {
  return new Promise((resolve) => {
    const a = new Audio();
    const url = URL.createObjectURL(blob);
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      a.removeAttribute('src');
      a.load();
      URL.revokeObjectURL(url);
      resolve(v);
    };
    a.preload = 'metadata';
    a.onloadedmetadata = () => finish(isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => finish(-1);
    setTimeout(() => finish(0), 15000);
    a.src = url;
  });
}

async function resizeImage(blob, size) {
  try {
    const bmp = await createImageBitmap(blob);
    const s = Math.min(bmp.width, bmp.height);
    const out = Math.min(size, s);
    const c = document.createElement('canvas');
    c.width = out;
    c.height = out;
    c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, out, out);
    bmp.close?.();
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
  } catch {
    return null;
  }
}

function isAudioFile(f) {
  return /\.(mp3|m4a)$/i.test(f.name) || /^audio\/(mpeg|mp3|mp4|x-m4a|aac)$/i.test(f.type);
}

async function importFiles(files) {
  const list = [...files];
  if (!list.length) return;
  const existing = new Set([...songs.values()].map((s) => s.srcKey));
  let added = 0;
  const skipped = [];
  const failed = [];
  const alac = [];

  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    toast(`곡 추가 중… ${i + 1} / ${list.length}`, 0);
    if (!isAudioFile(f)) { failed.push(f.name); continue; }
    const key = `${f.name}|${f.size}`;
    if (existing.has(key)) { skipped.push(f.name); continue; }

    const tags = await readTags(f);
    const duration = await probeAudio(f);
    if (duration < 0) {
      if (tags.codec === 'alac') alac.push(tags.title); else failed.push(f.name);
      continue;
    }
    let cover = null;
    let thumb = null;
    if (tags.picture) {
      cover = await resizeImage(tags.picture, 600);
      thumb = cover ? await resizeImage(cover, 160) : null;
    }
    const song = {
      id: uid(),
      title: tags.title,
      artist: tags.artist,
      album: tags.album,
      duration,
      cover,
      thumb,
      fileName: f.name,
      type: f.type || (/\.m4a$/i.test(f.name) ? 'audio/mp4' : 'audio/mpeg'),
      size: f.size,
      srcKey: key,
      addedAt: Date.now(),
    };
    const blob = new Blob([f], { type: song.type });
    try {
      await db.addSong(song, blob);
    } catch (e) {
      console.error(e);
      toast(e?.name === 'QuotaExceededError'
        ? '폰 저장공간이 부족해서 더 넣지 못했어요'
        : '저장하는 중에 문제가 생겼어요', 4000);
      break;
    }
    songs.set(song.id, song);
    existing.add(key);
    added++;
  }

  if (added && navigator.storage?.persist) {
    try { await navigator.storage.persist(); } catch { /* 무시 */ }
  }

  render();
  const msgs = [];
  if (added) msgs.push(`${added}곡을 추가했어요`);
  if (skipped.length) msgs.push(`이미 있는 곡 ${skipped.length}개는 건너뛰었어요`);
  if (alac.length) msgs.push(`애플 무손실(ALAC) 파일 ${alac.length}개는 재생할 수 없어서 넣지 않았어요`);
  if (failed.length) msgs.push(`재생할 수 없는 파일 ${failed.length}개는 넣지 않았어요 (${failed.slice(0, 2).join(', ')}${failed.length > 2 ? ' 외' : ''})`);
  toast(msgs.join('\n') || '추가한 곡이 없어요', msgs.length > 1 || alac.length || failed.length ? 6000 : 2600);
}

$('fileInput').addEventListener('change', async (e) => {
  const files = e.target.files;
  await importFiles(files);
  e.target.value = '';
});

async function removeSong(id) {
  const s = songs.get(id);
  const ok = await showConfirm(`'${esc(s.title)}'${eul(s.title)} 삭제할까요?<br>앱 안에 저장된 파일이 지워지고, 모든 재생목록에서도 빠져요.`, '삭제', true);
  if (!ok) return;
  await db.deleteSong(id);
  songs.delete(id);
  const u = thumbUrls.get(id);
  if (u) { URL.revokeObjectURL(u); thumbUrls.delete(id); }
  playlists.forEach((pl) => { pl.songIds = pl.songIds.filter((x) => x !== id); });

  // 재생 대기열에서도 빼기
  const qi = state.queue.indexOf(id);
  if (qi >= 0) {
    const wasCurrent = id === currentId;
    const curQueueIndex = state.order[state.pos];
    state.queue.splice(qi, 1);
    state.order = state.order.filter((x) => x !== qi).map((x) => (x > qi ? x - 1 : x));
    if (wasCurrent) {
      audio.pause();
      if (!state.order.length) {
        clearPlayer();
      } else {
        if (state.pos >= state.order.length) state.pos = 0;
        await loadCurrent(false);
      }
    } else {
      const newCur = curQueueIndex > qi ? curQueueIndex - 1 : curQueueIndex;
      state.pos = state.order.indexOf(newCur);
    }
    saveState();
  }
  render();
  toast('곡을 삭제했어요');
}

// ---------- 재생 ----------
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildOrder(startIndex) {
  const n = state.queue.length;
  const idx = [...Array(n).keys()];
  if (state.shuffle) {
    const first = startIndex >= 0 ? startIndex : Math.floor(Math.random() * n);
    const rest = shuffleArray(idx.filter((i) => i !== first));
    state.order = [first, ...rest];
    state.pos = 0;
  } else {
    state.order = idx;
    state.pos = Math.max(0, startIndex);
  }
}

// ids: 재생할 곡들, start: 시작 곡 번호(-1이면 아무 곡), shuffle: 셔플 켜기/끄기 (생략하면 그대로)
async function playContext(ids, start, ctxName, shuffle) {
  if (!ids.length) return;
  if (shuffle !== undefined) state.shuffle = shuffle;
  state.queue = [...ids];
  state.ctx = ctxName;
  state.ctxPlaylist = nav.type === 'playlist' ? nav.id : null;
  buildOrder(start);
  errorStreak = 0;
  await loadCurrent(true);
  saveState();
}

function playNext(id) {
  if (currentId == null || !state.queue.length) {
    return playContext([id], 0, '다음에 재생', false);
  }
  state.queue.push(id);
  const qi = state.queue.length - 1;
  state.order.splice(state.pos + 1, 0, qi);
  saveState();
  toast('다음 곡으로 넣었어요');
}

function clearPlayer() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = null;
  currentId = null;
  state.queue = [];
  state.order = [];
  state.pos = -1;
  $('mini').hidden = true;
  if (!$('player').hidden) popLayer();
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
  saveState();
  render();
}

async function loadCurrent(autoplay, startAt = 0) {
  const id = state.queue[state.order[state.pos]];
  const song = songs.get(id);
  if (!song) return;
  const file = await db.get('files', id);
  if (!file) {
    toast(`'${song.title}' 파일을 찾을 수 없어요`);
    return;
  }
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(file.blob);
  currentId = id;
  audio.src = currentUrl;
  if (startAt > 0) {
    audio.addEventListener('loadedmetadata', () => { audio.currentTime = Math.min(startAt, audio.duration || startAt); }, { once: true });
  }
  updateNowPlaying(song);
  if (autoplay) {
    try { await audio.play(); } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
  }
  refreshPlayingRows();
}

function next(auto = false) {
  if (!state.order.length) return;
  if (state.pos < state.order.length - 1) {
    state.pos++;
    saveState();
    return loadCurrent(true);
  }
  // 마지막 곡 다음
  if (auto && state.repeat === 'off') {
    // 반복 꺼짐: 마지막 곡이 끝나면 처음 곡에서 멈춤
    state.pos = 0;
    saveState();
    return loadCurrent(false);
  }
  if (state.shuffle && state.order.length > 1) {
    // 한 바퀴 돌면 순서를 새로 섞기 (방금 들은 곡이 바로 또 나오지 않게)
    const last = state.order[state.order.length - 1];
    buildOrder(-1);
    if (state.order[0] === last) [state.order[0], state.order[1]] = [state.order[1], state.order[0]];
  } else {
    state.pos = 0;
  }
  saveState();
  return loadCurrent(true);
}

function prev() {
  if (!state.order.length) return;
  if (audio.currentTime > 3 || state.order.length === 1) {
    audio.currentTime = 0;
    return;
  }
  state.pos = state.pos > 0 ? state.pos - 1 : state.order.length - 1;
  saveState();
  loadCurrent(true);
}

function togglePlay() {
  if (!currentId) {
    const ids = sortedSongs().map((s) => s.id);
    if (ids.length) playContext(ids, 0, '전체 곡');
    return;
  }
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

function toggleShuffle() {
  const curIdx = state.order[state.pos];
  state.shuffle = !state.shuffle;
  if (state.queue.length) {
    if (state.shuffle) {
      const rest = shuffleArray([...state.queue.keys()].filter((i) => i !== curIdx));
      state.order = [curIdx, ...rest];
      state.pos = 0;
    } else {
      state.order = [...state.queue.keys()];
      state.pos = Math.max(0, curIdx);
    }
  }
  saveState();
  updateModeButtons();
  toast(state.shuffle ? '셔플 켬' : '셔플 끔', 1500);
}

function cycleRepeat() {
  state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
  saveState();
  updateModeButtons();
  toast({ off: '반복 끔', all: '전체 반복', one: '한 곡 반복' }[state.repeat], 1500);
}

audio.addEventListener('ended', () => {
  if (state.repeat === 'one') {
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return;
  }
  next(true);
});

audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return;
  const song = songs.get(currentId);
  errorStreak++;
  toast(`재생할 수 없는 파일이에요: ${song ? song.title : ''}`, 3500);
  if (errorStreak < state.order.length) setTimeout(() => next(false), 1200);
});

audio.addEventListener('playing', () => { errorStreak = 0; });

// ---------- 화면 갱신 ----------
function updateNowPlaying(song) {
  $('mini').hidden = false;
  $('miniTitle').textContent = song.title;
  $('miniArtist').textContent = song.artist || '알 수 없는 가수';
  $('miniArt').innerHTML = thumbHtml(song);
  $('playerTitle').textContent = song.title;
  $('playerArtist').textContent = [song.artist, song.album].filter(Boolean).join(' · ') || '알 수 없는 가수';
  $('playerCtx').textContent = state.ctx ? `재생 중 · ${state.ctx}` : '';

  if (coverUrl) URL.revokeObjectURL(coverUrl);
  coverUrl = song.cover ? URL.createObjectURL(song.cover) : null;
  $('playerArt').innerHTML = coverUrl ? `<img src="${coverUrl}" alt="">` : I.note;
  $('durTime').textContent = fmtTime(song.duration);

  if ('mediaSession' in navigator) {
    const artwork = coverUrl
      ? [{ src: coverUrl, sizes: '600x600', type: 'image/jpeg' }]
      : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist || '',
      album: song.album || '',
      artwork,
    });
  }
}

function updatePlayButtons() {
  const icon = audio.paused ? I.play : I.pause;
  $('playBtn').innerHTML = icon;
  $('miniPlay').innerHTML = icon;
  $('playBtn').setAttribute('aria-label', audio.paused ? '재생' : '일시정지');
  document.querySelectorAll('.eq').forEach((e) => e.classList.toggle('paused', audio.paused));
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
}

function updateModeButtons() {
  $('shuffleBtn').innerHTML = I.shuffle;
  $('shuffleBtn').classList.toggle('on', state.shuffle);
  $('repeatBtn').innerHTML = state.repeat === 'one' ? I.repeatOne : I.repeat;
  $('repeatBtn').classList.toggle('on', state.repeat !== 'off');
  const parts = [];
  if (state.shuffle) parts.push('셔플');
  if (state.repeat === 'all') parts.push('전체 반복');
  if (state.repeat === 'one') parts.push('한 곡 반복');
  $('modeLabel').textContent = parts.join(' · ');
}

function refreshPlayingRows() {
  document.querySelectorAll('.list .row[data-id]').forEach((row) => {
    if (nav.type === 'playlists') return;
    const song = songs.get(row.dataset.id);
    if (!song) return;
    const playing = row.dataset.id === currentId;
    if (playing !== row.classList.contains('playing')) {
      const tmp = document.createElement('ul');
      tmp.innerHTML = songRow(song, row.dataset.i !== undefined ? `data-i="${row.dataset.i}"` : '');
      row.replaceWith(tmp.firstElementChild);
    }
  });
}

let seeking = false;
let lastSave = 0;
function updateProgress() {
  const d = audio.duration || songs.get(currentId)?.duration || 0;
  const t = audio.currentTime || 0;
  const pct = d ? (t / d) * 100 : 0;
  $('miniBar').style.width = pct + '%';
  if (!seeking) {
    $('seek').value = d ? Math.round((t / d) * 1000) : 0;
    $('seek').style.setProperty('--p', pct + '%');
    $('curTime').textContent = fmtTime(t);
  }
  if (isFinite(audio.duration)) $('durTime').textContent = fmtTime(audio.duration);
  if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && isFinite(audio.duration) && audio.duration > 0) {
    try {
      navigator.mediaSession.setPositionState({ duration: audio.duration, position: Math.min(t, audio.duration), playbackRate: audio.playbackRate || 1 });
    } catch { /* 무시 */ }
  }
  const now = Date.now();
  if (now - lastSave > 5000) { lastSave = now; saveState(); }
}

audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('loadedmetadata', updateProgress);
audio.addEventListener('play', updatePlayButtons);
audio.addEventListener('pause', () => { updatePlayButtons(); saveState(); });

const seek = $('seek');
seek.addEventListener('input', () => {
  seeking = true;
  const d = audio.duration || 0;
  $('curTime').textContent = fmtTime((seek.value / 1000) * d);
  seek.style.setProperty('--p', seek.value / 10 + '%');
});
seek.addEventListener('change', () => {
  const d = audio.duration || 0;
  if (d) audio.currentTime = (seek.value / 1000) * d;
  seeking = false;
});

// ---------- 전체 플레이어 열고 닫기 ----------
function openPlayer() {
  if (!currentId) return;
  $('player').hidden = false;
  pushLayer(() => { $('player').hidden = true; });
}
$('miniOpen').onclick = openPlayer;
$('playerClose').innerHTML = I.down;
$('playerClose').onclick = () => popLayer();

$('miniPlay').onclick = togglePlay;
$('playBtn').onclick = togglePlay;
$('miniNext').innerHTML = I.next;
$('miniNext').onclick = () => next(false);
$('nextBtn').innerHTML = I.next;
$('nextBtn').onclick = () => next(false);
$('prevBtn').innerHTML = I.prev;
$('prevBtn').onclick = prev;
$('shuffleBtn').onclick = toggleShuffle;
$('repeatBtn').onclick = cycleRepeat;

// ---------- 잠금화면·알림창 조작 ----------
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const set = (a, fn) => { try { ms.setActionHandler(a, fn); } catch { /* 지원 안 함 */ } };
  set('play', () => audio.play().catch(() => {}));
  set('pause', () => audio.pause());
  set('nexttrack', () => next(false));
  set('previoustrack', () => prev());
  set('seekto', (d) => { if (d.seekTime != null) audio.currentTime = d.seekTime; });
  set('seekbackward', (d) => { audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 10)); });
  set('seekforward', (d) => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + (d.seekOffset || 10)); });
}

// ---------- 상태 저장·복원 ----------
function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({
      queue: state.queue,
      order: state.order,
      pos: state.pos,
      ctx: state.ctx,
      ctxPlaylist: state.ctxPlaylist || null,
      shuffle: state.shuffle,
      repeat: state.repeat,
      time: audio.currentTime || 0,
    }));
  } catch { /* 저장 못 해도 계속 */ }
}

async function restoreState() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch { /* 무시 */ }
  if (!saved) return;
  state.shuffle = !!saved.shuffle;
  state.repeat = ['off', 'all', 'one'].includes(saved.repeat) ? saved.repeat : 'off';
  updateModeButtons();
  const curId = saved.queue?.[saved.order?.[saved.pos]];
  // 지워진 곡 빼고 다시 만들기
  const keep = (saved.queue || []).map((id, i) => (songs.has(id) ? i : -1));
  const queue = [];
  const remap = new Map();
  keep.forEach((i) => { if (i >= 0) { remap.set(i, queue.length); queue.push(saved.queue[i]); } });
  if (!queue.length) return;
  state.queue = queue;
  state.order = (saved.order || []).filter((i) => remap.has(i)).map((i) => remap.get(i));
  if (state.order.length !== queue.length) state.order = [...queue.keys()];
  state.ctx = saved.ctx || '';
  state.ctxPlaylist = saved.ctxPlaylist || null;
  const curQ = queue.indexOf(curId);
  state.pos = curQ >= 0 ? Math.max(0, state.order.indexOf(curQ)) : 0;
  await loadCurrent(false, curQ >= 0 ? saved.time || 0 : 0);
  updateProgress();
}

// ---------- 시작 ----------
async function init() {
  updatePlayButtons();
  updateModeButtons();
  try {
    const [songList, plList] = await Promise.all([db.getAll('songs'), db.getAll('playlists')]);
    songs = new Map(songList.map((s) => [s.id, s]));
    playlists = plList.sort((a, b) => a.createdAt - b.createdAt);
  } catch (e) {
    console.error(e);
    toast('저장된 곡을 불러오지 못했어요', 5000);
  }
  render();
  await restoreState();
}

init();

// ---------- 오프라인 사용 준비 ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            toast('새 버전이 준비됐어요. 앱을 닫았다 다시 열면 적용돼요.', 5000);
          }
        });
      });
    }).catch((e) => console.warn('오프라인 준비 실패', e));
  });
}

window.addEventListener('beforeunload', saveState);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveState(); });
