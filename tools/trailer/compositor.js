// @ts-check
// The intro video's compositor (Endringsprompt 11). Runs in a browser tab opened by make-trailer.js. For every video
// frame the recorder sends a screenshot of the game in film mode; this page puts the script's texts, transitions,
// shakes and overlays on top, and encodes it with WebCodecs (H.264 for the MP4, VP9 for the WebM). At the end it makes
// the sound (the original chiptune track + the game's own sound effects at the moments they played), encodes it
// (AAC and Opus), writes the two files, the subtitles and the thumbnail, and sends them to the recorder.
// No flashing: every effect is a movement, a pixelation or a pop, never a bright flash.
import { VIDEO, timeline } from './manus.js';
import { renderMusic } from './music.js';
import { muxMp4, muxWebm, aacConfig, opusHead } from './mux.js';
import { BitmapFont, textWidth, HEIGHT as FH } from '../../js/pixelfont.js';
import { SOUNDS, synthesize } from '../../js/sound.js';

const W = VIDEO.width, H = VIDEO.height, FPS = VIDEO.fps;
const TL = timeline();
const font = new BitmapFont();

/** Colours from the game's palette. */
const C = {
  ink: '#1d1626', box: 'rgba(16, 20, 30, 0.86)', white: '#ffffff', gold: '#ffd23f', teal: '#2fe0c8',
  orange: '#ff9f43', key: '#c8d6e5', keyDark: '#5a6b80', keyOn: '#ffd23f',
};
/** Vertical position of each text position (centre, fraction of the height). */
const POS = { above: 0.075, top: 0.2, center: 0.5, lower: 0.64, bottom: 0.8 };

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('out'));
canvas.width = W;
canvas.height = H;
const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
ctx.imageSmoothingEnabled = false;
const small = document.createElement('canvas');
const sctx = /** @type {CanvasRenderingContext2D} */ (small.getContext('2d'));
const status = /** @type {HTMLElement} */ (document.getElementById('status'));

// ---------------------------------------------------------------- encoders

/** @type {{data: Uint8Array, time: number, dur: number, key: boolean}[]} */
const h264 = [], vp9 = [];
let avcC = /** @type {Uint8Array | null} */ (null);
const copy = (chunk) => {
  const b = new Uint8Array(chunk.byteLength);
  chunk.copyTo(b);
  return b;
};
const encH264 = new VideoEncoder({
  output: (chunk, meta) => {
    if (meta?.decoderConfig?.description && !avcC) avcC = new Uint8Array(/** @type {ArrayBuffer} */ (meta.decoderConfig.description));
    h264.push({ data: copy(chunk), time: chunk.timestamp / 1e6, dur: (chunk.duration ?? 1e6 / FPS) / 1e6, key: chunk.type === 'key' });
  },
  error: (e) => fail('H.264: ' + e.message),
});
encH264.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: VIDEO.videoBitrate, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' });
const encVp9 = new VideoEncoder({
  output: (chunk) => vp9.push({ data: copy(chunk), time: chunk.timestamp / 1e6, dur: (chunk.duration ?? 1e6 / FPS) / 1e6, key: chunk.type === 'key' }),
  error: (e) => fail('VP9: ' + e.message),
});
encVp9.configure({ codec: 'vp09.00.40.08', width: W, height: H, bitrate: VIDEO.videoBitrate, framerate: FPS, latencyMode: 'quality' });

let failed = '';
function fail(msg) {
  failed = msg;
  status.textContent = 'FEIL: ' + msg;
}

// ---------------------------------------------------------------- frames

/** The game's sounds that played, with their time in the video. @type {{t: number, name: string}[]} */
const cues = [];
for (const s of TL.shots) for (const x of s.sfx || []) cues.push({ t: s.start + x.at, name: x.name });
/** The raw frame used under the thumbnail. @type {ImageBitmap | null} */
let thumbFrame = null;
const thumbIndex = Math.round(VIDEO.thumbnailAt * FPS);

const shotAt = (t) => TL.shots.find((s) => t >= s.start - 1e-6 && t < s.end - 1e-6) ?? TL.shots[TL.shots.length - 1];

/**
 * One video frame. info: what film.frame() returned (sounds, the steered direction, where the minimap is), and
 * black = this shot has no game footage.
 * @param {number} f frame number
 * @param {{sounds?: string[], dir?: [number, number], minimap?: any, black?: boolean}} info
 */
async function addFrame(f, info) {
  if (failed) throw new Error(failed);
  const t = f / FPS;
  /** @type {ImageBitmap | null} */
  let img = null;
  if (!info.black) {
    const r = await fetch('/frame?f=' + f, { cache: 'no-store' });
    img = await createImageBitmap(await r.blob());
  }
  for (const name of info.sounds || []) cues.push({ t, name });
  if (f === thumbIndex && img) thumbFrame = await createImageBitmap(img);
  compose(t, img, info);
  img?.close();
  // --stills: one finished picture from the middle of every shot, for checking the video without playing it
  if (/** @type {any} */ (info).still) {
    const png = await new Promise((r) => canvas.toBlob((b) => r(b), 'image/png'));
    await upload(`still_${String(f).padStart(4, '0')}.png`, png, 'image/png');
  }
  const vf = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
  const key = f % (FPS * VIDEO.keyframeEvery) === 0;
  encH264.encode(vf, { keyFrame: key });
  encVp9.encode(vf, { keyFrame: key });
  vf.close();
  while (encH264.encodeQueueSize > 6 || encVp9.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 2));
  if (f % 15 === 0) status.textContent = `bilde ${f} av ${TL.frames} (${t.toFixed(1)} s)`;
}

/** How much the picture shakes at time t (pixels), from the shots' «shake» marks and the slam/title texts. */
function shakeAt(t) {
  let a = 0;
  const marks = [];
  for (const s of TL.shots) for (const m of s.shake || []) marks.push(s.start + m);
  for (const x of TL.texts) if (x.style === 'slam' || x.style === 'title') marks.push(x.start);
  marks.push(TL.texts[TL.texts.length - 1].end);
  for (const m of marks) if (t >= m && t < m + 0.35) a = Math.max(a, 22 * Math.exp(-(t - m) * 9));
  return a < 1 ? [0, 0] : [Math.round(Math.sin(t * 97) * a / 3) * 3, Math.round(Math.cos(t * 71) * a / 3) * 3];
}

/** Pixelates the whole picture with blocks of b pixels (b ≤ 1: nothing). */
function pixelate(b) {
  if (b <= 1.5) return;
  const w = Math.max(1, Math.round(W / b)), h = Math.max(1, Math.round(H / b));
  small.width = w;
  small.height = h;
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(canvas, 0, 0, w, h);
  ctx.drawImage(small, 0, 0, W, H);
}

function compose(t, img, info) {
  const shot = shotAt(t);
  const local = t - shot.start;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const [dx, dy] = shakeAt(t);
  if (img) ctx.drawImage(img, dx, dy);

  // Overlays that belong to the picture (pixelate with it)
  if (shot.overlay === 'clock') drawClock(local);

  // Pixel transitions: into a shot marked 'pixel', and out of the shot before it
  const next = TL.shots[shot.index + 1];
  if (shot.trans === 'pixel' && local < 0.22) pixelate(36 * Math.pow(1 - local / 0.22, 2));
  else if (next && next.trans === 'pixel' && shot.end - t < 0.14) pixelate(28 * Math.pow(1 - (shot.end - t) / 0.14, 2));

  // Overlays on top (crisp)
  if (shot.overlay === 'keys') drawKeys(local, info.dir || [0, 0]);
  if (shot.overlay === 'minimap' && info.minimap && local > 0.3) drawMinimapMark(info.minimap, local);
  for (const x of TL.texts) if (t >= x.start - 1e-6 && t < x.end - 1e-6) drawText(x, t - x.start);
}

// ---------------------------------------------------------------- texts

/** Splits a text into lines that fit maxW at the given scale. */
function wrap(text, scale, maxW) {
  const words = text.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    const tryLine = line ? line + ' ' + w : w;
    if (textWidth(tryLine) * scale > maxW && line) {
      lines.push(line);
      line = w;
    } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

/** A dark box with a pixel border, behind a text. */
function box(x, y, w, h, s, accent = C.teal) {
  ctx.fillStyle = C.ink;
  ctx.fillRect(x - s * 2, y - s * 2, w + s * 4, h + s * 4);
  ctx.fillStyle = accent;
  ctx.fillRect(x - s, y - s, w + s * 2, h + s * 2);
  ctx.fillStyle = 'rgb(16, 20, 30)';
  ctx.fillRect(x, y, w, h);
}

/** Pop-in: a little bigger for the first frames, then the normal size (whole pixel scales, so it stays crisp). */
const pop = (local, base) => (local < 0.07 ? base + 2 : local < 0.14 ? base + 1 : base);

function drawText(x, local) {
  const style = x.style || 'line';
  const cy = H * (POS[x.pos] ?? POS.bottom);
  if (style === 'title') return drawTitle(x.text, x.sub, local, cy);
  if (style === 'versus') return drawVersus(x.text, local);
  if (style === 'slam') {
    const s = local < 0.05 ? 20 : local < 0.1 ? 17 : 14;
    const w = textWidth(x.text) * s;
    ctx.fillStyle = 'rgba(16, 20, 30, 0.7)';
    ctx.fillRect(0, cy - FH * s * 0.75, W, FH * s * 1.5);
    font.draw(ctx, x.text, W / 2, cy - (FH * s) / 2, C.gold, s, C.ink, 'center');
    void w;
    return;
  }
  // 'head' (short, big, pops in) and 'line' (explanations, typed out)
  const head = style === 'head';
  const base = head ? (x.pos === 'above' ? 7 : 10) : 6;
  const scale = head ? pop(local, base) : base;
  const lines = wrap(x.text, base, W * 0.82);
  const lw = Math.max(...lines.map((l) => textWidth(l))) * scale;
  const lh = FH * scale + scale * 3;
  const pad = scale * 4;
  const bw = lw + pad * 2, bh = lines.length * lh - scale * 3 + pad * 2;
  const bx = Math.round(W / 2 - bw / 2), by = Math.round(cy - bh / 2);
  box(bx, by, bw, bh, Math.max(3, Math.round(scale / 2)), head ? C.gold : C.teal);
  // the explanations are typed out quickly (about 70 characters a second); the box is the final size at once
  let left = head ? Infinity : Math.floor(local * 70) + 1;
  lines.forEach((l, i) => {
    const part = l.slice(0, Math.max(0, left));
    left -= l.length + 1;
    font.draw(ctx, part, bx + pad, by + pad + i * lh, C.white, scale, C.ink);
  });
}

function drawTitle(text, sub, local, cy) {
  const s = local < 0.06 ? 15 : local < 0.12 ? 13 : 12;
  // two lines of about the same width (the most balanced place to break)
  const words = text.split(' ');
  let lines = [text], best = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const w = Math.max(textWidth(a), textWidth(b));
    if (w < best) { best = w; lines = [a, b]; }
  }
  const lh = FH * s + s * 2;
  const total = lines.length * lh + (sub ? FH * 7 + 40 : 0);
  let y = cy - total / 2;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.62)';
  ctx.fillRect(0, y - 50, W, total + 100);
  for (const l of lines) {
    font.draw(ctx, l, W / 2, y, C.gold, s, C.ink, 'center');
    y += lh;
  }
  if (sub && local > 0.45) {
    const n = Math.floor((local - 0.45) * 40) + 1;
    font.draw(ctx, sub.slice(0, n), W / 2 - (textWidth(sub) * 7) / 2, y + 30, C.teal, 7, C.ink);
  }
}

/** The bosses' «versus» band: slides in from the left, the name in big orange letters. */
function drawVersus(name, local) {
  const slide = local < 0.16 ? Math.round((1 - local / 0.16) * -W * 0.6) : 0;
  const s = 9;
  const w = textWidth(name) * s;
  const y = H * 0.74, h = FH * s + 60;
  ctx.save();
  ctx.translate(slide, 0);
  // a slanted band
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(0, y - 8);
  ctx.lineTo(w + 260, y - 8);
  ctx.lineTo(w + 200, y + h + 8);
  ctx.lineTo(0, y + h + 8);
  ctx.fill();
  ctx.fillStyle = C.orange;
  ctx.fillRect(0, y - 8, w + 256, 8);
  ctx.fillRect(0, y + h, w + 196, 8);
  font.draw(ctx, name, 110, y + 30, C.white, s, null);
  ctx.restore();
}

// ---------------------------------------------------------------- overlays

/** The cold open: a pixel clock that ticks to 08:00. */
function drawClock(local) {
  const steps = ['07:59:58', '07:59:59', '08:00:00'];
  const i = Math.min(2, Math.floor(local / 0.45));
  const s = i === 2 ? pop(local - 0.9, 20) : 20;
  const text = steps[i];
  const y = H * 0.36 - (FH * s) / 2;
  font.draw(ctx, text, W / 2, y, i === 2 ? C.gold : C.white, s, null, 'center');
}

/** Keyboard keys (WASD and the arrows) in the corner; the keys for the direction the player walks light up. */
function drawKeys(local, dir) {
  const k = 64, g = 10;
  const on = { up: dir[1] < -0.35, down: dir[1] > 0.35, left: dir[0] < -0.35, right: dir[0] > 0.35 };
  const key = (x, y, label, lit) => {
    ctx.fillStyle = C.ink;
    ctx.fillRect(x - 4, y - 4, k + 8, k + 8);
    ctx.fillStyle = lit ? C.keyOn : C.key;
    ctx.fillRect(x, y, k, k);
    ctx.fillStyle = lit ? '#c99a10' : C.keyDark;
    ctx.fillRect(x, y + k - 10, k, 10);
    if (label.length === 1 && /[A-Z]/.test(label)) font.draw(ctx, label, x + k / 2, y + 12, C.ink, 4, null, 'center');
    else arrow(x + k / 2, y + k / 2 - 4, label);
  };
  const arrow = (cx, cy, d) => {
    ctx.fillStyle = C.ink;
    const p = 6;
    for (let i = 0; i < 4; i++) {
      const w = (i * 2 + 1) * p;
      if (d === 'up') ctx.fillRect(cx - w / 2, cy - 12 + i * p, w, p);
      if (d === 'down') ctx.fillRect(cx - w / 2, cy + 12 - i * p, w, p);
      if (d === 'left') ctx.fillRect(cx - 12 + i * p, cy - w / 2, p, w);
      if (d === 'right') ctx.fillRect(cx + 12 - i * p, cy - w / 2, p, w);
    }
  };
  const slide = local < 0.2 ? Math.round((1 - local / 0.2) * 400) : 0;
  const x0 = W - 3 * (k + g) - 70 + slide, y0 = H - 2 * (k + g) - 190;
  key(x0 + k + g, y0, 'W', on.up);
  key(x0, y0 + k + g, 'A', on.left);
  key(x0 + k + g, y0 + k + g, 'S', on.down);
  key(x0 + 2 * (k + g), y0 + k + g, 'D', on.right);
  const y1 = y0 + 2 * (k + g) + 24;
  key(x0 + k + g, y1, 'up', on.up);
  key(x0, y1 + k + g, 'left', on.left);
  key(x0 + k + g, y1 + k + g, 'down', on.down);
  key(x0 + 2 * (k + g), y1 + k + g, 'right', on.right);
}

/** Marks the minimap: gold corners around it and an arrow pointing at it (still, no blinking). */
function drawMinimapMark(r, local) {
  const pad = 16, t = 6, L = 34;
  const x = r.x - pad, y = r.y - pad, w = r.w + pad * 2, h = r.h + pad * 2;
  const grow = local < 0.5 ? Math.round((1 - (local - 0.3) / 0.2) * 30) : 0;
  ctx.fillStyle = C.gold;
  const c = (cx, cy, sx, sy) => {
    ctx.fillRect(cx, cy, sx * L, sy * t);
    ctx.fillRect(cx, cy, sx * t, sy * L);
  };
  c(x - grow, y - grow, 1, 1);
  c(x + w + grow, y - grow, -1, 1);
  c(x - grow, y + h + grow, 1, -1);
  c(x + w + grow, y + h + grow, -1, -1);
  // arrow from the left, bobbing gently
  const ax = x - 40 - Math.round(Math.sin(local * 6) * 8), ay = y + h / 2;
  ctx.fillStyle = C.ink;
  ctx.fillRect(ax - 70, ay - 10, 60, 20);
  ctx.fillStyle = C.gold;
  ctx.fillRect(ax - 66, ay - 6, 56, 12);
  for (let i = 0; i < 5; i++) ctx.fillRect(ax - 10 + i * 6, ay - 24 + i * 6, 6, 48 - i * 12);
}

// ---------------------------------------------------------------- sound

/** The game's sound effects as sample arrays (the same synthesis as the game, at the video's sample rate). */
function sfxBuffers(sr) {
  const fake = { sampleRate: sr, createBuffer: (_c, len) => { const d = new Float32Array(len); return { getChannelData: () => d, d }; } };
  /** @type {Record<string, Float32Array>} */
  const out = {};
  for (const [name, def] of Object.entries(SOUNDS)) out[name] = /** @type {any} */ (synthesize(fake, def)).d;
  return out;
}

function makeAudio() {
  const sr = VIDEO.sampleRate;
  const duration = TL.duration;
  const lastText = TL.texts[TL.texts.length - 1];
  const [L, R] = renderMusic({ duration, bpm: VIDEO.bpm, sampleRate: sr, sections: TL.sections, hitAt: lastText.end });
  for (let i = 0; i < L.length; i++) {
    L[i] *= VIDEO.musicLevel;
    R[i] *= VIDEO.musicLevel;
  }
  // The game's sounds, at the moment they played in the footage. Like the game, the same sound only plays a few
  // times at once (its «max»), and never more often than every 60 ms, so a big flock does not turn into noise.
  const buf = sfxBuffers(sr);
  const playing = /** @type {Record<string, number[]>} */ ({});
  cues.sort((a, b) => a.t - b.t);
  for (const c of cues) {
    const b = buf[c.name];
    const def = /** @type {any} */ (SOUNDS)[c.name];
    if (!b || !def) continue;
    const list = (playing[c.name] = (playing[c.name] || []).filter((end) => end > c.t));
    if (list.length >= def.max || (list.length && c.t - (list[list.length - 1] - b.length / sr) < 0.06)) continue;
    list.push(c.t + b.length / sr);
    const i0 = Math.floor(c.t * sr);
    for (let i = 0; i < b.length && i0 + i < L.length; i++) {
      L[i0 + i] += b[i] * VIDEO.sfxLevel;
      R[i0 + i] += b[i] * VIDEO.sfxLevel;
    }
  }
  // Even level, no sudden peaks: a soft limiter, then normalised to about −2 dBFS (room for the codecs' overshoot)
  let peak = 0;
  for (let i = 0; i < L.length; i++) {
    L[i] = Math.tanh(L[i]);
    R[i] = Math.tanh(R[i]);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const g = peak > 0 ? 0.8 / peak : 1;
  for (let i = 0; i < L.length; i++) {
    L[i] *= g;
    R[i] *= g;
  }
  return { L, R, sr };
}

async function encodeAudio(codec, bitrate, L, R, sr) {
  /** @type {{data: Uint8Array, time: number, dur: number, key: boolean}[]} */
  const out = [];
  let description = /** @type {Uint8Array | null} */ (null);
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description && !description) description = new Uint8Array(/** @type {ArrayBuffer} */ (meta.decoderConfig.description));
      out.push({ data: copy(chunk), time: chunk.timestamp / 1e6, dur: (chunk.duration ?? 0) / 1e6, key: true });
    },
    error: (e) => fail(codec + ': ' + e.message),
  });
  enc.configure({ codec, sampleRate: sr, numberOfChannels: 2, bitrate });
  const n = 4800;
  for (let i = 0; i < L.length; i += n) {
    const len = Math.min(n, L.length - i);
    const data = new Float32Array(len * 2);
    data.set(L.subarray(i, i + len), 0);
    data.set(R.subarray(i, i + len), len);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round((i / sr) * 1e6), data });
    enc.encode(ad);
    ad.close();
  }
  await enc.flush();
  enc.close();
  return { packets: out, description };
}

// ---------------------------------------------------------------- finish

function srt() {
  const ts = (t) => {
    const ms = Math.round(t * 1000);
    const p = (v, n = 2) => String(v).padStart(n, '0');
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  return TL.texts.map((x, i) => `${i + 1}\n${ts(x.start)} --> ${ts(x.end)}\n${x.text}${x.sub ? '\n' + x.sub : ''}\n`).join('\n');
}

async function thumbnail() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  if (thumbFrame) ctx.drawImage(thumbFrame, 0, 0);
  const title = TL.texts.find((x) => x.style === 'title');
  drawTitle(title?.text ?? '', title?.sub ?? '', 9, H * 0.5);
  return await new Promise((r) => canvas.toBlob((b) => r(b), 'image/png'));
}

async function upload(name, data, type) {
  const r = await fetch('/out/' + name, { method: 'POST', body: data instanceof Blob ? data : new Blob([data], { type }) });
  if (!r.ok) throw new Error('kunne ikke lagre ' + name);
}

async function finish() {
  status.textContent = 'avslutter videoen …';
  await encH264.flush();
  await encVp9.flush();
  if (failed) throw new Error(failed);
  status.textContent = 'lager lyden …';
  const { L, R, sr } = makeAudio();
  const aac = await encodeAudio('mp4a.40.2', VIDEO.aacBitrate, L, R, sr);
  const opus = await encodeAudio('opus', VIDEO.opusBitrate, L, R, sr);
  if (!avcC) throw new Error('mangler avcC fra H.264-koderen');
  status.textContent = 'skriver filene …';
  const mp4 = muxMp4({
    video: { width: W, height: H, avcC, packets: h264 },
    audio: { sampleRate: sr, channels: 2, asc: aac.description ?? aacConfig(sr, 2), bitrate: VIDEO.aacBitrate, packets: aac.packets },
  });
  const preSkip = 312;
  const webm = muxWebm({
    video: { width: W, height: H, packets: vp9 },
    audio: { sampleRate: sr, channels: 2, opusHead: opus.description && opus.description.length >= 19 ? opus.description : opusHead(2, preSkip, sr), preSkip, packets: opus.packets },
  });
  await upload('intro.mp4', mp4, 'video/mp4');
  await upload('intro.webm', webm, 'video/webm');
  await upload('intro_tekst.srt', new TextEncoder().encode(srt()), 'text/plain');
  const png = await thumbnail();
  await upload('intro_miniatyr.png', png, 'image/png');
  // a short preview of the audio levels for the log
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]));
  status.textContent = 'ferdig';
  return { mp4: mp4.length, webm: webm.length, frames: h264.length, vp9Frames: vp9.length, aacPackets: aac.packets.length, opusPackets: opus.packets.length, peak, duration: TL.duration };
}

/** @type {any} */ (window).comp = { ready: true, addFrame, finish, timeline: TL };
