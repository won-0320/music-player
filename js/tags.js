// mp3(ID3) / m4a(MP4) 파일에서 제목·가수·앨범·앨범 사진을 읽습니다.
// 인터넷 없이 동작하도록 외부 라이브러리 없이 직접 읽어요.

const latin1 = new TextDecoder('latin1');
const utf8Fatal = new TextDecoder('utf-8', { fatal: true });
const utf8 = new TextDecoder('utf-8');
let eucKr = null;
try { eucKr = new TextDecoder('euc-kr'); } catch { /* 지원 안 하면 생략 */ }

function cleanText(s) {
  return (s || '').replace(/\u0000+$/g, '').replace(/\u0000/g, '').trim();
}

// 인코딩 표시가 없는(ISO-8859-1) 글자는 한국 파일에서 EUC-KR인 경우가 많아요.
function decodeLegacy(bytes) {
  let high = false;
  for (const b of bytes) if (b >= 0x80) { high = true; break; }
  if (!high) return latin1.decode(bytes);
  try { return utf8Fatal.decode(bytes); } catch { /* utf-8 아님 */ }
  if (eucKr) return eucKr.decode(bytes);
  return latin1.decode(bytes);
}

function decodeUtf16(bytes, bigEndianDefault) {
  let le = !bigEndianDefault;
  let start = 0;
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) { le = true; start = 2; }
    else if (bytes[0] === 0xfe && bytes[1] === 0xff) { le = false; start = 2; }
  }
  return new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(bytes.subarray(start));
}

function decodeText(enc, bytes) {
  switch (enc) {
    case 1: return cleanText(decodeUtf16(bytes, false));
    case 2: return cleanText(decodeUtf16(bytes, true));
    case 3: return cleanText(utf8.decode(bytes));
    default: return cleanText(decodeLegacy(bytes));
  }
}

// 문자열 끝(0 또는 00 00) 위치 찾기
function findTerminator(bytes, start, enc) {
  if (enc === 1 || enc === 2) {
    for (let i = start; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
    }
    return bytes.length;
  }
  for (let i = start; i < bytes.length; i++) if (bytes[i] === 0) return i;
  return bytes.length;
}

function synchsafe(b0, b1, b2, b3) {
  return ((b0 & 0x7f) << 21) | ((b1 & 0x7f) << 14) | ((b2 & 0x7f) << 7) | (b3 & 0x7f);
}

function removeUnsync(bytes) {
  const out = new Uint8Array(bytes.length);
  let j = 0;
  for (let i = 0; i < bytes.length; i++) {
    out[j++] = bytes[i];
    if (bytes[i] === 0xff && bytes[i + 1] === 0x00) i++;
  }
  return out.subarray(0, j);
}

async function readBytes(file, start, end) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer());
}

async function readId3v2(file) {
  const head = await readBytes(file, 0, 10);
  if (head.length < 10 || latin1.decode(head.subarray(0, 3)) !== 'ID3') return null;
  const ver = head[3];
  const flags = head[5];
  const size = synchsafe(head[6], head[7], head[8], head[9]);
  let tag = await readBytes(file, 10, 10 + size);
  if ((flags & 0x80) && ver < 4) tag = removeUnsync(tag);

  let pos = 0;
  if (flags & 0x40) {
    // 확장 헤더 건너뛰기
    if (ver === 3) pos = 4 + ((tag[0] << 24) | (tag[1] << 16) | (tag[2] << 8) | tag[3]);
    else if (ver === 4) pos = synchsafe(tag[0], tag[1], tag[2], tag[3]);
  }

  const out = {};
  const idLen = ver === 2 ? 3 : 4;
  const headLen = ver === 2 ? 6 : 10;
  const map = ver === 2
    ? { TT2: 'title', TP1: 'artist', TAL: 'album', PIC: 'picture' }
    : { TIT2: 'title', TPE1: 'artist', TALB: 'album', APIC: 'picture' };

  while (pos + headLen <= tag.length) {
    const id = latin1.decode(tag.subarray(pos, pos + idLen));
    if (!/^[A-Z0-9]+$/.test(id)) break; // 패딩 구간
    let fsize;
    if (ver === 2) fsize = (tag[pos + 3] << 16) | (tag[pos + 4] << 8) | tag[pos + 5];
    else if (ver === 4) fsize = synchsafe(tag[pos + 4], tag[pos + 5], tag[pos + 6], tag[pos + 7]);
    else fsize = ((tag[pos + 4] << 24) | (tag[pos + 5] << 16) | (tag[pos + 6] << 8) | tag[pos + 7]) >>> 0;
    let fflags2 = ver >= 3 ? tag[pos + 9] : 0;
    const start = pos + headLen;
    const end = start + fsize;
    if (fsize <= 0 || end > tag.length) break;
    let data = tag.subarray(start, end);
    if (ver === 4) {
      if (fflags2 & 0x01) data = data.subarray(4); // 데이터 길이 표시
      if (fflags2 & 0x02) data = removeUnsync(data);
    }
    const key = map[id];
    if (key && !out[key] && data.length > 1) {
      try {
        if (key === 'picture') {
          const pic = parseId3Picture(data, ver);
          if (pic) out.picture = pic;
        } else {
          const text = decodeText(data[0], data.subarray(1)).split('\u0000')[0];
          if (text) out[key] = text;
        }
      } catch { /* 깨진 항목은 건너뜀 */ }
    }
    pos = end;
  }
  return out;
}

function parseId3Picture(data, ver) {
  const enc = data[0];
  let mime;
  let p;
  if (ver === 2) {
    const fmt = latin1.decode(data.subarray(1, 4)).toUpperCase();
    mime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
    p = 4;
  } else {
    const mEnd = findTerminator(data, 1, 0);
    mime = latin1.decode(data.subarray(1, mEnd)).toLowerCase() || 'image/jpeg';
    if (!mime.includes('/')) mime = 'image/' + (mime === 'png' ? 'png' : 'jpeg');
    p = mEnd + 1;
  }
  p += 1; // 사진 종류
  const dEnd = findTerminator(data, p, enc);
  p = dEnd + (enc === 1 || enc === 2 ? 2 : 1);
  const img = data.slice(p);
  if (img.length < 16) return null;
  return new Blob([img], { type: mime });
}

async function readId3v1(file) {
  if (file.size < 128) return null;
  const b = await readBytes(file, file.size - 128, file.size);
  if (latin1.decode(b.subarray(0, 3)) !== 'TAG') return null;
  const t = (s, e) => cleanText(decodeLegacy(b.subarray(s, e)));
  return { title: t(3, 33), artist: t(33, 63), album: t(63, 93) };
}

// ---------- m4a ----------
const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'udta', 'ilst', 'meta']);

function atomType(bytes, p) {
  return String.fromCharCode(bytes[p], bytes[p + 1], bytes[p + 2], bytes[p + 3]);
}

function u32(b, p) {
  return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
}

async function findTopAtom(file, name) {
  let pos = 0;
  while (pos + 8 <= file.size) {
    const h = await readBytes(file, pos, pos + 16);
    let size = u32(h, 0);
    const type = atomType(h, 4);
    let headerLen = 8;
    if (size === 1) {
      size = u32(h, 8) * 4294967296 + u32(h, 12);
      headerLen = 16;
    } else if (size === 0) {
      size = file.size - pos;
    }
    if (size < headerLen) return null;
    if (type === name) return { start: pos, size, headerLen };
    pos += size;
  }
  return null;
}

function walkMp4(bytes, start, end, out) {
  let p = start;
  while (p + 8 <= end) {
    let size = u32(bytes, p);
    const type = atomType(bytes, p + 4);
    let hl = 8;
    if (size === 1) { size = u32(bytes, p + 8) * 4294967296 + u32(bytes, p + 12); hl = 16; }
    else if (size === 0) size = end - p;
    if (size < hl || p + size > end) break;
    const bodyStart = p + hl;
    const bodyEnd = p + size;

    if (type === 'meta') {
      // 보통 버전/플래그 4바이트가 붙어 있고, QuickTime 방식은 없어요.
      const skip = atomType(bytes, bodyStart + 4) === 'hdlr' ? 0 : 4;
      walkMp4(bytes, bodyStart + skip, bodyEnd, out);
    } else if (type === 'stsd') {
      if (bodyStart + 16 <= bodyEnd) out.codec = atomType(bytes, bodyStart + 12);
    } else if (CONTAINERS.has(type)) {
      walkMp4(bytes, bodyStart, bodyEnd, out);
    } else if (out.inIlstKeys.has(type)) {
      readIlstItem(bytes, bodyStart, bodyEnd, type, out);
    }
    p = bodyEnd;
  }
}

function readIlstItem(bytes, start, end, type, out) {
  let p = start;
  while (p + 16 <= end) {
    const size = u32(bytes, p);
    if (size < 16 || p + size > end) break;
    if (atomType(bytes, p + 4) === 'data') {
      const kind = u32(bytes, p + 8) & 0xffffff;
      const payload = bytes.subarray(p + 16, p + size);
      const key = out.inIlstKeys.get(type);
      if (key === 'picture') {
        if (!out.picture && payload.length > 16) {
          const mime = kind === 14 ? 'image/png' : 'image/jpeg';
          out.picture = new Blob([payload.slice()], { type: mime });
        }
      } else if (!out[key]) {
        const text = cleanText(utf8.decode(payload));
        if (text) out[key] = text;
      }
      return;
    }
    p += size;
  }
}

async function readMp4(file) {
  const head = await readBytes(file, 0, 12);
  if (head.length < 12 || atomType(head, 4) !== 'ftyp') return null;
  const moov = await findTopAtom(file, 'moov');
  if (!moov || moov.size > 80 * 1024 * 1024) return {};
  const bytes = await readBytes(file, moov.start, moov.start + moov.size);
  const out = {
    inIlstKeys: new Map([
      ['©nam', 'title'],
      ['©ART', 'artist'],
      ['aART', 'albumArtist'],
      ['©alb', 'album'],
      ['covr', 'picture'],
    ]),
  };
  walkMp4(bytes, moov.headerLen, bytes.length, out);
  delete out.inIlstKeys;
  if (!out.artist && out.albumArtist) out.artist = out.albumArtist;
  delete out.albumArtist;
  return out;
}

export function nameFromFile(file) {
  return file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim() || '제목 없음';
}

// 파일 하나의 정보 읽기. 실패해도 파일 이름은 돌려줘요.
export async function readTags(file) {
  let tags = {};
  try {
    tags = (await readMp4(file)) || (await readId3v2(file)) || {};
    if (!tags.title || !tags.artist) {
      const v1 = await readId3v1(file);
      if (v1) {
        tags.title = tags.title || v1.title;
        tags.artist = tags.artist || v1.artist;
        tags.album = tags.album || v1.album;
      }
    }
  } catch (e) {
    console.warn('태그 읽기 실패', file.name, e);
  }
  return {
    title: tags.title || nameFromFile(file),
    artist: tags.artist || '',
    album: tags.album || '',
    picture: tags.picture || null,
    codec: tags.codec || null,
  };
}
