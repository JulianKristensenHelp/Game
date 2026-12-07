// @ts-check
// The HUD (energy, time, score, multiplier, experience, icons, minimap and banners).
// Drawn at full screen resolution over the game, with the same pixel font and pixel art icons.
// The HUD is several small canvases instead of one the size of the window: the top strip, the boss/capture clock,
// the icon row, the minimap, an overlay (banner, boss introduction, «DU HAR FÅTT SPARKEN!») that is hidden when it has
// nothing to show, and the touch joystick. Without a GPU the browser blends every pixel of every layer each frame, so
// the layers are kept as small as what they show. Each canvas is only redrawn when its own values change.
import { CONFIG } from './config.js';
import { BitmapFont, textWidth, HEIGHT as FH } from './pixelfont.js';
import { icon, weaponIconId } from './icons.js';
import { ZONES, GLASS } from './map.js';
import { mmss, formatNumber } from './utils.js';
import { multiplier, multText } from './score.js';
import { makeCanvas, ctx2d } from './pixel.js';
import { CAPTURE_IDS } from './capture.js';
import { weaponLevel, passiveMax } from './upgrades.js';

const KB = CONFIG.map.width, KH = CONFIG.map.height;
const GR = CONFIG.display;

/** Small pixel symbols for the minimap. */
const SYMBOL = {
  player: ['.###.', '#####', '#####', '#####', '.###.'],
  star: ['..#..', '..#..', '#####', '.###.', '##.##'],
  boss: ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'],
  drink: ['.##.', '####', '####', '####', '####'],
  /** Endringsprompt 5: «Sky-synk» (a small cloud) and the capture point (a target). */
  cloud: ['..##..', '.####.', '######'],
  target: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  /** Endringsprompt 6: a small shop (roof, door) for «Snacks på Jacobs». */
  shop: ['#######', '.#####.', '#.....#', '#.#.#.#', '#.###.#', '#######'],
};

/** Half the side of the joystick's canvas in CSS pixels (the base circle is 52, and the knob of 24 can sit on its edge). */
const STICK_HALF = 80;
/** Endringsprompt 13: width of the pause icon after the capture countdown, in font pixels (gap + two bars). */
const PAUSE_W = 7;

/**
 * Sizes and places a canvas in device pixels (window coordinates). Resizing clears a canvas, so it only happens
 * when the size really changes. Returns true if the canvas was resized (and is now empty).
 * @param {HTMLCanvasElement} c
 */
function place(c, x, y, w, h, dpr) {
  w = Math.max(1, Math.ceil(w));
  h = Math.max(1, Math.ceil(h));
  const resized = c.width !== w || c.height !== h;
  if (resized) {
    c.width = w;
    c.height = h;
    c.style.width = w / dpr + 'px';
    c.style.height = h / dpr + 'px';
  }
  c.style.left = x / dpr + 'px';
  c.style.top = y / dpr + 'px';
  return resized;
}

/** Shows or hides a canvas (the style is only touched when it changes). */
function show(c, on) {
  const v = on ? '' : 'none';
  if (c.style.display !== v) c.style.display = v;
}

export class Hud {
  /** @param {HTMLElement} root the #hud container; the HUD makes its canvases inside it */
  constructor(root) {
    this.root = root;
    const add = () => {
      const c = document.createElement('canvas');
      root.appendChild(c);
      return c;
    };
    // In stacking order, bottom first
    /** The top strip: experience bar, portrait, energy, time, phase, score and multiplier. */
    this.top = add();
    /** The boss clock or the capture-point countdown, under the score (hidden when neither is running). */
    this.clock = add();
    /** Weapons, passives and capture bonuses (bottom left). */
    this.icons = add();
    /** The minimap with its frame (top right). */
    this.map = add();
    /** Banner, boss introduction and «DU HAR FÅTT SPARKEN!»: covers the window, hidden when none of them is active. */
    this.overlay = add();
    /** The touch joystick: a small canvas that appears where the finger is. */
    this.stick = add();
    for (const c of [this.clock, this.overlay, this.stick]) show(c, false);
    /** Whether the HUD is shown at all (it is hidden on the start screen and the end screen). */
    this.shown = true;
    this.overlayLast = 0;
    this.stickX = -1;
    this.stickY = -1;
    this.clockSig = -1;
    this.phaseName = '';
    this.font = new BitmapFont();
    this.rect = { x: 0, y: 0, w: 640, h: 360 };
    this.s = 3;
    this.dpr = 1;
    this.gameScaleFactor = 1;
    this.minimapOption = 'small';
    /** Margins in logical pixels (passed to the drawing code for the arrows). */
    this.marginLogical = { top: 40, bottom: 50, left: 12, right: 12 };
    this.dirty = true;
    this.lastDraw = 0;
    this.signature = '';
    this.values = new Float64Array(10);
    this.multAnim = 0;
    this.multDirection = 1;
    this.banner = { text: '', style: '', end: 0, start: 0, sub: '' };
    /** Johan's big introduction (darkened screen and portrait). @type {null | {portrait: HTMLCanvasElement, title: string, line: string, start: number, end: number}} */
    this.intro = null;
    /** Set when the player has been fired («DU HAR FÅTT SPARKEN!»). */
    this.firedText = '';
    this.firedStart = 0;
    /** @type {HTMLCanvasElement | null} */
    this.minimapBase = null;
    /** @type {HTMLCanvasElement | null} */
    this.minimap = null;
    this.minimapLast = 0;
    /** @type {{x: number, y: number, w: number, h: number} | null} */
    this.minimapRect = null;
    this.iconVersion = 0;
    this.iconDrawn = -1;
    /** Portrait of the selected character (shown by the energy bar). @type {CanvasImageSource | null} */
    this._portrait = null;
  }

  get portrait() {
    return this._portrait;
  }

  set portrait(v) {
    this._portrait = v;
    this.dirty = true;
  }

  /**
   * Positions the HUD over the play area.
   * @param {number} W window width (CSS pixels)
   * @param {number} H window height
   * @param {{x:number,y:number,w:number,h:number}} rect the play area in CSS pixels
   * @param {number} dpr
   * @param {number} uiFactor
   * @param {string} minimap 'off' | 'small' | 'large'
   */
  fit(W, H, rect, dpr, uiFactor, minimap) {
    this.dpr = dpr;
    this.rect = { x: Math.round(rect.x * dpr), y: Math.round(rect.y * dpr), w: Math.round(rect.w * dpr), h: Math.round(rect.h * dpr) };
    // The icons should be at least about 48 screen pixels at 1080p (16 pixels × 3).
    const height = Math.max(rect.h, 540);
    this.s = Math.max(1, Math.round(3 * uiFactor * (height / 1080) * dpr));
    this.gameScaleFactor = this.rect.w / CONFIG.view.width;
    this.minimapOption = minimap;
    const s = this.s, m = 3 * s;
    const { x: rx, y: ry, w: rw, h: rh } = this.rect;
    // The top strip: the width of the play area, as tall as the tallest thing in it
    place(this.top, rx, ry, rw, this.topHeight(), dpr);
    // The minimap (top right) with its frame; the frame is drawn once here, the map itself about 10 times a second
    this.makeMinimap();
    show(this.map, !!this.minimap);
    if (this.minimap) {
      const mw = this.minimap.width, mh = this.minimap.height;
      const mx = rx + rw - m - mw, my = ry + this.xpHeight() + m;
      // where the minimap is (device pixels; read by film mode to mark it in the intro video)
      this.minimapRect = { x: mx, y: my, w: mw, h: mh };
      place(this.map, mx - 2 * s, my - 2 * s, mw + 4 * s, mh + 4 * s, dpr);
      // (no alpha channel: the frame and the map cover the whole canvas)
      const ctx = ctx2d(this.map, true);
      ctx.fillStyle = '#1d1626';
      ctx.fillRect(0, 0, mw + 4 * s, mh + 4 * s);
      ctx.fillStyle = '#c8d6e5';
      ctx.fillRect(s, s, mw + 2 * s, mh + 2 * s);
      ctx.drawImage(this.minimapBase, 2 * s, 2 * s);
      this.minimapLast = 0;
    } else this.minimapRect = null;
    // The icon row (bottom left)
    const [iw, ih] = this.iconRowSize();
    place(this.icons, rx + m, ry + rh - m - ih, iw, ih, dpr);
    this.iconDrawn = -1;
    // The overlay covers the window (the fired text and the boss introduction darken the whole play area)
    place(this.overlay, 0, 0, Math.round(W * dpr), Math.round(H * dpr), dpr);
    const side = Math.round(STICK_HALF * 2 * dpr);
    place(this.stick, 0, 0, side, side, dpr);
    this.stickX = -1;
    this.clockSig = -1;
    const topH = this.xpHeight() + m + Math.max(13 * s, FH * (s + 2) + FH * (s + 1));
    this.marginLogical = { top: Math.ceil(topH / this.gameScaleFactor), bottom: Math.ceil((m + 38 * s) / this.gameScaleFactor / 2), left: 12, right: 12 };
    this.dirty = true;
  }

  xpHeight() {
    return FH * Math.max(1, Math.round(this.s * 0.67)) + 4;
  }

  /** The height of the top strip in device pixels: down to the lowest of the portrait, the energy can, the score and the multiplier bar. */
  topHeight() {
    const s = this.s, ey = this.xpHeight() + 3 * s;
    const portrait = ey + 48 * Math.max(1, Math.floor((15 * s) / 48));
    const score = ey + FH * (s + 1) + FH * (s + 2) + Math.max(1, Math.round((s + 2) / 2));
    const mult = ey + 2 * s + FH * (s + 1) + 4 * s;
    return Math.max(portrait, ey + 13 * s, score, mult) + s;
  }

  /** The size of the icon row in device pixels. */
  iconRowSize() {
    const slot = 18 * this.s, gap = 2 * this.s;
    return [Math.max(CONFIG.limits.weapons, CONFIG.limits.passives) * (slot + gap), slot * 2 + gap * 2];
  }

  /** Shows a short text in the middle of the screen (phase change, boss, etc.). */
  showBanner(text, style = '', ms = 2800, sub = '') {
    const now = performance.now();
    this.banner = { text, style, start: now, end: now + ms, sub };
    this.dirty = true;
  }

  /** The final boss's introduction: the screen darkens a little and the portrait is shown with title and line. */
  showIntro(portrait, title, line, ms = 3600) {
    const now = performance.now();
    this.intro = { portrait, title, line, start: now, end: now + ms };
    this.dirty = true;
  }

  /** «DU HAR FÅTT SPARKEN!» (you are fired) in big letters, or '' to remove it. */
  showFired(text) {
    this.firedText = text;
    this.firedStart = performance.now();
    this.dirty = true;
  }

  iconsChanged() {
    this.iconVersion++;
    this.dirty = true;
  }

  // ---------- Minimap ----------

  makeMinimap() {
    if (this.minimapOption === 'off') {
      this.minimapBase = null;
      this.minimap = null;
      return;
    }
    const fraction = this.minimapOption === 'large' ? GR.minimap.large : GR.minimap.small;
    const mw = Math.round(this.rect.w * fraction), mh = Math.round((mw * KH) / KB);
    const base = makeCanvas(mw, mh);
    const ctx = ctx2d(base);
    const k = mw / KB;
    ctx.fillStyle = '#2a3140';
    ctx.fillRect(0, 0, mw, mh);
    for (const zone of ZONES) {
      ctx.fillStyle = zone.minimap;
      ctx.fillRect(Math.round(zone.x * k), Math.round(zone.y * k), Math.ceil(zone.w * k), Math.ceil(zone.h * k));
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const [x0, y0, x1, y1] of GLASS) ctx.fillRect(Math.round(x0 * k), Math.round(y0 * k), Math.max(1, Math.round((x1 - x0) * k)), Math.max(1, Math.round((y1 - y0) * k)));
    this.minimapBase = base;
    this.minimap = makeCanvas(mw, mh);
  }

  stamp(ctx, rows, x, y, k, fill, edge) {
    const w = rows[0].length, h = rows.length;
    x = Math.round(x - (w * k) / 2);
    y = Math.round(y - (h * k) / 2);
    ctx.fillStyle = edge;
    ctx.fillRect(x - k, y - k, (w + 2) * k, (h + 2) * k);
    ctx.fillStyle = fill;
    for (let ry = 0; ry < h; ry++) for (let rx = 0; rx < w; rx++) if (rows[ry][rx] === '#') ctx.fillRect(x + rx * k, y + ry * k, k, k);
  }

  /** Redraws the minimap (max about 10 times a second). */
  updateMinimap(s) {
    if (!this.minimap || !this.minimapBase) return;
    const ctx = ctx2d(this.minimap);
    const mw = this.minimap.width, mh = this.minimap.height;
    const k = mw / KB;
    ctx.drawImage(this.minimapBase, 0, 0);
    // Lawyers: small, faint dots
    const d = Math.max(1, Math.round(this.s / 2));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < s.enemies.n; i++) {
      const e = s.enemies.items[i];
      if (!e.active || e.type === 'boss' || e.type === 'urgent') continue;
      ctx.fillRect(Math.round(e.x * k), Math.round(e.y * k), d, d);
    }
    // What is on screen right now
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, Math.round(this.s / 3));
    ctx.strokeRect(Math.round(s.camera.x * k) + 0.5, Math.round(s.camera.y * k) + 0.5, Math.round(CONFIG.view.width * k), Math.round(CONFIG.view.height * k));
    const sk = Math.max(1, Math.round(this.s / 2));
    for (let i = 0; i < s.pickups.n; i++) {
      const p = s.pickups.items[i];
      if (p.type === 'drink') this.stamp(ctx, SYMBOL.drink, p.x * k, p.y * k, sk, '#2fd06a', '#0b3d1c');
      else if (p.type === 'cloud') this.stamp(ctx, SYMBOL.cloud, p.x * k, p.y * k, sk, '#ffffff', '#1f6fbf');
    }
    const cap = s.capture.active;
    if (cap) this.stamp(ctx, cap.id === 'snacks' ? SYMBOL.shop : SYMBOL.target, cap.x * k, cap.y * k, sk, '#ffd240', '#4a3600');
    for (let i = 0; i < s.enemies.n; i++) {
      const e = s.enemies.items[i];
      if (!e.active || e.leaving) continue;
      if (e.type === 'urgent') this.stamp(ctx, SYMBOL.star, e.x * k, e.y * k, sk, '#ffd240', '#4a3600');
      else if (e.type === 'boss') this.stamp(ctx, SYMBOL.boss, e.x * k, e.y * k, sk, '#e5484d', '#3d0a10');
    }
    this.stamp(ctx, SYMBOL.player, s.player.x * k, s.player.y * k, sk, '#ffffff', '#0f766e');
    void mh;
  }

  // ---------- Drawing ----------

  /**
   * Redraws the parts of the HUD whose values have changed.
   * @param {import('./game.js').Game | null} s
   * @param {{fewerFlashes: boolean}} settings
   * @param {{active:boolean,x0:number,y0:number,x:number,y:number}} joystick
   */
  update(s, settings, joystick) {
    const now = performance.now();
    if (!s) {
      if (this.shown) {
        this.root.style.display = 'none';
        this.shown = false;
      }
      return;
    }
    if (!this.shown) {
      this.root.style.display = '';
      this.shown = true;
      this.dirty = true;
      this.clockSig = -1;
      this.minimapLast = 0;
    }

    // The minimap: about 10 times a second, straight into its own canvas
    if (this.minimap && now - this.minimapLast > 1000 / GR.minimap.updatesPerSecond) {
      this.minimapLast = now;
      this.updateMinimap(s);
      ctx2d(this.map, true).drawImage(this.minimap, 2 * this.s, 2 * this.s);
    }

    // The icon row: only when the build changes
    if (this.iconDrawn !== this.iconVersion) this.drawIconRow(s);

    // The top strip: compare the numbers with last time (without creating new objects)
    const p = s.player;
    const low = p.energy / p.maxEnergy < GR.energyLow;
    const blinkPhase = low && !settings.fewerFlashes ? Math.floor(now / 300) % 2 : 0;
    const v = this.values;
    const new0 = Math.floor(s.time), new1 = s.score, new2 = Math.ceil(p.energy), new3 = p.maxEnergy, new4 = s.multStep * 1000 + s.multCounter;
    const new5 = Math.round((s.xp / s.xpNeeded) * 100) * 1000 + s.level, new6 = blinkPhase;
    const changed = v[0] !== new0 || v[1] !== new1 || v[2] !== new2 || v[3] !== new3 || v[4] !== new4 || v[5] !== new5 || v[6] !== new6 || this.phaseName !== s.phaseName;
    if ((this.dirty || changed) && now - this.lastDraw >= 1000 / GR.hudFps - 1) {
      v[0] = new0; v[1] = new1; v[2] = new2; v[3] = new3; v[4] = new4; v[5] = new5; v[6] = new6;
      this.phaseName = s.phaseName;
      this.dirty = false;
      this.lastDraw = now;
      this.drawTop(s, now, blinkPhase, settings);
    }

    this.updateClock(s, now, settings);
    this.updateOverlay(now, settings);
    this.updateStick(joystick);
  }

  /** The top strip: experience bar, portrait, energy, time, phase, score and multiplier. Coordinates are the strip's own. */
  drawTop(s, now, blinkPhase, settings) {
    const ctx = ctx2d(this.top);
    const rw = this.rect.w;
    const s3 = this.s, m = 3 * s3;
    const font = this.font;
    const fsS = Math.max(1, Math.round(s3 * 0.67));
    ctx.clearRect(0, 0, this.top.width, this.top.height);
    const p = s.player;

    // Experience bar with level (top)
    const xh = this.xpHeight();
    ctx.fillStyle = '#16202b';
    ctx.fillRect(0, 0, rw, xh);
    const xpFraction = Math.min(1, s.xp / s.xpNeeded);
    ctx.fillStyle = '#3aa0ff';
    ctx.fillRect(0, 0, Math.round(rw * xpFraction), xh);
    ctx.fillStyle = '#8fd3ff';
    ctx.fillRect(0, 0, Math.round(rw * xpFraction), Math.max(1, fsS));
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, xh - Math.max(1, fsS), rw, Math.max(1, fsS));
    font.draw(ctx, 'Nivå ' + s.level, rw / 2, 2, '#ffffff', fsS, '#16202b', 'center');

    // Energy bar shaped like an energy drink can
    const ey = xh + m;
    const ew = Math.min(Math.round(rw * 0.4), Math.max(Math.round(rw * GR.energyWidth), 70 * s3));
    const eh = 13 * s3;
    let ex = m;
    if (this.portrait) {
      // The selected character's portrait by the energy bar: the face (48 × 48 of the 64 × 64 image),
      // always at a whole multiple of its size so the pixels stay sharp
      const n = Math.max(1, Math.floor((eh + 2 * s3) / 48));
      const inner = 48 * n;
      ctx.fillStyle = '#1d1626';
      ctx.fillRect(ex, ey - 2 * s3, inner + 2 * s3, inner + 2 * s3);
      ctx.fillStyle = '#a9b8c8';
      ctx.fillRect(ex + s3, ey - s3, inner, inner);
      ctx.drawImage(this.portrait, 8, 2, 48, 48, ex + s3, ey - s3, inner, inner);
      ex += inner + 4 * s3;
    }
    this.drawEnergy(ctx, ex, ey, ew, eh, p, blinkPhase, settings);

    // Time, phase and score (middle)
    const mid = rw / 2;
    const timeText = mmss(s.time);
    font.draw(ctx, timeText, mid, ey, '#ffffff', s3 + 1, '#16202b', 'center');
    const timeW = textWidth(timeText) * (s3 + 1);
    font.draw(ctx, s.phaseName, mid + timeW / 2 + 2 * s3, ey + FH * (s3 + 1) - FH * fsS - s3, '#c8d6e5', fsS, '#16202b');
    const scoreText = formatNumber(s.score);
    font.draw(ctx, scoreText, mid, ey + FH * (s3 + 1), '#ffe066', s3 + 2, '#16202b', 'center');

    // Multiplier with progress toward the next +0.1
    const multX = Math.max(mid + (textWidth(scoreText) * (s3 + 2)) / 2, mid + timeW / 2 + 2 * s3 + textWidth(s.phaseName) * fsS) + 6 * s3;
    const mult = multiplier(s);
    const multT = multText(mult);
    const lastMult = now - (this.multAnim ?? 0) < 500;
    const multColor = lastMult ? (this.multDirection > 0 ? '#ffffff' : '#ff6b6b') : '#ffd740';
    const shakeX = lastMult && this.multDirection < 0 && !settings.fewerFlashes ? Math.round(Math.sin(now / 25) * 2 * s3) : 0;
    font.draw(ctx, multT, multX + shakeX, ey + 2 * s3, multColor, s3 + 1, '#16202b');
    const mb = textWidth(multT) * (s3 + 1);
    const pby = ey + 2 * s3 + FH * (s3 + 1) + s3;
    ctx.fillStyle = '#16202b';
    ctx.fillRect(multX - s3, pby - s3, mb + 2 * s3, 4 * s3);
    ctx.fillStyle = '#4a3a10';
    ctx.fillRect(multX, pby, mb, 2 * s3);
    const max = mult >= CONFIG.multiplier.max - 1e-9;
    ctx.fillStyle = '#ffd740';
    ctx.fillRect(multX, pby, Math.round(mb * (max ? 1 : s.multCounter / CONFIG.multiplier.perHelped)), 2 * s3);
    // the multiplier's short effect keeps the strip animating until it is over (and one last time after it)
    if (lastMult) this.dirty = true;
  }

  /**
   * The big boss clock under the score while a boss is out, or the capture-point event's countdown and progress
   * (Endringsprompt 5) in the same place (an event never runs while a boss is out). Its canvas is exactly the size of
   * the box, and hidden when neither is running.
   */
  updateClock(s, now, settings) {
    const boss = s.boss && s.boss.active ? s.boss : null;
    const cap = boss ? null : s.capture.active;
    if (!boss && !cap) {
      show(this.clock, false);
      this.clockSig = -1;
      return;
    }
    // The boss clock: whole seconds, plus the blink phase in the last seconds. The capture-point countdown: whole
    // seconds, the progress in tenths, and whether the player stands in the circle or it is sinking.
    const red = boss && boss.timer <= CONFIG.bosses.warnRed;
    const sig = boss
      ? Math.ceil(boss.timer) * 4 + (red && !settings.fewerFlashes ? Math.floor(now / 250) % 2 : 0)
      : 1e9 + Math.ceil(cap.left) * 10000 + Math.round(cap.progress * 10) * 10 + (cap.inside ? 1 : 0) + (cap.draining ? 2 : 0);
    if (sig === this.clockSig) return;
    this.clockSig = sig;
    const s3 = this.s;
    const [bw, bh] = boss ? this.bossClockSize(boss) : this.captureClockSize(cap);
    const mid = this.rect.x + this.rect.w / 2;
    const bx = Math.round(mid - bw / 2);
    const y = this.rect.y + this.xpHeight() + 3 * s3 + FH * (s3 + 1) + FH * (s3 + 2) + 3 * s3;
    place(this.clock, bx, y, bw, bh, this.dpr);
    const ctx = ctx2d(this.clock);
    ctx.clearRect(0, 0, this.clock.width, this.clock.height);
    if (boss) this.drawBossClock(ctx, now, mid - bx, 0, boss, settings);
    else this.drawCaptureClock(ctx, mid - bx, 0, cap);
    show(this.clock, true);
  }

  /** Banner, Johan's introduction and «DU HAR FÅTT SPARKEN!»: drawn every frame while one of them is active, hidden otherwise. */
  updateOverlay(now, settings) {
    const banner = now < this.banner.end + 400;
    const intro = !!this.intro && now < this.intro.end + 400;
    if (!banner && !intro && !this.firedText) {
      show(this.overlay, false);
      return;
    }
    if (now - this.overlayLast < 1000 / 60 - 1 && this.overlay.style.display === '') return;
    this.overlayLast = now;
    const ctx = ctx2d(this.overlay);
    ctx.clearRect(0, 0, this.overlay.width, this.overlay.height);
    const { x: rx, y: ry, w: rw, h: rh } = this.rect;
    if (banner) this.drawBanner(ctx, now, rx + rw / 2, ry + Math.round(rh * 0.3));
    if (intro) this.drawIntro(ctx, now);
    if (this.firedText) this.drawFired(ctx, now, settings);
    show(this.overlay, true);
  }

  /** The touch joystick: a small canvas centred where the finger went down, redrawn when the knob moves. */
  updateStick(joystick) {
    if (!joystick.active) {
      show(this.stick, false);
      this.stickX = -1;
      return;
    }
    if (joystick.x === this.stickX && joystick.y === this.stickY && this.stick.style.display === '') return;
    this.stickX = joystick.x;
    this.stickY = joystick.y;
    const d = this.dpr, c = STICK_HALF * d;
    this.stick.style.left = joystick.x0 - STICK_HALF + 'px';
    this.stick.style.top = joystick.y0 - STICK_HALF + 'px';
    const ctx = ctx2d(this.stick);
    ctx.clearRect(0, 0, this.stick.width, this.stick.height);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, 52 * d, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.arc(c + (joystick.x - joystick.x0) * d, c + (joystick.y - joystick.y0) * d, 24 * d, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    show(this.stick, true);
  }

  /** The multiplier went up (+1) or down (−1): short effect. */
  multEffect(direction) {
    this.multAnim = performance.now();
    this.multDirection = direction;
    this.dirty = true;
  }

  drawEnergy(ctx, x, y, w, h, p, blinkPhase, settings) {
    const s = this.s;
    const fraction = Math.max(0, p.energy / p.maxEnergy);
    const low = fraction < GR.energyLow;
    // The can lies on its side: cap on the left, bottom on the right
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(x, y + s, w, h - 2 * s);
    ctx.fillRect(x + s, y, w - 2 * s, h);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(x + s, y + s, 4 * s, h - 2 * s);
    ctx.fillStyle = '#d7dde4';
    ctx.fillRect(x + s, y + 2 * s, 2 * s, h - 4 * s);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(x + w - 4 * s, y + s, 3 * s, h - 2 * s);
    const bx = x + 5 * s, bw = w - 9 * s, by = y + s, bh = h - 2 * s;
    ctx.fillStyle = '#20302a';
    ctx.fillRect(bx, by, bw, bh);
    const flashRed = low && (settings.fewerFlashes || blinkPhase === 0);
    const fw = Math.round(bw * fraction);
    ctx.fillStyle = low ? (flashRed ? '#e5484d' : '#8a2a2f') : '#2fd06a';
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = low ? '#ff9f9f' : '#9ff0bd';
    ctx.fillRect(bx, by, fw, s);
    ctx.fillStyle = low ? '#7a1f24' : '#1e9a4c';
    ctx.fillRect(bx, by + bh - s, fw, s);
    // Lightning bolt
    const lx = bx + 2 * s, ly = y + Math.round(h / 2) - 4 * s;
    ctx.fillStyle = '#ffe066';
    for (const [dx, dy, ww] of [[2, 0, 2], [1, 1, 2], [0, 2, 4], [1, 3, 2], [1, 4, 2], [0, 5, 2], [0, 6, 1]]) ctx.fillRect(lx + dx * s, ly + dy * s, ww * s, s);
    const text = `${Math.ceil(p.energy)} / ${p.maxEnergy}`;
    const fs = Math.max(1, s - 1);
    this.font.draw(ctx, text, bx + bw / 2, y + Math.round((h - FH * fs) / 2) + fs, '#ffffff', fs, '#1d1626', 'center');
  }

  drawIconRow(s) {
    this.iconDrawn = this.iconVersion;
    const st = this.s;
    const slot = 18 * st, gap = 2 * st;
    // straight into the icon row's own canvas (sized and placed by fit())
    const ctx = ctx2d(this.icons);
    ctx.clearRect(0, 0, this.icons.width, this.icons.height);
    const fs = Math.max(1, st - 1);
    const drawSlot = (x, y, id, level, evo, empty, label = '', maxed = false) => {
      ctx.fillStyle = '#1d1626';
      ctx.fillRect(x, y, slot, slot);
      ctx.fillStyle = empty ? '#1d1626' : evo ? '#f5cf3a' : '#5d6b7a';
      ctx.fillRect(x + st, y + st, slot - 2 * st, slot - 2 * st);
      const inner = Math.max(1, Math.round(st / 3));
      ctx.fillStyle = empty ? '#1d1626' : '#2a3140';
      ctx.fillRect(x + st + inner, y + st + inner, slot - 2 * st - 2 * inner, slot - 2 * st - 2 * inner);
      if (empty) {
        // clearly empty frame (dashed)
        ctx.fillStyle = '#5d6b7a';
        for (let i = 0; i < slot - 2 * st; i += 3 * st) {
          ctx.fillRect(x + st + i, y + st, st, st);
          ctx.fillRect(x + st + i, y + slot - 2 * st, st, st);
          ctx.fillRect(x + st, y + st + i, st, st);
          ctx.fillRect(x + slot - 2 * st, y + st + i, st, st);
        }
        return;
      }
      ctx.drawImage(icon(id), x + st, y + st, 16 * st, 16 * st);
      const t = label || (evo ? '★' : String(level));
      this.font.draw(ctx, t, x + slot - st, y + slot - FH * fs + fs, evo || maxed ? '#ffe066' : '#ffffff', fs, '#1d1626', 'right');
    };
    const pRow = 0, vRow = slot + gap;
    for (let i = 0; i < CONFIG.limits.passives; i++) {
      const pa = s.player.passives[i];
      // a passive at its own max level (Endringsprompt 12, e.g. «Sikkerhetskopi» 3 of 3) shows its number in gold
      if (pa) drawSlot(i * (slot + gap), pRow, pa.id, pa.level, false, false, '', pa.level >= passiveMax(pa.id));
    }
    for (let i = 0; i < CONFIG.limits.weapons; i++) {
      const vw = s.player.weapons[i];
      // the weapon's level (1–9), and «10» for a combination or The Matrix (Endringsprompt 6)
      if (vw) drawSlot(i * (slot + gap), vRow, weaponIconId(vw), weaponLevel(vw), vw.evo || vw.id === 'matrix', false, String(weaponLevel(vw)));
      else drawSlot(i * (slot + gap), vRow, '', 0, false, true);
    }
    // Endringsprompt 5: the permanent bonuses from the capture-point events, after the weapons («×2»)
    let bx = CONFIG.limits.weapons * (slot + gap) + 2 * gap;
    for (const id of CAPTURE_IDS) {
      const n = s.capture.bonus[id];
      if (!n) continue;
      drawSlot(bx, vRow, 'capture:' + id, n, false, false, '×' + n);
      bx += slot + gap;
    }
  }

  /** The size of the capture-point box (the same numbers drawCaptureClock lays out with). */
  captureClockSize(cap) {
    const s = this.s, fs = Math.max(1, s - 1), iconS = 10 * s;
    const text = `${CONFIG.capture.countdownText} ${mmss(Math.max(0, Math.ceil(cap.left)))}`;
    // + room for the pause icon (always reserved, so the box does not jump when the player steps in)
    return [textWidth(text) * fs + iconS + 8 * s + PAUSE_W * fs, Math.max(iconS, FH * fs) + 7 * s];
  }

  /** The size of the boss clock's box (the same numbers drawBossClock lays out with). */
  bossClockSize(boss) {
    const s = this.s, fs = s + 2, fsS = Math.max(1, s - 1);
    const name = CONFIG.bosses[boss.bossType]?.name ?? '';
    const time = mmss(Math.ceil(Math.max(0, boss.timer)));
    return [Math.max(textWidth(time) * fs + 16 * s, textWidth(name) * fsS + 8 * s), FH * fs + FH * fsS + 6 * s];
  }

  drawBanner(ctx, now, x, y) {
    const b = this.banner;
    const s = this.s;
    const fs = s + 1;
    const fsSub = Math.max(1, s - 1);
    const inner = Math.min(1, (now - b.start) / 200), out = Math.max(0, Math.min(1, (b.end + 400 - now) / 400));
    ctx.globalAlpha = Math.min(inner, out);
    // A second, smaller line (the boss's line) – wrapped so it never gets wider than the screen
    const subW = b.sub ? textWidth(b.sub) * fsSub : 0;
    const bw = Math.min(this.rect.w - 4 * s, Math.max(textWidth(b.text) * fs, subW) + 8 * s);
    const bh = FH * fs + 4 * s + (b.sub ? FH * fsSub + 2 * s : 0);
    const bx = Math.round(x - bw / 2), by = Math.round(y);
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(bx, by + s, bw, bh - 2 * s);
    ctx.fillRect(bx + s, by, bw - 2 * s, bh);
    ctx.fillStyle = b.style === 'boss' ? '#c0392b' : b.style === 'gold' ? '#f5cf3a' : '#2a3140';
    ctx.fillRect(bx + s, by + s, bw - 2 * s, bh - 2 * s);
    this.font.draw(ctx, b.text, x, by + 2 * s, b.style === 'gold' ? '#1d1626' : '#ffffff', fs, b.style === 'gold' ? null : '#1d1626', 'center');
    if (b.sub) this.font.draw(ctx, b.sub, x, by + 2 * s + FH * fs + 2 * s, b.style === 'gold' ? '#3a2a00' : '#ffe9c8', fsSub, b.style === 'gold' ? null : '#1d1626', 'center');
    ctx.globalAlpha = 1;
  }

  /**
   * The capture-point event: a small box with the event's icon, «Ta punktet 0:32» and a progress bar
   * (the box turns gold while the player stands in the circle).
   * @param {import('./capture.js').ActiveCapture} cap
   */
  drawCaptureClock(ctx, x, y, cap) {
    const s = this.s, K = CONFIG.capture;
    const fs = Math.max(1, s - 1);
    const text = `${K.countdownText} ${mmss(Math.max(0, Math.ceil(cap.left)))}`;
    const tw = textWidth(text) * fs;
    const iconS = 10 * s;
    const bw = tw + iconS + 8 * s + PAUSE_W * fs, bh = Math.max(iconS, FH * fs) + 7 * s;
    const bx = Math.round(x - bw / 2);
    // Endringsprompt 13: while the player is in the circle the deadline stands still – green box, green time and a
    // pause icon («❚❚») after it. No blinking, so it is the same with reduced flashing.
    const paused = cap.inside;
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(bx, y, bw, bh);
    ctx.fillStyle = paused ? K.pausedColors.box : '#2a3140';
    ctx.fillRect(bx + s, y + s, bw - 2 * s, bh - 2 * s);
    ctx.drawImage(icon('capture:' + cap.id), bx + 2 * s, y + 2 * s, iconS, iconS);
    const ty = y + 2 * s + Math.round((iconS - FH * fs) / 2);
    this.font.draw(ctx, text, bx + 4 * s + iconS, ty, paused ? K.pausedColors.text : '#ffffff', fs, '#1d1626');
    if (paused) {
      // two small bars, as tall as the text
      const px = bx + 4 * s + iconS + tw + 2 * fs, ph = (FH - 2) * fs;
      ctx.fillStyle = K.pausedColors.text;
      ctx.fillRect(px, ty + fs, 2 * fs, ph);
      ctx.fillRect(px + 3 * fs, ty + fs, 2 * fs, ph);
    }
    // the progress bar along the bottom
    const pw = bw - 4 * s, py = y + bh - 3 * s;
    ctx.fillStyle = '#16202b';
    ctx.fillRect(bx + 2 * s, py, pw, s * 2);
    // gold while it fills, orange-red while it sinks (Endringsprompt 7)
    ctx.fillStyle = cap.draining ? '#ff7a3a' : '#f5cf3a';
    ctx.fillRect(bx + 2 * s, py, Math.round(pw * Math.min(1, cap.progress / K.holdTime)), s * 2);
  }

  /** The big countdown under the score: white, yellow at 30 seconds, red and blinking at 10 (calm with reduced flashes). */
  drawBossClock(ctx, now, x, y, boss, settings) {
    const s = this.s;
    const W = CONFIG.bosses;
    const t = Math.max(0, boss.timer);
    const red = t <= W.warnRed, yellow = t <= W.warnYellow;
    const blinkOff = red && !settings.fewerFlashes && Math.floor(now / 250) % 2 === 1;
    const fs = s + 2, fsS = Math.max(1, s - 1);
    const name = CONFIG.bosses[boss.bossType]?.name ?? '';
    const time = mmss(Math.ceil(t));
    const bw = Math.max(textWidth(time) * fs + 16 * s, textWidth(name) * fsS + 8 * s), bh = FH * fs + FH * fsS + 6 * s;
    const bx = Math.round(x - bw / 2);
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(bx, y, bw, bh);
    ctx.fillStyle = red ? (blinkOff ? '#5d1a22' : '#c0392b') : yellow ? '#8a6d00' : '#2a3140';
    ctx.fillRect(bx + s, y + s, bw - 2 * s, bh - 2 * s);
    this.font.draw(ctx, name, x, y + 2 * s, '#ffe9c8', fsS, '#1d1626', 'center');
    // a small clock face in front of the time
    const cy = y + 3 * s + FH * fsS, cx0 = x - (textWidth(time) * fs) / 2 - 7 * s;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx0, cy + s, 5 * s, 5 * s);
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(cx0 + 2 * s, cy + 2 * s, s, 2 * s);
    ctx.fillRect(cx0 + 2 * s, cy + 3 * s, 2 * s, s);
    this.font.draw(ctx, time, x + 3 * s, cy, red ? (blinkOff ? '#ff8f8f' : '#ffffff') : yellow ? '#ffe066' : '#ffffff', fs, '#1d1626', 'center');
  }

  /** Johan's introduction: the screen darkens a little, the portrait with «SISTE BOSS: JOHAN» and his line. */
  drawIntro(ctx, now) {
    const it = /** @type {NonNullable<Hud['intro']>} */ (this.intro);
    const { x: rx, y: ry, w: rw, h: rh } = this.rect;
    const s = this.s;
    const a = Math.min(1, (now - it.start) / 300, Math.max(0, (it.end + 400 - now) / 400));
    ctx.globalAlpha = 0.45 * a;
    ctx.fillStyle = '#05070c';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.globalAlpha = a;
    const ps = Math.min(Math.round(rh * 0.3), 64 * s);
    const cx = rx + rw / 2, top = ry + Math.round(rh * 0.2);
    ctx.fillStyle = '#f5cf3a';
    ctx.fillRect(cx - ps / 2 - 2 * s, top - 2 * s, ps + 4 * s, ps + 4 * s);
    ctx.fillStyle = '#a9b8c8';
    ctx.fillRect(cx - ps / 2, top, ps, ps);
    ctx.drawImage(it.portrait, Math.round(cx - ps / 2), top, ps, ps);
    this.font.draw(ctx, it.title, cx, top + ps + 4 * s, '#f5cf3a', s + 3, '#1d1626', 'center');
    this.font.draw(ctx, '«' + it.line + '»', cx, top + ps + 6 * s + FH * (s + 3), '#ffffff', s + 1, '#1d1626', 'center');
    ctx.globalAlpha = 1;
  }

  /** «DU HAR FÅTT SPARKEN!» across the screen. */
  drawFired(ctx, now, settings) {
    const { x: rx, y: ry, w: rw, h: rh } = this.rect;
    const s = this.s;
    const a = Math.min(1, (now - this.firedStart) / 250);
    ctx.globalAlpha = 0.4 * a;
    ctx.fillStyle = '#2a0508';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.globalAlpha = a;
    const fs = Math.max(s + 3, Math.floor(rw / (textWidth(this.firedText) + 12)));
    const shake = settings.fewerFlashes ? 0 : Math.round(Math.sin(now / 30) * s * Math.max(0, 1 - (now - this.firedStart) / 600));
    const y = ry + Math.round(rh * 0.42);
    const bw = textWidth(this.firedText) * fs + 12 * s, bh = FH * fs + 8 * s;
    ctx.fillStyle = '#1d1626';
    ctx.fillRect(rx + rw / 2 - bw / 2 + shake, y - 4 * s, bw, bh);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(rx + rw / 2 - bw / 2 + s + shake, y - 3 * s, bw - 2 * s, bh - 2 * s);
    this.font.draw(ctx, this.firedText, rx + rw / 2 + shake, y, '#ffffff', fs, '#1d1626', 'center');
    ctx.globalAlpha = 1;
  }
}
