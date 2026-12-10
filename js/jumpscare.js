// @ts-check
// The game-over jumpscare (Endringsprompt 9; the jump itself is new in Endringsprompt 10). When a shift is lost the
// screen cuts straight to black, and the boss Thomas throws himself at the player in 13 quick frames of 60 ms (a
// slightly choppy tempo on purpose), tilted at first, and starting to shout halfway – then «DU HAR FÅTT SPARKEN» on
// black before the end screen. Only the idea and the tempo of a classic jumpscare; funny, not scary, and no flashing.
// It runs on its own canvas over the whole window after the round is over, and never touches the game state.
// All times, sizes and the frame table are in CONFIG.jumpscare.
import { CONFIG } from './config.js';
import { textWidth, HEIGHT as FONT_H } from './pixelfont.js';

const J = CONFIG.jumpscare;

/** Loads one of the client's images (used exactly as it is). */
function load(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Fant ikke ' + src));
    im.src = src + '?v=' + CONFIG.characterArtVersion;
  });
}

/** Plain randomness for the wait and the shake (never the seeded streams of «Dagens vakt»; looks only). */
function random() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 0x100000000;
}

/**
 * The reason shown under «DU HAR FÅTT SPARKEN»: the boss whose countdown ran out, or the energy that did.
 * @param {string} firedBy the boss type (a key of CONFIG.bosses), or '' when the energy ran out
 */
function reasonText(firedBy) {
  const boss = firedBy ? CONFIG.bosses[firedBy] : null;
  return boss?.firedReason ?? J.reasonEnergy;
}

/**
 * Splits a text into lines no wider than maxWidth (unscaled font pixels), breaking between words. A single word
 * wider than that gets a line of its own.
 * @param {string} text
 * @param {number} maxWidth
 * @returns {string[]}
 */
function wrapText(text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && textWidth(longer) > maxWidth) {
      lines.push(line);
      line = word;
      continue;
    }
    line = longer;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Like wrapText, but the lines come out about equally long: it uses the narrowest width that still gives the same
 * number of lines, so a text never ends with one or two words alone on the last line.
 * @param {string} text
 * @param {number} maxWidth
 * @returns {string[]}
 */
function wrapBalanced(text, maxWidth) {
  const count = wrapText(text, maxWidth).length;
  let narrow = Math.ceil(textWidth(text) / count), wide = maxWidth;
  while (narrow < wide) {
    const middle = Math.floor((narrow + wide) / 2);
    if (wrapText(text, middle).length <= count) wide = middle;
    else narrow = middle + 1;
  }
  return wrapText(text, wide);
}

export class Jumpscare {
  /**
   * @param {HTMLCanvasElement} canvas the overlay (fixed, over the whole window)
   * @param {import('./pixelfont.js').BitmapFont} font
   * @param {{play: (name: any) => void}} sound
   */
  constructor(canvas, font, sound) {
    this.canvas = canvas;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    this.font = font;
    this.sound = sound;
    /** @type {{cross: HTMLImageElement, shout: HTMLImageElement, portrait: HTMLImageElement, figure: HTMLImageElement} | null} */
    this.images = null;
    this.active = false;
    this.t = 0;
    /** Seconds of black before frame 1 (drawn per start). */
    this.wait = 0.2;
    /** When the black screen after the jump starts (the text comes blackGap later). */
    this.blackAt = 0;
    /** The frame drawn last (-1 = none yet), so a frame is only drawn (and its shake drawn) once. */
    this.drawn = -2;
    this.thudded = false;
    this.opt = { jump: true, reduced: false, shake: true, firedBy: '' };
    /** The line under the headline (set per start). */
    this.reason = '';
    /** @type {() => void} */
    this.onDone = () => {};
  }

  /** Loads the images of Thomas before anything is shown, so the jump never stutters when it starts. */
  async load() {
    const I = J.images;
    const [cross, shout, portrait, figure] = await Promise.all([load(I.cross), load(I.shout), load(I.portrait), load(I.figure)]);
    // decode now, not on the first draw
    await Promise.all([cross, shout, portrait, figure].map((im) => (typeof im.decode === 'function' ? im.decode().catch(() => {}) : null)));
    this.images = { cross, shout, portrait, figure };
    // the red letters are made now too (one small glyph sheet), not on the first frame of the text
    this.font.getSheet(J.textColor);
    this.font.getSheet(J.reasonColor);
  }

  /** Seconds the jump takes (13 × 60 ms). */
  get jumpTime() {
    return J.frames.length * J.frameTime;
  }

  /**
   * Starts it. jump = false (the «Jumpscare» setting is off): straight to the black screen with the text.
   * firedBy = the boss type whose countdown ran out, or '' when the energy ran out (decides the reason under the text).
   * @param {{jump: boolean, reduced: boolean, shake: boolean, firedBy: string}} opt
   * @param {() => void} onDone called when the player may (or does) go on to the end screen
   */
  start(opt, onDone) {
    this.opt = opt;
    this.reason = reasonText(opt.firedBy);
    this.onDone = onDone;
    this.t = 0;
    this.wait = J.waitMin + (J.waitMax - J.waitMin) * random();
    this.blackAt = opt.jump && this.images ? this.wait + this.jumpTime : 0;
    this.drawn = -2;
    this.thudded = false;
    this.active = true;
    this.resize();
    this.canvas.hidden = false;
    this.draw();
  }

  /** The canvas is the window in real device pixels. */
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(window.innerWidth * dpr)), h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.drawn = -2;
    }
  }

  /** A key, click or tap: skips the jump after «skipAfter» (to the text), or leaves the text after «textMin». */
  input() {
    if (!this.active) return;
    if (this.t < this.blackAt) {
      if (this.t >= J.skipAfter) this.t = this.blackAt;
      return;
    }
    if (this.t >= this.blackAt + J.blackGap + J.textMin) this.finish();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.canvas.hidden = true;
    this.onDone();
  }

  /** The jump frame (0–12) at time t, -1 before the first one, or 13 after the last. */
  frameAt(t) {
    if (t < this.wait) return -1;
    return Math.min(J.frames.length, Math.floor((t - this.wait) / J.frameTime));
  }

  /** One frame of the screen (real time, not game time). */
  update(dt) {
    if (!this.active) return;
    const before = this.t;
    this.t += dt;
    if (this.opt.jump && this.images && before < this.blackAt) {
      // «svisj» from frame 1 through the jump, «dunk» on frame 13 (the face hits the screen)
      if (before < this.wait && this.t >= this.wait) this.sound.play('whoosh');
      if (!this.thudded && this.frameAt(this.t) >= J.frames.length - 1) {
        this.thudded = true;
        this.sound.play('thud');
      }
    }
    if (this.t >= this.blackAt + J.blackGap + J.textTime) {
      this.finish();
      return;
    }
    this.draw();
  }

  draw() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    const t = this.t;
    // During the jump: only redraw when the frame changes (each frame is held 60 ms, the shake is per frame)
    const f = t < this.blackAt ? this.frameAt(t) : 100 + (t < this.blackAt + J.blackGap ? 0 : 1);
    if (f === this.drawn) return;
    this.drawn = f;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // Black from the first moment: the game and the HUD are never seen under the jump
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    if (f >= 0 && f < J.frames.length && this.images) {
      const k = J.frames[f];
      const img = k.img === 'shout' ? this.images.shout : this.images.cross;
      // size from the screen height, kept to the image's own shape; nearest-neighbour, also when rotated
      const h = Math.round(k.h * H), w = Math.round((h * img.width) / img.height);
      let cx = W / 2, cy = k.y * H;
      if (f + 1 >= J.shakeFrom && this.opt.shake) {
        const amp = J.shake * H * (this.opt.reduced ? J.shakeReduced : 1);
        const a = random() * Math.PI * 2;
        cx += Math.cos(a) * amp;
        cy += Math.sin(a) * amp;
      }
      ctx.translate(Math.round(cx), Math.round(cy));
      // The table's negative angles tilt him clockwise on screen (his left side higher), as in the reference
      if (k.rot) ctx.rotate((-k.rot * Math.PI) / 180);
      ctx.drawImage(img, -Math.round(w / 2), -Math.round(h / 2), w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    if (f === 101) {
      // «DU HAR FÅTT SPARKEN»: big red pixel letters, about two thirds of the screen width, with the reason in smaller
      // letters under it (wrapped into equally long lines when it is too wide). The two are centred as one block.
      const scale = Math.max(1, Math.floor((J.textWidth * W) / textWidth(J.text)));
      const reasonScale = Math.max(1, Math.round(scale * J.reasonSize));
      const lines = wrapBalanced(this.reason, Math.floor((J.reasonWidth * W) / reasonScale));
      const lineHeight = FONT_H * reasonScale, gap = Math.round(lineHeight * J.reasonGap);
      let y = Math.round(H / 2 - (FONT_H * scale + lines.length * (gap + lineHeight)) / 2);
      this.font.draw(ctx, J.text, Math.round(W / 2), y, J.textColor, scale, null, 'center');
      y += FONT_H * scale;
      for (const line of lines) {
        y += gap;
        this.font.draw(ctx, line, Math.round(W / 2), y, J.reasonColor, reasonScale, null, 'center');
        y += lineHeight;
      }
    }
  }
}
