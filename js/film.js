// @ts-check
// Film mode (?debug=film, Endringsprompt 11): records footage for the intro video. Debug only – it is loaded by
// main.js only with ?debug=film, every round it touches is marked as a debug round (never submitted), and it never
// changes the game's rules: it only sets a round up (the same debug helpers as the other debug tools), steers the
// player like a player would (a direction per tick), and controls the clock, the camera and the HUD for recording.
//
// Two ways to use it:
//  - By hand: open ?debug=film, use the film buttons in the debug panel or `hds.film` in the console.
//  - By the recorder (tools/trailer/make-trailer.js): it sets the clock to manual, sets up each shot from the script
//    (tools/trailer/manus.js) and steps the game one video frame at a time with film.frame(dt) before each screenshot.
import { CONFIG } from './config.js';
import { Rng } from './utils.js';
import { makeBot } from './bot.js';
import { giveWeapon, giveEvenUpgrades, givePassive, giveCombination } from './upgrades.js';
import { spawnEnemy } from './enemies.js';
import { dropPickup } from './tickets.js';
import { INSIDE } from './map.js';

const F = CONFIG.film;

/**
 * @typedef {Object} FilmContext what main.js hands over (its own functions and objects, nothing copied)
 * @property {() => any} game the round now (or null)
 * @property {() => string} mode main.js's screen mode
 * @property {any} renderer
 * @property {any} hud
 * @property {any} input
 * @property {any} sound
 * @property {any} settings
 * @property {HTMLCanvasElement} gameCanvas
 * @property {HTMLCanvasElement} hudCanvas
 * @property {(ms: number) => void} frame one frame of main.js's loop (logic + drawing)
 * @property {() => void} startShift
 * @property {() => void} showCharacterSelect
 * @property {(i: number) => void} selectCharacter
 * @property {(delta: number) => void} changeSkin
 * @property {(i: number, skin: number) => void} changeSkinTo
 * @property {(i: number) => void} chooseCard
 * @property {() => void} showEnd
 * @property {() => void} toStart
 * @property {() => void} handleEvents
 * @property {() => void} fit
 * @property {() => void} unlockCards lets the next card be chosen right away (main.js's short guard against misclicks)
 */

/**
 * @param {FilmContext} ctx
 */
export function installFilm(ctx) {
  const realNow = performance.now.bind(performance);
  const realSetTimeout = window.setTimeout.bind(window);
  const realClearTimeout = window.clearTimeout.bind(window);

  const film = {
    /** Manual clock: the game only moves when film.frame() is called (the recorder). */
    manual: false,
    /** The day («Dagens vakt») and run seed used by every round started in film mode. */
    date: F.date,
    seed: F.seed,
    /** Film clock in ms (performance.now() in manual mode). */
    clock: realNow(),
    /** Sounds played since the last film.frame() (the recorder mixes them into the video's sound). @type {string[]} */
    sounds: /** @type {string[]} */ ([]),
    /** Camera zoom (1 = the normal view) and its smoothed centre in canvas pixels. */
    zoom: 1,
    zoomShown: 1,
    cx: -1,
    cy: -1,
    hudOn: true,
    /** How the bot steers («regi»), see steer(). @type {any} */
    direction: null,
    /** @type {ReturnType<typeof makeBot> | null} */
    bot: null,
    /** The shot being recorded: its timed actions, and the time since it started. @type {any[]} */
    actions: [],
    shotTime: 0,
    /** Fake leaderboard (made-up names) for ?debug=film. @type {any} */
    leaderboard: F.leaderboard,
    steering: false,
    /** @type {{at: number, fn: Function, id: number}[]} */
    timers: [],
    timerId: 1,

    /** Switches the manual clock on or off. */
    setManual(on) {
      if (on === this.manual) return;
      this.manual = on;
      if (on) {
        this.clock = realNow();
        performance.now = () => this.clock;
        // Timers follow the film clock too (the character select's walking figure, the leaderboard's timeout)
        /** @type {any} */ (window).setTimeout = (fn, ms = 0, ...args) => {
          const id = this.timerId++;
          this.timers.push({ at: this.clock + Math.max(0, Number(ms) || 0), fn: () => fn(...args), id });
          return id;
        };
        /** @type {any} */ (window).clearTimeout = (id) => {
          this.timers = this.timers.filter((t) => t.id !== id);
        };
      } else {
        performance.now = realNow;
        window.setTimeout = realSetTimeout;
        window.clearTimeout = realClearTimeout;
        for (const t of this.timers) realSetTimeout(t.fn, 0);
        this.timers = [];
      }
    },

    /**
     * One video frame: the film clock moves dt seconds (dt × speed for slow motion), timers that are due run, the
     * shot's actions that are due run, and main.js's loop runs once (logic on its fixed time step, then drawing).
     * Returns the sounds played during the frame.
     */
    frame(dt, speed = 1) {
      const step = dt * speed;
      this.clock += step * 1000;
      this.shotTime += step;
      this.runTimers();
      this.runActions();
      this.sounds = [];
      this.lastDir = [0, 0];
      ctx.frame(this.clock);
      this.applyCamera(dt);
      // for the recorder: the sounds, the direction the player was steered (the key overlay lights up the keys),
      // and where the minimap is (device pixels)
      return { sounds: this.sounds.slice(), dir: this.lastDir, minimap: ctx.hud.minimapRect ?? null, mode: ctx.mode() };
    },

    /** @type {[number, number]} */
    lastDir: [0, 0],

    runTimers() {
      for (let guard = 0; guard < 100; guard++) {
        const due = this.timers.filter((t) => t.at <= this.clock).sort((a, b) => a.at - b.at)[0];
        if (!due) return;
        this.timers = this.timers.filter((t) => t !== due);
        due.fn();
      }
    },

    runActions() {
      while (this.actions.length && this.actions[0].at <= this.shotTime) this.act(this.actions.shift());
    },

    /** Sets the camera zoom (1, 1.5, 2 …). The game canvas is scaled with crisp pixels around the player. */
    setZoom(z, instant = false) {
      this.zoom = z;
      if (instant) this.zoomShown = z;
    },

    applyCamera(dt) {
      const s = ctx.game();
      const c = ctx.gameCanvas;
      const k = Math.min(1, dt * F.zoomEase);
      this.zoomShown += (this.zoom - this.zoomShown) * k;
      if (Math.abs(this.zoomShown - this.zoom) < 0.002) this.zoomShown = this.zoom;
      if (!s || this.zoomShown === 1) {
        c.style.transform = '';
        this.cx = -1;
        return;
      }
      const scale = c.clientWidth / CONFIG.view.width;
      const tx = (s.player.x - s.camera.x) * scale, ty = (s.player.y - s.camera.y) * scale;
      if (this.cx < 0) {
        this.cx = tx;
        this.cy = ty;
      }
      // Follows the player softly, and the zoomed picture never shows outside the game area
      this.cx += (tx - this.cx) * Math.min(1, dt * F.followEase);
      this.cy += (ty - this.cy) * Math.min(1, dt * F.followEase);
      c.style.transformOrigin = `${Math.round(this.cx)}px ${Math.round(this.cy)}px`;
      c.style.transform = `scale(${this.zoomShown})`;
    },

    /** The HUD on or off (some shots are clean, others show energy, score and multiplier). */
    setHud(on) {
      this.hudOn = on;
      ctx.hudCanvas.style.visibility = on ? '' : 'hidden';
    },

    /**
     * The player's direction this tick (called by main.js instead of the keyboard while the bot steers).
     * direction.mode: 'auto' (the test player), 'still', 'drink' / 'capture' / 'boss' (go there), 'circle' (around
     * the flock at direction.r pixels), 'point' (direction.x, direction.y, relative to where the shot started),
     * 'walk' (a fixed direction direction.dx, direction.dy). The test player's dodging is mixed in, except for 'still'.
     * @returns {[number, number]}
     */
    steer(s) {
      const d = this.direction || { mode: 'auto' };
      if (d.mode === 'still') return [0, 0];
      if (!this.bot) this.bot = makeBot(F.botSkill, this.seed);
      const [ax, ay] = this.bot.steer(s);
      if (d.mode === 'auto') return [ax, ay];
      const p = s.player;
      let tx = 0, ty = 0;
      if (d.mode === 'drink' || d.mode === 'pickup') {
        const want = d.type || 'drink';
        let best = 1e9;
        for (let i = 0; i < s.pickups.n; i++) {
          const k = s.pickups.items[i];
          if (k.type !== want) continue;
          const dist = Math.hypot(k.x - p.x, k.y - p.y);
          if (dist < best) { best = dist; tx = k.x - p.x; ty = k.y - p.y; }
        }
      } else if (d.mode === 'capture' && s.capture.active) {
        tx = s.capture.active.x - p.x;
        ty = s.capture.active.y - p.y;
        // inside the circle: walk a small ring so the weapons keep working
        if (Math.hypot(tx, ty) < 14) {
          const a = this.shotTime * 1.4;
          tx += Math.cos(a) * 12;
          ty += Math.sin(a) * 12;
        }
      } else if (d.mode === 'boss' && s.boss && s.boss.active) {
        tx = s.boss.x - p.x;
        ty = s.boss.y - p.y;
        const dist = Math.hypot(tx, ty);
        if (dist < (d.r ?? 60)) { const a = Math.atan2(-ty, -tx) + 1.2; tx = Math.cos(a) * 40; ty = Math.sin(a) * 40; }
      } else if (d.mode === 'circle') {
        // around the middle of the lawyers near the player, at about r pixels
        let mx = 0, my = 0, n = 0;
        for (let i = 0; i < s.enemies.n; i++) {
          const e = s.enemies.items[i];
          if (!e.active || e.leaving || Math.abs(e.x - p.x) > 320 || Math.abs(e.y - p.y) > 180) continue;
          mx += e.x; my += e.y; n++;
        }
        if (n === 0) { mx = p.x; my = p.y; n = 1; }
        mx /= n; my /= n;
        const a = Math.atan2(p.y - my, p.x - mx) + (d.dir ?? 1) * 0.6;
        tx = mx + Math.cos(a) * (d.r ?? 90) - p.x;
        ty = my + Math.sin(a) * (d.r ?? 90) - p.y;
      } else if (d.mode === 'point') {
        tx = d.ox + d.x - p.x;
        ty = d.oy + d.y - p.y;
        if (Math.hypot(tx, ty) < 6) return [0, 0];
      } else if (d.mode === 'walk') {
        tx = d.dx;
        ty = d.dy;
        // turn back before the walls
        if (p.x < INSIDE.x0 + 60 || p.x > INSIDE.x1 - 60) d.dx = Math.abs(d.dx) * (p.x < INSIDE.x0 + 60 ? 1 : -1);
        if (p.y < INSIDE.y0 + 60 || p.y > INSIDE.y1 - 60) d.dy = Math.abs(d.dy) * (p.y < INSIDE.y0 + 60 ? 1 : -1);
      }
      const l = Math.hypot(tx, ty);
      if (l < 0.001) return [ax, ay];
      const w = d.dodge ?? F.dodge;
      const x = (tx / l) * (1 - w) + ax * w, y = (ty / l) * (1 - w) + ay * w;
      const m = Math.hypot(x, y) || 1;
      return [x / m, y / m];
    },

    /**
     * Sets up one shot (see tools/trailer/manus.js for the fields): a round with a fixed day and run seed, the
     * character and skin, a time in the shift, a build, a boss, an event, extra lawyers, the bot's direction, the HUD,
     * the zoom and the timed actions. Debug only: the round is marked as a debug round.
     * @param {any} shot
     */
    setup(shot) {
      const o = shot.setup || {};
      this.actions = (shot.actions || []).map((a) => ({ ...a })).sort((a, b) => a.at - b.at);
      // level-ups are only shown when the shot is about them; otherwise the test player picks off screen
      this.autoCards = !this.actions.some((a) => a.do === 'levelUp');
      this.shotTime = -(shot.warmup ?? 0);
      this.seed = o.seed ?? F.seed;
      this.date = o.date ?? F.date;
      this.direction = o.bot ? { ...o.bot } : { mode: 'auto' };
      this.bot = null;
      this.setZoom(o.zoom ?? 1, true);
      this.cx = -1;
      // Settings for the footage (not saved): the minimap size, hit numbers, bars
      const v = ctx.settings.v;
      Object.assign(v, F.settings, o.settings || {});
      ctx.renderer.rng = new Rng('pynt|film|' + this.seed);
      ctx.renderer.bubbles.length = 0;
      ctx.renderer.bubbleWait = 1;
      ctx.renderer.shake = 0;
      ctx.renderer.quality = 0;
      ctx.input.reset();
      ctx.input.joystick.active = false;
      this.joystickFollows = false;
      // a jumpscare from the shot before is over (its canvas would otherwise cover the next shot)
      const js = document.getElementById('jumpscare');
      if (js) js.hidden = true;
      // the game's banners are only shown where the shot wants them (bosses, combinations, events)
      this.banners = !!o.banners;
      if (o.character !== undefined) ctx.selectCharacter(o.character);
      // straight to the skin (without the sound and the animation)
      if (o.skin !== undefined) ctx.changeSkinTo(o.character ?? 0, o.skin);
      if (o.screen === 'characterSelect') {
        // from the start screen, as in the game (no round behind it)
        ctx.toStart();
        ctx.showCharacterSelect();
        this.setHud(false);
        return;
      }
      if (o.screen === 'start') {
        ctx.toStart();
        this.setHud(false);
        return;
      }
      ctx.startShift();
      const s = ctx.game();
      if (!s) return;
      s.debug.used = true;
      s.debug.immortal = o.immortal ?? true;
      if (o.time) s.debugSkip(o.time);
      if (o.at) s.player.x = o.at[0], s.player.y = o.at[1], s.updateCamera();
      // The build: weapons at a level, combinations, passives, The Matrix
      if (o.weapons) {
        s.player.weapons.length = 0;
        for (const [id, level] of o.weapons) {
          giveWeapon(s, id);
          giveEvenUpgrades(s, id, Math.max(0, Math.min(CONFIG.limits.weaponLevel, level) - 1));
        }
      }
      for (const id of o.combos || []) {
        if (!s.player.weapons.some((w) => w.id === id)) giveWeapon(s, id);
        const w = s.player.weapons.find((x) => x.id === id);
        if (!w) continue;
        giveEvenUpgrades(s, id, Math.max(0, CONFIG.upgrades.combinationAfter - w.picks));
        const k = /** @type {any} */ (CONFIG.weapons[id]).combination;
        if (k) givePassive(s, k.passive);
        giveCombination(s, id);
      }
      for (const [id, n] of o.passives || []) for (let i = 0; i < n; i++) givePassive(s, id);
      if (o.matrix) s.debugMatrixBuild();
      if (o.level) s.level = o.level;
      if (o.score) s.score = o.score;
      if (o.multStep) s.multStep = o.multStep, s.stat.maxMultStep = Math.max(s.stat.maxMultStep, o.multStep);
      if (o.helped) s.helped = o.helped;
      if (o.energy !== undefined) s.player.energy = s.player.maxEnergy * o.energy;
      s.events.length = 0;
      ctx.hud.iconsChanged();
      ctx.hud.showBanner('', '', 0);
      this.setHud(o.hud ?? true);
      for (const a of o.now || []) this.act(a);
    },

    /** One timed action of a shot (also usable from the console: hds.film.act({do: 'boss', type: 'nordic'})). */
    act(a) {
      const s = ctx.game();
      switch (a.do) {
        case 'char': ctx.selectCharacter(a.i); break;
        case 'skin': ctx.changeSkin(a.delta ?? 1); break;
        case 'levelUp': if (s) { s.debugLevelUp(); } break;
        case 'unlock': ctx.unlockCards(); break;
        case 'choose': {
          if (!s || !s.cards) break;
          let i = a.card ?? 0;
          if (a.card === 'combination') i = Math.max(0, s.cards.findIndex((c) => c.kind === 'combination' || c.kind === 'matrix'));
          ctx.unlockCards();
          ctx.chooseCard(i);
          break;
        }
        case 'boss': if (s && !(s.boss && s.boss.active)) { s.debugBoss(a.type); if (s.boss && a.hp) s.boss.hp = s.boss.maxHp * a.hp; } break;
        case 'bossTimer': if (s && s.boss && s.boss.active) s.boss.timer = a.value; break;
        case 'bossNear': if (s && s.boss && s.boss.active) { s.boss.x = s.player.x + (a.dx ?? 120); s.boss.y = s.player.y + (a.dy ?? 0); } break;
        case 'capture': if (s) s.debugCapture(a.id); break;
        case 'event': if (s) s.debugFireEvent(a.id); break;
        case 'pickup': if (s) dropPickup(s, a.type || 'drink', s.player.x + (a.dx ?? 0), s.player.y + (a.dy ?? 0)); break;
        case 'swarm': if (s) {
          const p = s.player, n = a.n ?? 60;
          for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2 + (a.turn ?? 0);
            const r = (a.r ?? 220) + (i % 5) * (a.spread ?? 18);
            const type = a.types ? a.types[i % a.types.length] : i % 9 === 0 ? 'senior' : 'junior';
            spawnEnemy(s, type, p.x + Math.cos(ang) * r * (a.sx ?? 1) + (a.dx ?? 0), p.y + Math.sin(ang) * r * (a.sy ?? 0.75) + (a.dy ?? 0));
          }
        } break;
        case 'group': if (s) {
          // a group of lawyers at one spot (relative to the player), e.g. a queue walking in from one side
          const p = s.player, n = a.n ?? 8;
          for (let i = 0; i < n; i++) spawnEnemy(s, a.type || 'junior', p.x + (a.dx ?? 200) + (i % 4) * 14, p.y + (a.dy ?? 0) + Math.floor(i / 4) * 16 - n * 2);
        } break;
        case 'bubble': this.bubble(a.text, a.near ?? 0); break;
        case 'hud': this.setHud(a.on); break;
        case 'zoom': this.setZoom(a.z, !!a.instant); break;
        case 'bot': this.direction = { ...a.bot, ox: s ? s.player.x : 0, oy: s ? s.player.y : 0 }; break;
        case 'joystick': {
          // the game's own touch joystick, shown where a thumb would be (the bot still does the steering)
          const j = ctx.input.joystick;
          j.active = a.on !== false;
          j.x0 = innerWidth * (a.x ?? 0.14);
          j.y0 = innerHeight * (a.y ?? 0.72);
          j.x = j.x0;
          j.y = j.y0;
          this.joystickFollows = j.active;
          break;
        }
        case 'immortal': if (s) s.debug.immortal = a.on; break;
        case 'energy': if (s) s.player.energy = s.player.maxEnergy * a.value; break;
        case 'end': if (s) {
          s.status = 'done';
          ctx.showEnd();
          // the end screen's «debug rounds are not submitted» note is not part of the footage
          const note = document.getElementById('submitStatus');
          if (note) note.textContent = '';
        } break;
        case 'xp': if (s) { s.xp = s.xpNeeded * a.value; } break;
      }
      ctx.handleEvents();
    },

    joystickFollows: false,
    /** The HUD's banners are shown (only in shots with setup.banners). */
    banners: true,
    /** Level-ups are picked off screen (true), or shown as in the game (false: the shot shows the cards). */
    autoCards: true,

    /** Picks a card like the test player and keeps going, without showing the level-up screen. */
    autoChoose(s) {
      if (!this.bot) this.bot = makeBot(F.botSkill, this.seed);
      for (let i = 0; i < 20 && s.status === 'levelUp'; i++) s.chooseCard(this.bot.choose(s));
      ctx.handleEvents();
      ctx.hud.iconsChanged();
    },

    /** A speech bubble with a given text on the lawyer nearest the player (the near-th nearest). */
    bubble(text, near = 0) {
      const s = ctx.game();
      if (!s) return;
      const list = [];
      for (let i = 0; i < s.enemies.n; i++) {
        const e = s.enemies.items[i];
        if (!e.active || e.leaving || e.type === 'boss') continue;
        const d = Math.hypot(e.x - s.player.x, e.y - s.player.y);
        if (d < 40 || d > 170) continue;
        list.push([d, e]);
      }
      list.sort((a, b) => a[0] - b[0]);
      const e = list[Math.min(near, list.length - 1)]?.[1];
      if (!e) return;
      const b = ctx.renderer.bubbles;
      if (b.length >= 3) b.shift();
      b.push({ e, uid: e.uid, text, t: 2.6 });
    },
  };

  // The HUD's banners only in the shots that ask for them (so the footage is not full of «Sky-synk på kartet»)
  const showBanner = ctx.hud.showBanner.bind(ctx.hud);
  // (and never the routine ones: Sky-synk, the energy drink hint, the phase names)
  const routine = [CONFIG.cloudSync.spawnText, ...CONFIG.phases.map((p) => p.name)];
  ctx.hud.showBanner = (...a) => {
    const text = String(a[0] ?? '');
    if (!text || (film.banners && !routine.includes(text) && !text.startsWith('Energidrikk på kartet'))) showBanner(...a);
  };

  // Every sound the game plays is noted (the recorder mixes them into the video), also with the sound off
  const play = ctx.sound.play.bind(ctx.sound);
  ctx.sound.play = (name) => {
    film.sounds.push(name);
    play(name);
  };

  // The leaderboard in film mode is made-up example data (never the real one, and never sent anywhere)
  const realFetch = window.fetch.bind(window);
  window.fetch = (url, opt) => {
    if (String(url).includes('api/leaderboard')) {
      const L = film.leaderboard;
      return Promise.resolve(new Response(JSON.stringify({ date: film.date, top: L.map((r, i) => ({ ...r, spot: i + 1 })), own: null, count: L.length + 17 }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    if (String(url).includes('api/')) return Promise.reject(new TypeError('film mode: no server calls'));
    return realFetch(url, opt);
  };

  // The joystick follows the bot's direction, so it looks like a thumb is steering
  const steer = film.steer.bind(film);
  film.steer = (s) => {
    const r = steer(s);
    film.lastDir = r;
    const j = ctx.input.joystick;
    if (film.joystickFollows && j.active) {
      const R = ctx.input.radius * 0.8;
      j.x += (j.x0 + r[0] * R - j.x) * 0.25;
      j.y += (j.y0 + r[1] * R - j.y) * 0.25;
    }
    return r;
  };

  return film;
}
