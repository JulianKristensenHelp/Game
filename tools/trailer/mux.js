// Small MP4 and WebM writers for the intro video (Endringsprompt 11). WebCodecs in the browser does the encoding
// (H.264 + AAC, VP9 + Opus); these only put the encoded packets into a file. No dependencies.
//  - MP4: ftyp + moov + mdat («fast start»: the index comes first, so the video can start playing while it loads).
//  - WebM: EBML header + one Segment with Info, Tracks and Clusters (one cluster per video keyframe).

/**
 * @typedef {{data: Uint8Array, time: number, dur: number, key: boolean}} Packet time and dur in seconds
 */

// ---------------------------------------------------------------- bytes

class Bytes {
  constructor() {
    /** @type {number[]} */
    this.a = [];
  }
  u8(v) { this.a.push(v & 255); return this; }
  u16(v) { return this.u8(v >>> 8).u8(v); }
  u24(v) { return this.u8(v >>> 16).u8(v >>> 8).u8(v); }
  u32(v) { return this.u8(v >>> 24).u8(v >>> 16).u8(v >>> 8).u8(v); }
  str(s) { for (const c of s) this.u8(c.charCodeAt(0)); return this; }
  raw(b) { for (const x of b) this.a.push(x); return this; }
  zeros(n) { for (let i = 0; i < n; i++) this.a.push(0); return this; }
  get bytes() { return Uint8Array.from(this.a); }
}

const concat = (parts) => {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

// ---------------------------------------------------------------- MP4

/** A box: size + type + content. */
function box(type, ...content) {
  const body = concat(content.map((c) => (c instanceof Uint8Array ? c : c.bytes)));
  return concat([new Bytes().u32(8 + body.length).str(type).bytes, body]);
}
/** A full box (version + flags). */
function fbox(type, version, flags, ...content) {
  return box(type, new Bytes().u8(version).u24(flags), ...content);
}

const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000];

/** An MPEG-4 descriptor with a 4-byte length. */
function descriptor(tag, body) {
  const n = body.length;
  return concat([Uint8Array.from([tag, 0x80 | ((n >> 21) & 127), 0x80 | ((n >> 14) & 127), 0x80 | ((n >> 7) & 127), n & 127]), body]);
}

/** Run-length time-to-sample table. */
function stts(durs) {
  const runs = [];
  for (const d of durs) {
    if (runs.length && runs[runs.length - 1][1] === d) runs[runs.length - 1][0]++;
    else runs.push([1, d]);
  }
  const b = new Bytes().u32(runs.length);
  for (const [c, d] of runs) b.u32(c).u32(d);
  return fbox('stts', 0, 0, b);
}

function track(id, kind, timescale, samples, offsets, durationMs, entry, extra) {
  const durs = samples.map((s) => Math.max(1, Math.round(s.dur * timescale)));
  const mediaDur = durs.reduce((a, b) => a + b, 0);
  const tkhd = new Bytes().u32(0).u32(0).u32(id).u32(0).u32(durationMs).zeros(8).u16(0).u16(0).u16(kind === 'soun' ? 0x0100 : 0).u16(0);
  for (const m of MATRIX) tkhd.u32(m);
  tkhd.u32(kind === 'vide' ? extra.width << 16 : 0).u32(kind === 'vide' ? extra.height << 16 : 0);
  const mdhd = new Bytes().u32(0).u32(0).u32(timescale).u32(mediaDur).u16(0x55c4).u16(0);
  const hdlr = new Bytes().u32(0).str(kind).zeros(12).str(kind === 'vide' ? 'VideoHandler' : 'SoundHandler').u8(0);
  const head = kind === 'vide' ? fbox('vmhd', 0, 1, new Bytes().zeros(8)) : fbox('smhd', 0, 0, new Bytes().zeros(4));
  const dinf = box('dinf', fbox('dref', 0, 0, new Bytes().u32(1), fbox('url ', 0, 1)));
  const stsz = new Bytes().u32(0).u32(samples.length);
  for (const s of samples) stsz.u32(s.data.length);
  const stco = new Bytes().u32(offsets.length);
  for (const o of offsets) stco.u32(o);
  const tables = [
    fbox('stsd', 0, 0, new Bytes().u32(1), entry),
    stts(durs),
    fbox('stsc', 0, 0, new Bytes().u32(1).u32(1).u32(1).u32(1)),
    fbox('stsz', 0, 0, stsz),
    fbox('stco', 0, 0, stco),
  ];
  if (kind === 'vide') {
    const keys = [];
    samples.forEach((s, i) => s.key && keys.push(i + 1));
    const stss = new Bytes().u32(keys.length);
    for (const k of keys) stss.u32(k);
    tables.splice(2, 0, fbox('stss', 0, 0, stss));
  }
  return box('trak', fbox('tkhd', 0, 3, tkhd), box('mdia', fbox('mdhd', 0, 0, mdhd), fbox('hdlr', 0, 0, hdlr), box('minf', head, dinf, box('stbl', ...tables))));
}

/**
 * @param {{video: {width: number, height: number, avcC: Uint8Array, packets: Packet[]},
 *          audio: {sampleRate: number, channels: number, asc: Uint8Array, bitrate: number, packets: Packet[]}}} o
 * @returns {Uint8Array}
 */
export function muxMp4(o) {
  const V = o.video, A = o.audio;
  const durationMs = Math.round(Math.max(
    V.packets.reduce((a, p) => Math.max(a, p.time + p.dur), 0),
    A.packets.reduce((a, p) => Math.max(a, p.time + p.dur), 0)) * 1000);
  // Interleave by time: one sample per chunk, in the order they are needed
  const order = [...V.packets.map((p) => ({ t: p.time, v: true, p })), ...A.packets.map((p) => ({ t: p.time, v: false, p }))].sort((a, b) => a.t - b.t || (a.v ? -1 : 1));

  const avc1 = new Bytes().zeros(6).u16(1).zeros(16).u16(V.width).u16(V.height).u32(0x00480000).u32(0x00480000).u32(0).u16(1).zeros(32).u16(0x18).u16(0xffff);
  const vEntry = box('avc1', avc1, box('avcC', V.avcC), box('pasp', new Bytes().u32(1).u32(1)));
  const esBody = concat([
    new Bytes().u16(1).u8(0).bytes,
    descriptor(4, concat([new Bytes().u8(0x40).u8(0x15).u24(0).u32(A.bitrate).u32(A.bitrate).bytes, descriptor(5, A.asc)])),
    descriptor(6, Uint8Array.from([2])),
  ]);
  const mp4a = new Bytes().zeros(6).u16(1).zeros(8).u16(A.channels).u16(16).u16(0).u16(0).u32(A.sampleRate * 65536);
  const aEntry = box('mp4a', mp4a, fbox('esds', 0, 0, descriptor(3, esBody)));

  const build = (base) => {
    const vOff = [], aOff = [];
    let pos = base;
    for (const x of order) {
      (x.v ? vOff : aOff).push(pos);
      pos += x.p.data.length;
    }
    const mvhd = new Bytes().u32(0).u32(0).u32(1000).u32(durationMs).u32(0x00010000).u16(0x0100).zeros(10);
    for (const m of MATRIX) mvhd.u32(m);
    mvhd.zeros(24).u32(3);
    return box('moov', fbox('mvhd', 0, 0, mvhd),
      track(1, 'vide', 90000, V.packets, vOff, durationMs, vEntry, V),
      track(2, 'soun', A.sampleRate, A.packets, aOff, durationMs, aEntry, A));
  };
  const ftyp = box('ftyp', new Bytes().str('isom').u32(512).str('isom').str('iso2').str('avc1').str('mp41'));
  const mdatSize = order.reduce((a, x) => a + x.p.data.length, 0) + 8;
  // the index's size does not depend on the offsets (fixed width), so build it once to measure, then for real
  const moovSize = build(0).length;
  const moov = build(ftyp.length + moovSize + 8);
  const mdatHead = new Bytes().u32(mdatSize).str('mdat').bytes;
  return concat([ftyp, moov, mdatHead, ...order.map((x) => x.p.data)]);
}

/** AudioSpecificConfig for AAC-LC (used if the encoder did not give one). */
export function aacConfig(sampleRate, channels) {
  const rates = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const fi = rates.indexOf(sampleRate);
  return Uint8Array.from([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (channels << 3)]);
}

// ---------------------------------------------------------------- WebM (Matroska)

/** Element size as an EBML variable-length integer. */
function vsize(n) {
  for (let len = 1; len <= 8; len++) {
    if (n < 2 ** (7 * len) - 1) {
      const out = new Uint8Array(len);
      let v = n;
      for (let i = len - 1; i >= 0; i--) {
        out[i] = v % 256;
        v = Math.floor(v / 256);
      }
      out[0] |= 1 << (8 - len);
      return out;
    }
  }
  throw new Error('too big');
}
function idBytes(id) {
  const b = [];
  for (let v = id; v > 0; v = Math.floor(v / 256)) b.unshift(v % 256);
  return Uint8Array.from(b);
}
function el(id, ...content) {
  const body = concat(content.map((c) => (c instanceof Uint8Array ? c : typeof c === 'string' ? new TextEncoder().encode(c) : c.bytes)));
  return concat([idBytes(id), vsize(body.length), body]);
}
function uint(id, v) {
  const b = [];
  for (let x = v; x > 0; x = Math.floor(x / 256)) b.unshift(x % 256);
  if (!b.length) b.push(0);
  return el(id, Uint8Array.from(b));
}
function float(id, v) {
  const d = new DataView(new ArrayBuffer(8));
  d.setFloat64(0, v);
  return el(id, new Uint8Array(d.buffer));
}

/** OpusHead (the Opus codec's setup in WebM), used if the encoder did not give one. */
export function opusHead(channels, preSkip, sampleRate) {
  const d = new DataView(new ArrayBuffer(19));
  'OpusHead'.split('').forEach((c, i) => d.setUint8(i, c.charCodeAt(0)));
  d.setUint8(8, 1);
  d.setUint8(9, channels);
  d.setUint16(10, preSkip, true);
  d.setUint32(12, sampleRate, true);
  d.setInt16(16, 0, true);
  d.setUint8(18, 0);
  return new Uint8Array(d.buffer);
}

/**
 * @param {{video: {width: number, height: number, packets: Packet[]},
 *          audio: {sampleRate: number, channels: number, opusHead: Uint8Array, preSkip: number, packets: Packet[]}}} o
 * @returns {Uint8Array}
 */
export function muxWebm(o) {
  const V = o.video, A = o.audio;
  const duration = Math.max(
    V.packets.reduce((a, p) => Math.max(a, p.time + p.dur), 0),
    A.packets.reduce((a, p) => Math.max(a, p.time + p.dur), 0));
  const header = el(0x1a45dfa3, uint(0x4286, 1), uint(0x42f7, 1), uint(0x42f2, 4), uint(0x42f3, 8), el(0x4282, 'webm'), uint(0x4287, 4), uint(0x4285, 2));
  const info = el(0x1549a966, uint(0x2ad7b1, 1000000), el(0x4d80, 'help-desk-survivors trailer'), el(0x5741, 'help-desk-survivors trailer'), float(0x4489, duration * 1000));
  const tracks = el(0x1654ae6b,
    el(0xae, uint(0xd7, 1), uint(0x73c5, 1), uint(0x83, 1), el(0x86, 'V_VP9'), el(0xe0, uint(0xb0, V.width), uint(0xba, V.height))),
    el(0xae, uint(0xd7, 2), uint(0x73c5, 2), uint(0x83, 2), el(0x86, 'A_OPUS'), el(0x63a2, A.opusHead),
      uint(0x56aa, Math.round((A.preSkip / A.sampleRate) * 1e9)), uint(0x56bb, 80000000),
      el(0xe1, float(0xb5, A.sampleRate), uint(0x9f, A.channels))));
  // Clusters: a new one at every video keyframe; blocks in time order
  const all = [...V.packets.map((p) => ({ p, track: 1 })), ...A.packets.map((p) => ({ p, track: 2 }))].sort((a, b) => a.p.time - b.p.time || a.track - b.track);
  const clusters = [];
  let cur = null;
  for (const x of all) {
    const ms = Math.round(x.p.time * 1000);
    if (!cur || (x.track === 1 && x.p.key) || ms - cur.time > 30000) {
      if (cur) clusters.push(cur);
      cur = { time: ms, blocks: [] };
    }
    const rel = ms - cur.time;
    const head = new Uint8Array([0x80 | x.track, (rel >> 8) & 255, rel & 255, x.track === 2 || x.p.key ? 0x80 : 0]);
    cur.blocks.push(el(0xa3, head, x.p.data));
  }
  if (cur) clusters.push(cur);
  const body = concat([info, tracks, ...clusters.map((c) => el(0x1f43b675, uint(0xe7, c.time), ...c.blocks))]);
  return concat([header, idBytes(0x18538067), vsize(body.length), body]);
}
