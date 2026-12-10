// @ts-check
// Entry point: ties together game, renderer, HUD, input, sound, settings, menus and leaderboard.
import { CONFIG, DT } from './config.js';
import { dateOslo, prettyDate, mmss, formatNumber } from './utils.js';
import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { Settings } from './settings.js';
import { fetchLeaderboard, submitScore, submitRun, fetchStats } from './leaderboard.js';
import { multiplier } from './score.js';
import { spawnEnemy, spawnRate, frustrationFactor } from './enemies.js';
import { icon, iconElement } from './icons.js';
import { xpNeeded } from './score.js';
import { MatrixIntro } from './matrixfx.js';
import { Jumpscare } from './jumpscare.js';
import { capViolations, weaponLevel } from './upgrades.js';
import { playBotRound, botReport, testSeed } from './bot.js';
import * as ui from './ui.js';

const { el } = ui;
const DEBUG = new URLSearchParams(location.search).has('debug');
/** Endringsprompt 11: film mode (?debug=film) for recording the intro video – debug only. */
const FILM = DEBUG && new URLSearchParams(location.search).get('debug') === 'film';
/** The film mode object (js/film.js) when FILM, otherwise null. @type {any} */
let film = null;

// ?utenGPU: all drawing happens on the CPU, as on an office PC without a graphics card (worst case for performance).
if (new URLSearchParams(location.search).has('utenGPU')) {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = /** @type {any} */ (function (type, options) {
    return type === '2d' ? original.call(this, type, { ...(options || {}), willReadFrequently: true }) : original.call(this, type, options);
  });
}
const NAME_KEY = 'hds_navn';
const CHARACTER_KEY = 'hds_karakter';
const VB = CONFIG.view.width, VH = CONFIG.view.height;

const settings = new Settings();
const sound = new Sound(settings);
const gameCanvas = /** @type {HTMLCanvasElement} */ (el('game'));
/** The HUD's container (js/hud.js makes its canvases inside it); hiding it hides the whole HUD. */
const hudCanvas = /** @type {HTMLElement} */ (el('hud'));
const renderer = new Renderer(gameCanvas, settings);
const hud = new Hud(hudCanvas);
const input = new Input(window);
/** The Matrix's introduction (shown over the game while it is paused). */
const matrixCanvas = /** @type {HTMLCanvasElement} */ (el('matrixFx'));
const matrixIntro = new MatrixIntro(matrixCanvas, renderer.spr, renderer.font);
/** Endringsprompt 9: the game-over jumpscare (Thomas), on its own canvas over the whole window. */
const jumpscareCanvas = /** @type {HTMLCanvasElement} */ (el('jumpscare'));
const jumpscare = new Jumpscare(jumpscareCanvas, renderer.font, sound);
/** Set when a debug tool (the stress test) ended the round: then there is no jumpscare. */
let toolEnded = false;
/** Set when The Matrix card was chosen: the animation plays before the game continues. */
let pendingMatrix = false;
/** The «Kode-regn» banner is only shown the first time in a shift. */
let rainShown = false;

/** @type {Game | null} */
let game = null;
/** 'start' | 'game' | 'pause' | 'levelUp' | 'package' | 'settings' | 'ending' | 'jumpscare' | 'gameOver' */
let mode = 'start';
/** Level-up: «B» was pressed, so the next number banishes a card instead of choosing it. */
let banishMode = false;
/** Where the settings were opened from (for «Tilbake» ("Back")). */
let settingsFrom = 'start';
let date = dateOslo();
let acc = 0;
let previous = 0;
/** Clock that only runs while the game is running – used for animations. */
let animTime = 0;
let cardsReady = 0;
let sent = false;
/** The last whole second the boss clock ticked on. */
let lastTick = -1;
/** Selected character (remembered locally for next time). */
let selectedCharacter = (() => {
  try {
    const i = Number(localStorage.getItem(CHARACTER_KEY));
    return i >= 0 && i < CONFIG.characters.length ? i : 0;
  } catch {
    return 0;
  }
})();

/** Endringsprompt 8: the chosen skin per character, remembered locally (skin 0 = standard the first time). */
const SKIN_KEY = 'hds_skins';
let selectedSkins = (() => {
  const out = CONFIG.characters.map(() => 0);
  try {
    const v = JSON.parse(localStorage.getItem(SKIN_KEY) || '[]');
    if (Array.isArray(v)) CONFIG.characters.forEach((k, i) => {
      const s = Number(v[i]);
      if (Number.isInteger(s) && s >= 0 && s < k.skins.length) out[i] = s;
    });
  } catch {
    /* ignore */
  }
  return out;
})();

/** Film mode never saves the skins it shows. */
let saveSkinsAllowed = true;
function saveSkins() {
  if (!saveSkinsAllowed) return;
  try {
    localStorage.setItem(SKIN_KEY, JSON.stringify(selectedSkins));
  } catch {
    /* ignore */
  }
}

function loadName() {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
}

// ---------- Screen size ----------

/**
 * Positions the game: everyone sees exactly 640 × 360 logical pixels of the map.
 * Scaling uses whole device pixels where possible (sharp, equally sized pixels), and the edges are filled with a frame.
 */
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const W = window.innerWidth, H = window.innerHeight;
  const spot = Math.min((W * dpr) / VB, (H * dpr) / VH);
  let k;
  const options = settings.v.gameSize;
  if (options === 'fit') {
    // Always a whole multiple of 640 × 360 in real pixels (sharp, equal pixels), unless the screen is smaller than that
    k = spot >= 1 ? Math.floor(spot) : spot;
  } else {
    k = Math.min(Number(options) * dpr, spot);
    if (k >= 1 && k < spot) k = Math.floor(k);
  }
  const wDev = Math.round(VB * k), hDev = Math.round(VH * k);
  const x = Math.round((W * dpr - wDev) / 2) / dpr, y = Math.round((H * dpr - hDev) / 2) / dpr;
  const w = wDev / dpr, h = hDev / dpr;
  gameCanvas.style.width = w + 'px';
  gameCanvas.style.height = h + 'px';
  gameCanvas.style.left = x + 'px';
  gameCanvas.style.top = y + 'px';
  // The Matrix's animation lies exactly over the game, with the same crisp scaling
  matrixCanvas.style.width = w + 'px';
  matrixCanvas.style.height = h + 'px';
  matrixCanvas.style.left = x + 'px';
  matrixCanvas.style.top = y + 'px';

  // UI size
  const v = settings.v.ui;
  const factor = v === 'auto' ? (h < 600 ? 1.25 : 1) : CONFIG.display.uiSizes[v];
  const base = 4 * Math.max(4, Math.round(4.5 * factor * Math.min(1.6, Math.max(0.8, H / 1080))));
  document.documentElement.style.setProperty('--ui', base + 'px');
  hud.fit(W, H, { x, y, w, h }, dpr, factor, settings.v.minimap);
  renderer.margin = hud.marginLogical;

  redrawWorld();

  const buttons = el('hudButtons');
  buttons.style.right = Math.max(8, W - (x + w) + 8) + 'px';
  buttons.style.bottom = Math.max(8, H - (y + h) + 8) + 'px';
}

// ---------- Flow between screens ----------

function toStart() {
  mode = 'start';
  game = null;
  input.active = false;
  date = dateOslo();
  el('shiftDate').textContent = prettyDate(date);
  ui.drawNoticeBoard();
  ui.showScreen('start');
  el('hudButtons').hidden = true;
  loadLeaderboard(el('startList'));
}

/** Character select is shown after «Start vakt» ("Start shift"). */
function showCharacterSelect() {
  mode = 'characterSelect';
  ui.showCharacterSelect(selectedCharacter, selectedSkins, {
    select: (i) => selectCharacter(i, false),
    skin: (delta, index) => changeSkin(delta, index),
  });
  ui.showScreen('characterSelect');
  /** @type {HTMLElement | null} */ (document.querySelectorAll('.character')[selectedCharacter])?.focus();
}

/** Selects character no. i (and starts the shift if start = true). The choice is remembered locally. */
function selectCharacter(i, start) {
  const before = selectedCharacter;
  selectedCharacter = (i + CONFIG.characters.length) % CONFIG.characters.length;
  if (selectedCharacter !== before) sound.play('click');
  ui.updateCharacterSelect(selectedCharacter, selectedSkins, 'character', settings.v.fewerFlashes);
  try {
    if (saveSkinsAllowed) localStorage.setItem(CHARACTER_KEY, String(selectedCharacter));
  } catch {
    /* ignore */
  }
  if (start) confirmCharacter();
}

/**
 * Endringsprompt 8: changes the marked character's skin – one step (delta ±1, in a ring: from the last back to
 * standard and the other way) or straight to skin no. index. Remembered per character.
 */
function changeSkin(delta, index) {
  const n = CONFIG.characters[selectedCharacter].skins.length;
  const before = selectedSkins[selectedCharacter];
  const after = index !== undefined ? Math.max(0, Math.min(n - 1, index)) : (before + delta + n) % n;
  if (after === before) return;
  selectedSkins[selectedCharacter] = after;
  saveSkins();
  sound.play('skin');
  const change = index !== undefined ? (after > before ? 'next' : 'prev') : delta > 0 ? 'next' : 'prev';
  ui.updateCharacterSelect(selectedCharacter, selectedSkins, change, settings.v.fewerFlashes);
}

/** «Start vakt» from the character select: a clearer sound, then the shift starts. */
function confirmCharacter() {
  sound.play('confirm');
  startShift();
}

/**
 * A new run seed («rundeseed», Endringsprompt 6) from the browser's crypto source. In debug mode «?debug&seed=…»
 * replays a round: the same run seed on the same day with the same choices gives the same round.
 */
function newRunSeed() {
  const forced = DEBUG ? new URLSearchParams(location.search).get('seed') : null;
  if (forced && /^[0-9a-f]{1,32}$/i.test(forced)) return forced.toLowerCase();
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  return a[0].toString(16).padStart(8, '0') + a[1].toString(16).padStart(8, '0');
}

function startShift() {
  // Today's date in Norwegian time seeds the structure of the shift (the same for everyone all day); the run seed
  // makes the rest of the round new every time (see the Game constructor).
  date = film ? film.date : dateOslo();
  // Finish the figures that are not made yet (normally already done while the start screen is shown).
  renderer.fig.makeSome(1e9);
  game = new Game(date, selectedCharacter, film ? film.seed : newRunSeed());
  // A replayed round (forced run seed) is for debugging only and is never submitted to the leaderboard
  if (DEBUG && (film || new URLSearchParams(location.search).get('seed'))) game.debug.used = true;
  // The skin is looks only: set after the game is made and never read by the game logic
  game.skin = selectedSkins[selectedCharacter] ?? 0;
  hud.portrait = renderer.fig.portrait(selectedCharacter, game.skin);
  hud.showFired('');
  hud.intro = null;
  lastTick = -1;
  rainShown = false;
  pendingMatrix = false;
  matrixCanvas.hidden = true;
  hudCanvas.style.visibility = '';
  toolEnded = false;
  acc = 0;
  sent = false;
  stress = null;
  input.reset();
  input.active = true;
  hud.iconsChanged();
  ui.showScreen('');
  el('hudButtons').hidden = !!film;
  mode = 'game';
  sound.play('click');
}

function pause() {
  if (mode !== 'game' || stress) return;
  mode = 'pause';
  input.active = false;
  if (game) ui.drawStatSheet(game, 'pauseStats');
  ui.showScreen('pause');
}

function resume() {
  if (mode !== 'pause') return;
  mode = 'game';
  acc = 0;
  input.reset();
  input.active = true;
  ui.showScreen('');
}

let showSettings = () => {};
function openSettings(from) {
  settingsFrom = from;
  mode = 'settings';
  showSettings();
  ui.showScreen('settings');
  /** @type {HTMLElement} */ (el('settingsBack')).focus();
}
function closeSettings() {
  mode = settingsFrom;
  ui.showScreen(settingsFrom);
}

function openLevelUp() {
  if (!game) return;
  mode = 'levelUp';
  input.active = false;
  banishMode = false;
  cardsReady = performance.now() + 350; // prevents picking a card by accident
  ui.showCards(game, chooseCard, { reroll, banish });
  ui.showScreen('levelUp');
  sound.play('level');
}

function chooseCard(i) {
  if (!game || mode !== 'levelUp' || performance.now() < cardsReady) return;
  if (banishMode) {
    banish(i);
    return;
  }
  game.chooseCard(i);
  handleEvents();
  if (pendingMatrix) {
    startMatrixIntro();
    return;
  }
  if (game.status === 'levelUp') {
    openLevelUp(); // several levels at once
    return;
  }
  backToGame();
}

/** The Matrix was chosen: the short animation plays while the game stays paused (the shift's clock does not run). */
function startMatrixIntro() {
  pendingMatrix = false;
  mode = 'matrixIntro';
  input.active = false;
  ui.showScreen('');
  matrixIntro.start(settings.fewerFlashes);
  matrixCanvas.hidden = false;
  sound.play('matrix');
}

/** The animation is over (or skipped with a click or a key): the game continues where it left off. */
function endMatrixIntro() {
  if (mode !== 'matrixIntro' || !game) return;
  matrixCanvas.hidden = true;
  if (game.status === 'levelUp') {
    openLevelUp();
    return;
  }
  backToGame();
}

/** «Nytt utvalg»: new cards (if there are rerolls left). */
function reroll() {
  if (!game || mode !== 'levelUp' || performance.now() < cardsReady) return;
  if (!game.reroll()) return;
  handleEvents();
  banishMode = false;
  ui.showCards(game, chooseCard, { reroll, banish });
}

/** «Fjern kortet»: card no. i is never offered again this shift. */
function banish(i) {
  if (!game || mode !== 'levelUp' || performance.now() < cardsReady) return;
  banishMode = false;
  if (!game.banish(i)) {
    ui.setBanishMode(false);
    return;
  }
  handleEvents();
  ui.showCards(game, chooseCard, { reroll, banish });
}

/** The supplier package: shows what was in it until the player continues. */
function openPackage() {
  if (!game || !game.packageCards) return;
  mode = 'package';
  input.active = false;
  cardsReady = performance.now() + 300;
  ui.showPackage(game, closePackage);
  ui.showScreen('package');
  sound.play('bonus');
}

function closePackage() {
  if (!game || mode !== 'package' || performance.now() < cardsReady) return;
  game.closePackage();
  handleEvents();
  if (game.status === 'levelUp') {
    openLevelUp();
    return;
  }
  backToGame();
}

function backToGame() {
  mode = 'game';
  acc = 0;
  input.reset();
  input.active = true;
  ui.showScreen('');
}

/**
 * Endringsprompt 9: the shift was lost (energy gone, or a boss's countdown ran out). The round is already over and
 * frozen (status 'done': no more ticks, so score, time and statistics are locked as they are now), and the result is
 * checked against this snapshot when the end screen opens. The HUD goes away, Thomas jumps at the screen (or, with the
 * «Jumpscare» setting off, straight to the black screen), and only then comes the end screen.
 */
function startJumpscare() {
  if (!game) return;
  mode = 'jumpscare';
  lockedResult = { score: game.score, time: game.time, helped: game.helped };
  hudCanvas.style.visibility = 'hidden';
  el('hudButtons').hidden = true;
  const firedBy = game.fired ? game.fired.type : '';
  jumpscare.start({ jump: settings.v.jumpscare, reduced: settings.v.fewerFlashes, shake: settings.v.shake, firedBy }, showEnd);
}
/** The result as it was when the round ended (debug check that nothing changed it during the jumpscare). */
let lockedResult = /** @type {{score: number, time: number, helped: number} | null} */ (null);

/** The shift is over: show the end screen with stats and leaderboard. */
function showEnd() {
  if (!game) return;
  if (lockedResult && (lockedResult.score !== game.score || lockedResult.time !== game.time || lockedResult.helped !== game.helped)) {
    console.error('[jumpscare] resultatet endret seg etter at runden var over', lockedResult, game.score, game.time);
  }
  lockedResult = null;
  hudCanvas.style.visibility = '';
  mode = 'gameOver';
  input.active = false;
  el('hudButtons').hidden = true;
  // Saving only happens now – never during play.
  if (!game.debug.used) ui.saveCombinations(game.stat.combinations);
  sendRunStatistics(game);
  const k = CONFIG.characters[game.character];
  const sp = /** @type {HTMLCanvasElement} */ (el('endPortrait'));
  const spc = /** @type {CanvasRenderingContext2D} */ (sp.getContext('2d'));
  spc.clearRect(0, 0, 64, 64);
  spc.drawImage(renderer.fig.portrait(game.character, game.skin), 0, 0);
  ui.crisp(sp, 128);
  el('endCharacter').textContent = `${k.name} – ${k.title}`;
  // Fired: a different headline, and which boss was one too many
  el('endTitle').textContent = game.fired ? 'Du har fått sparken!' : 'Vakta er over';
  el('endFired').hidden = !game.fired;
  if (game.fired) el('endFired').textContent = `${game.fired.name} fikk deg sparket ved ${mmss(game.fired.time)}`;
  el('endScore').textContent = formatNumber(game.score);
  el('endTime').textContent = mmss(game.time);
  hud.showFired('');
  ui.drawStats(game);
  ui.drawBosses(game, renderer.fig);
  const name = /** @type {HTMLInputElement} */ (el('name'));
  name.value = loadName();
  name.maxLength = CONFIG.leaderboard.maxName;
  const canSend = !game.debug.used;
  el('nameForm').hidden = !canSend;
  /** @type {HTMLButtonElement} */ (el('submitButton')).disabled = false;
  el('submitStatus').textContent = canSend ? '' : 'Debug-runder sendes ikke inn til topplisten.';
  ui.showScreen('gameOver');
  loadLeaderboard(el('endList'));
}

/**
 * Endringsprompt 13: every finished run goes to the anonymous statistics, with or without a name – but never a run in
 * debug mode (debug tools, the stress test, the in-game bot, a replayed seed). Sent once per run; failures are ignored.
 * @param {Game} s
 */
function sendRunStatistics(s) {
  if (DEBUG || s.debug.used || s.statisticsSent) return;
  s.statisticsSent = true;
  submitRun({
    date: s.date, character: CONFIG.characters[s.character].id, skin: s.skin, time: Math.round(s.time), score: s.score, helped: s.helped,
    weapons: s.player.weapons.map((w) => ({ id: w.id, level: weaponLevel(w), evo: !!w.evo })),
    passives: s.player.passives.map((p) => ({ id: p.id, level: p.level })),
    combos: [...new Set(s.stat.combinations)],
  }).catch(() => {});
}

async function loadLeaderboard(holder) {
  const name = loadName();
  try {
    ui.drawLeaderboard(holder, await fetchLeaderboard(dateOslo(), name), name);
  } catch {
    ui.drawLeaderboard(holder, null, name);
  }
}

async function submit(e) {
  e.preventDefault();
  if (!game || sent || game.debug.used) return;
  const field = /** @type {HTMLInputElement} */ (el('name'));
  const name = field.value.trim().slice(0, CONFIG.leaderboard.maxName);
  if (!name) {
    el('submitStatus').textContent = 'Skriv inn navnet ditt først.';
    field.focus();
    return;
  }
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* ignore */
  }
  const button = /** @type {HTMLButtonElement} */ (el('submitButton'));
  button.disabled = true;
  el('submitStatus').textContent = 'Sender …';
  try {
    const response = await submitScore({
      name, date: game.date, character: CONFIG.characters[game.character].id, score: game.score, time: Math.round(game.time), helped: game.helped,
      maxMult: CONFIG.multiplier.start + game.stat.maxMultStep * CONFIG.multiplier.step,
      fired: !!game.fired,
      seed: game.runSeed,
      skin: game.skin,
    });
    sent = true;
    el('submitStatus').textContent = response.improved
      ? `Registrert! Du ligger på ${response.spot}. plass i dag.`
      : `Du har en bedre runde fra før i dag (${response.spot}. plass). Den står fortsatt.`;
    loadLeaderboard(el('endList'));
  } catch (error) {
    button.disabled = false;
    el('submitStatus').textContent = error instanceof TypeError || /** @type {any} */ (error)?.name === 'AbortError'
      ? 'Topplisten er utilgjengelig akkurat nå. Prøv igjen om litt.'
      : String(/** @type {any} */ (error)?.message || 'Noe gikk galt. Prøv igjen.');
  }
}

// ---------- Intro video «Slik spiller du» (Endringsprompt 11) ----------

/** When the intro video started (a tap skips it only after CONFIG.intro.tapSkipAfter). */
let introStarted = 0;

/** The video follows the game's sound settings (off by default: the video works without sound, with all text on screen). */
function introVolume() {
  const v = /** @type {HTMLVideoElement} */ (el('introPlayer'));
  v.muted = settings.v.mute;
  v.volume = Math.max(0, Math.min(1, settings.v.volume));
  el('introSound').textContent = settings.v.mute ? 'Lyd av' : 'Lyd på';
}

/** Plays the intro video over the whole window. The file is only loaded now, so the game itself starts fast. */
function showIntro() {
  if (mode !== 'start' && mode !== 'introAsk') return;
  mode = 'intro';
  ui.showScreen('');
  const v = /** @type {HTMLVideoElement} */ (el('introPlayer'));
  el('introError').hidden = true;
  if (!v.getAttribute('src')) v.src = CONFIG.intro.file;
  v.currentTime = 0;
  introVolume();
  el('introVideo').hidden = false;
  introStarted = performance.now();
  v.play().catch(() => {
    // the browser would not start it with sound: try once more without
    v.muted = true;
    v.play().catch(() => {
      el('introError').hidden = false;
    });
  });
  /** @type {HTMLElement} */ (el('introSkip')).focus();
}

function closeIntro() {
  if (mode !== 'intro') return;
  const v = /** @type {HTMLVideoElement} */ (el('introPlayer'));
  v.pause();
  el('introVideo').hidden = true;
  toStart();
}

/** The first-time question: the answer is remembered locally, so it is only asked once. */
function answerIntro(watch) {
  try {
    localStorage.setItem(CONFIG.intro.askKey, watch ? 'sett' : 'hoppet');
  } catch {
    /* ignore */
  }
  if (watch) showIntro();
  else toStart();
}

function askIntroFirstTime() {
  let asked = true;
  try {
    asked = !!localStorage.getItem(CONFIG.intro.askKey);
  } catch {
    /* no storage: do not nag */
  }
  if (asked || DEBUG) return;
  mode = 'introAsk';
  ui.showScreen('introAsk');
  /** @type {HTMLElement} */ (el('introYes')).focus();
}

// ---------- Events from the game → sound and HUD ----------

function handleEvents() {
  if (!game) return;
  const h = game.events;
  for (let i = 0; i < h.length; i++) {
    const name = h[i];
    switch (name) {
      case 'ticket': sound.play('ticket'); break;
      case 'happy': sound.play('happy'); break;
      case 'hit':
        sound.play('hit');
        renderer.shake = 0.2;
        break;
      case 'dodge': sound.play('tell'); break;
      case 'multUp': sound.play('multUp'); hud.multEffect(1); break;
      case 'multDown': sound.play('multDown'); hud.multEffect(-1); break;
      case 'phase': hud.showBanner(game.phaseName); break;
      case 'tell': sound.play('tell'); break;
      case 'jam': sound.play('jam'); hud.showBanner('Papirstopp! Nå tar den dobbelt så mye hjelp', 'gold', 2200); break;
      case 'johanPhase2': hud.showBanner(CONFIG.bosses.johan.phaseText, 'boss', 2600); break;
      // Endringsprompt 9: losing (fired or out of energy) now ends with the jumpscare and «DU HAR FÅTT SPARKEN» (see
      // startJumpscare); the old frozen «DU HAR FÅTT SPARKEN!» text is gone. The old sounds only play with it turned off.
      case 'fired': if (!settings.v.jumpscare) sound.play('fired'); break;
      case 'urgentSpawned': hud.showBanner('Hastesak! Ta igjen den gylne advokaten', 'gold'); break;
      case 'urgentHappy': sound.play('bonus'); break;
      case 'ring': hud.showBanner('De omringer deg – finn åpningen!'); break;
      case 'drink': sound.play('drink'); hud.showBanner('Sukkerkick!', 'gold', 1500); break;
      case 'drinkSpawned': if (game.stat.drinks === 0 && game.time < 60) hud.showBanner('Energidrikk på kartet – følg den grønne pilen!', 'gold', 3500); break;
      case 'newPcFx': sound.play('newPcFx'); hud.showBanner('Ny PC! Alle på skjermen er fornøyde', 'gold'); break;
      case 'upgraded': hud.iconsChanged(); break;
      case 'reroll': case 'banish': sound.play('click'); break;
      case 'revive': sound.play('bonus'); hud.showBanner('Sikkerhetskopi gjenopprettet!', 'gold', 2600); break;
      case 'packageDropped': hud.showBanner('Pakke fra leverandøren! Hent den', 'gold', 3000); break;
      // Endringsprompt 4
      case 'pok': sound.play('pok'); break;
      case 'cookie': sound.play('cookie'); break;
      case 'friendHappy': sound.play('bonus'); break;
      case 'baited': sound.play('hit'); hud.showBanner('Lokkemat! Det var svindel', 'boss', 1800); break;
      case 'hooked': hud.showBanner('Du klikket på lenken!', 'boss', 1400); break;
      case 'codeRain':
        if (!rainShown) {
          rainShown = true;
          hud.showBanner('Kode-regn: bullet time!', 'gold', 2200);
        }
        break;
      case 'matrix': pendingMatrix = true; break;
      // Endringsprompt 5
      case 'cloudSpawned': if (game.stat.cloudSyncs === 0) hud.showBanner(CONFIG.cloudSync.spawnText, 'gold', 3500); break;
      case 'cloudSync': sound.play('cloudSync'); hud.showBanner(CONFIG.cloudSync.pickText, 'gold', 2200); break;
      case 'done': if (!settings.v.jumpscare && !game.fired) sound.play('done'); break;
      // Endringsprompt 13: all three Martins helped in time
      case 'martinCombo': sound.play('bonus'); hud.showBanner(CONFIG.colleagues.groups.martins.comboText, 'gold', 2600); break;
      default:
        if (name.startsWith('boss:')) {
          // Each boss gets its own introduction (Johan a bigger one, with the portrait and a darker screen)
          const type = name.slice(5);
          const k = CONFIG.bosses[type];
          sound.play(/** @type {any} */ (type));
          if (type === 'johan') hud.showIntro(renderer.fig.johanPortrait(), k.title, k.line);
          else hud.showBanner(k.intro, 'boss', 4200, k.line);
        } else if (name.startsWith('bossSoon:')) {
          const k = CONFIG.bosses[name.slice(9)];
          sound.play('tell');
          hud.showBanner(`${k.name} kommer om ${CONFIG.bosses.warnBefore} sekunder`, 'boss', 3000);
        } else if (name.startsWith('bossHappy:')) {
          const type = name.slice(10);
          sound.play('bonus');
          hud.showBanner(type === 'johan' ? 'Du hjalp Johan! Den største bossbonusen i spillet' : `${CONFIG.bosses[type].name} er fornøyd!`, 'gold', 3200);
        } else if (name.startsWith('combination:')) {
          const id = name.slice(12);
          sound.play('bonus');
          hud.showBanner(`Kombinasjon: ${CONFIG.weapons[id].combination.name}!`, 'gold', 3500);
        } else if (name.startsWith('captureStart:')) {
          // A capture-point event: the banner, a short sound, and the countdown box in the HUD (see hud.js)
          const k = /** @type {any} */ (CONFIG.capture.defs)[name.slice(13)];
          sound.play('capture');
          hud.showBanner(k.banner, 'gold', 3500, k.name);
        } else if (name.startsWith('captureDone:')) {
          const k = /** @type {any} */ (CONFIG.capture.defs)[name.slice(12)];
          sound.play('bonus');
          hud.showBanner(k.reward, 'gold', 3000, CONFIG.capture.levelText);
          hud.iconsChanged();
        } else if (name.startsWith('captureMissed:')) {
          hud.showBanner(CONFIG.capture.missedText, '', 2400, /** @type {any} */ (CONFIG.capture.defs)[name.slice(14)].name);
        } else if (name.startsWith('event:')) {
          // Lunch rush, partner meeting, coffee break … (see CONFIG.events)
          const id = name.slice(6);
          const k = CONFIG.events.defs[id];
          sound.play(id === 'serverCrash' || id === 'partnerMeeting' ? 'boss' : 'tell');
          hud.showBanner(k.name, id === 'serverCrash' || id === 'partnerMeeting' ? 'boss' : id === 'coffeeBreak' || id === 'freeLunch' ? 'gold' : '', 3200, k.text);
        }
    }
  }
  h.length = 0;
}

// ---------- Main loop ----------

/** Performance measurement (shown in debug mode and used by automatic quality). */
const perf = {
  fps: 60, minFps: 60, avgFps: 60, msUpdate: 0, msDraw: 0,
  frames: 0, time: 0, sumDt: 0, dtCount: 0, fpsWindow: /** @type {number[]} */ ([]),
  slowTime: 0, goodTime: 0, smoothMs: 1000 / 60,
};
/** The names of the quality steps (debug overlay). */
const QUALITY_NAMES = ['full', 'middels', 'lav', 'lav, 30 FPS'];
/** The last quality step: «lav» with the world drawn at CONFIG.quality.halfRateFps. */
const LAST_QUALITY = 3;
/**
 * Drawing is skipped when the picture cannot have changed (pause, level-up, package, settings, end screen: the
 * animation clock stands still there). worldDirty asks for one new picture; drawnMode is the mode the last one was
 * drawn in; sinceDraw is the time since it (for the modes and quality steps that draw at a lower rate).
 */
let worldDirty = true;
let drawnMode = '';
let sinceDraw = 0;
function redrawWorld() {
  worldDirty = true;
}

/** The browser's frame loop. In film mode with the manual clock, film.frame() drives frame() instead (one per video frame). */
function onFrame(ms) {
  if (!film || !film.manual) frame(ms);
  requestAnimationFrame(onFrame);
}

/** One frame: the game logic on its fixed time step, then drawing. */
function frame(ms) {
  const now = ms / 1000;
  const dt = Math.min(0.25, Math.max(0, now - previous));
  previous = now;
  const t0 = performance.now();

  if (mode === 'game' && game) {
    // Game logic runs on a fixed time step (60 per second), independent of the screen's frame rate.
    acc += dt;
    let step = 0;
    while (acc >= DT && step < CONFIG.maxTicksPerFrame) {
      let [ix, iy] = input.direction();
      if (stress) [ix, iy] = stressInput();
      // Film mode: the test player steers (with «regi»), unless a key is held
      else if (film && film.steering && ix === 0 && iy === 0) [ix, iy] = film.steer(game);
      game.tick(ix, iy);
      acc -= DT;
      step++;
      handleEvents();
      if (game.status !== 'running') {
        acc = 0;
        break;
      }
    }
    // Slow machine: don't try to catch up on everything (avoids the game bogging down more and more).
    if (step === CONFIG.maxTicksPerFrame) acc = 0;
    animTime += dt;
    if (stress) stressTick(dt);
    if (game.status === 'levelUp') {
      if (stress) game.chooseCard(0);
      // film mode: a level-up the shot is not about is chosen off screen by the test player
      else if (film && film.autoCards) film.autoChoose(game);
      else openLevelUp();
    } else if (game.status === 'package') {
      if (stress || (film && film.autoCards)) game.closePackage();
      else openPackage();
    } else if (game.status === 'done') {
      input.active = false;
      if (toolEnded) {
        // the stress test ended the round: no jumpscare, just the end screen as before
        mode = 'ending';
        setTimeout(showEnd, 900);
      } else startJumpscare();
    }
    // The boss clock ticks audibly in the last seconds
    const boss = game.boss && game.boss.active ? game.boss : null;
    if (boss && mode === 'game' && boss.timer <= CONFIG.bosses.warnRed) {
      const sec = Math.ceil(boss.timer);
      if (sec !== lastTick) {
        lastTick = sec;
        sound.play('tick');
      }
    }
  } else if (mode === 'start') {
    animTime += dt;
  } else if (mode === 'matrixIntro') {
    matrixIntro.draw(dt);
    if (matrixIntro.done) endMatrixIntro();
  } else if (mode === 'jumpscare') {
    jumpscare.update(dt);
  }
  const t1 = performance.now();

  // The world: every frame while the game runs (every second frame at the last quality step), at a low rate on the
  // start screen, and otherwise only when something asked for a new picture. Film mode always draws.
  const live = mode === 'game' || mode === 'start';
  sinceDraw = live ? sinceDraw + dt : 0;
  const rate = mode === 'start' ? CONFIG.display.startPanFps : renderer.quality >= LAST_QUALITY ? CONFIG.quality.halfRateFps : 0;
  // (a quarter of a 60 Hz frame of slack, so a rate that is an even fraction of the screen's is hit exactly)
  const due = !rate || sinceDraw >= 1 / rate - 0.004;
  const drawn = !!film || worldDirty || mode !== drawnMode || (live && due);
  if (drawn) {
    renderer.draw(mode === 'start' ? null : game, animTime, mode === 'game' ? sinceDraw : 0);
    worldDirty = false;
    drawnMode = mode;
    sinceDraw = 0;
  }
  hud.update(mode === 'start' || mode === 'gameOver' ? null : game, settings, input.joystick);
  const t2 = performance.now();

  measurePerf(dt, t1 - t0, t2 - t1, drawn);
  if (stress) {
    // the stress test's frame time: logic + drawing for this frame (not the time waiting for the screen)
    const ms = t2 - t0;
    stress.sumMs += ms;
    stress.msFrames++;
    if (ms > stress.maxMs) stress.maxMs = ms;
    if (ms > 1000 / 60) stress.slowFrames++;
  }
}

/** Keeps track of FPS and adjusts quality automatically (visual only – never the game logic). */
function measurePerf(dt, msUpdate, msDraw, drawn) {
  const y = perf;
  y.frames++;
  y.time += dt;
  y.msUpdate = y.msUpdate * 0.95 + msUpdate * 0.05;
  // (only frames that drew the world count, so skipped frames do not make drawing look cheaper than it is)
  if (drawn) y.msDraw = y.msDraw * 0.95 + msDraw * 0.05;
  if (y.time >= 0.5) {
    y.fps = Math.round(y.frames / y.time);
    y.fpsWindow.push(y.fps);
    if (y.fpsWindow.length > 20) y.fpsWindow.shift();
    y.minFps = Math.min(...y.fpsWindow);
    y.avgFps = Math.round(y.fpsWindow.reduce((a, b) => a + b, 0) / y.fpsWindow.length);
    y.frames = 0;
    y.time = 0;
    if (DEBUG) showDebug();
  }
  // Film mode records in full quality (its manual clock is not the screen's frame rate)
  if (mode !== 'game' || document.hidden || film) return;
  const K = CONFIG.quality;
  // Judge a smoothed frame time: the raw time of a healthy 60 Hz frame (16.7 ms) varies by a millisecond or two, and
  // a single hitch says nothing about the machine.
  y.smoothMs += (dt * 1000 - y.smoothMs) * K.smoothing;
  if (y.smoothMs > K.limitMs) {
    y.slowTime += dt;
    y.goodTime = 0;
  } else {
    y.goodTime += dt;
    y.slowTime = Math.max(0, y.slowTime - dt * 0.5);
  }
  if (y.slowTime > K.downAfter && renderer.quality < LAST_QUALITY) {
    renderer.quality++;
    y.slowTime = 0;
  } else if (y.goodTime > (renderer.quality >= LAST_QUALITY ? K.upAfterHalfRate : K.upAfter) && renderer.quality > 0) {
    renderer.quality--;
    y.goodTime = 0;
  }
}

// ---------- Buttons and keys ----------

function updateSoundButtons() {
  const on = sound.on;
  const button = el('soundButton');
  button.replaceChildren(iconElement(on ? 'soundOn' : 'soundOff'));
  el('startSound').textContent = `Lyd er ${on ? 'på' : 'av'}`;
  el('pauseSound').textContent = `Lyd er ${on ? 'på' : 'av'}`;
}
function swapSound() {
  settings.set('mute', !settings.v.mute);
  if (sound.on) sound.play('test');
}

el('pauseButton').replaceChildren(iconElement('pause'));
const logo = /** @type {HTMLCanvasElement} */ (el('logo'));
/** @type {CanvasRenderingContext2D} */ (logo.getContext('2d')).drawImage(icon('powerCycle'), 0, 0);

el('startButton').addEventListener('click', showCharacterSelect);
el('introButton').addEventListener('click', () => showIntro());
el('introYes').addEventListener('click', () => answerIntro(true));
el('introNo').addEventListener('click', () => answerIntro(false));
el('introSkip').addEventListener('click', closeIntro);
el('introSound').addEventListener('click', () => {
  swapSound();
  introVolume();
});
el('introPlayer').addEventListener('pointerdown', (e) => {
  // a tap or click on the video skips it (not in the first moment, so the tap that started it does not end it)
  e.preventDefault();
  if (performance.now() - introStarted > CONFIG.intro.tapSkipAfter * 1000) closeIntro();
});
el('introPlayer').addEventListener('ended', closeIntro);
el('introPlayer').addEventListener('error', () => {
  el('introError').hidden = false;
});
el('characterStart').addEventListener('click', () => confirmCharacter());
el('characterBack').addEventListener('click', toStart);
el('newShiftButton').addEventListener('click', startShift);
el('toStartButton').addEventListener('click', toStart);
el('pauseButton').addEventListener('click', pause);
el('resumeButton').addEventListener('click', resume);
el('quitButton').addEventListener('click', () => {
  if (!game) return;
  game.status = 'done';
  showEnd();
});
el('soundButton').addEventListener('click', swapSound);
el('startSound').addEventListener('click', swapSound);
el('pauseSound').addEventListener('click', swapSound);
el('startSettings').addEventListener('click', () => openSettings('start'));

// Endringsprompt 13: the anonymous statistics page, «I dag» / «Totalt»
let statsPeriod = /** @type {'today'|'all'} */ ('today');
let statsRequest = 0;
async function showStatistics(period = statsPeriod) {
  statsPeriod = period;
  mode = 'statistics';
  ui.showScreen('statistics');
  for (const [id, p] of [['statsToday', 'today'], ['statsAll', 'all']]) {
    el(id).classList.toggle('on', p === period);
    el(id).setAttribute('aria-checked', String(p === period));
  }
  const body = el('statsBody');
  const req = ++statsRequest;
  ui.drawStatistics(body, 'loading');
  let data = null;
  try {
    data = await fetchStats(period);
  } catch {
    /* the page shows a friendly message instead */
  }
  // a newer request (the other tab) or leaving the page wins
  if (req === statsRequest && mode === 'statistics') ui.drawStatistics(body, data);
}
function closeStatistics() {
  statsRequest++;
  toStart();
  /** @type {HTMLElement} */ (el('startStats')).focus();
}
el('startStats').addEventListener('click', () => showStatistics());
el('statsToday').addEventListener('click', () => showStatistics('today'));
el('statsAll').addEventListener('click', () => showStatistics('all'));
el('statsBack').addEventListener('click', closeStatistics);
el('pauseSettings').addEventListener('click', () => openSettings('pause'));
el('settingsBack').addEventListener('click', closeSettings);
el('nameForm').addEventListener('submit', submit);

const isFullscreen = () => !!document.fullscreenElement;
showSettings = ui.bindSettings(settings, {
  testSound: () => {
    sound.start();
    sound.play('test');
  },
  fullscreen: (on) => {
    try {
      if (on && !isFullscreen()) document.documentElement.requestFullscreen?.().catch(() => {});
      else if (!on && isFullscreen()) document.exitFullscreen?.().catch(() => {});
    } catch {
      /* fullscreen is not supported */
    }
  },
  isFullscreen,
});

settings.onChange((v, changed) => {
  updateSoundButtons();
  if (changed === '*' || changed === 'gameSize' || changed === 'ui' || changed === 'minimap') fit();
  // a setting can change the picture while the game is paused (reduced flashing, the frustration bars …)
  redrawWorld();
});

matrixCanvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  endMatrixIntro();
});
// The jumpscare: a click or tap skips the jump (after 0.5 s) or leaves the text (after 2 s)
jumpscareCanvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  jumpscare.input();
});

window.addEventListener('keydown', (e) => {
  // The intro video: Esc skips it (the buttons work with Enter/Space as usual)
  if (mode === 'intro') {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeIntro();
    }
    return;
  }
  if (mode === 'introAsk') {
    if (e.code === 'Escape') answerIntro(false);
    return;
  }
  if (mode === 'jumpscare') {
    e.preventDefault();
    if (!e.repeat) jumpscare.input();
    return;
  }
  if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
  if (mode === 'matrixIntro') {
    // any key skips The Matrix's animation
    e.preventDefault();
    endMatrixIntro();
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (mode === 'game') pause();
    else if (mode === 'pause') resume();
    else if (mode === 'settings' && e.code === 'Escape') closeSettings();
    else if (mode === 'statistics' && e.code === 'Escape') closeStatistics();
  } else if (mode === 'levelUp' && /^(Digit|Numpad)[1-4]$/.test(e.code)) {
    chooseCard(Number(e.code.slice(-1)) - 1);
  } else if (mode === 'levelUp' && e.code === 'KeyR') {
    reroll();
  } else if (mode === 'levelUp' && e.code === 'KeyB') {
    if (game && game.banishes > 0) {
      banishMode = !banishMode;
      ui.setBanishMode(banishMode);
    }
  } else if (mode === 'package' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) {
    e.preventDefault();
    closePackage();
  } else if (mode === 'characterSelect') {
    // Endringsprompt 8: ← → / 1–4 pick the character, ↑ ↓ / Q E change the skin, Enter or Space starts
    const focusCard = () => /** @type {HTMLElement | null} */ (document.querySelectorAll('.character')[selectedCharacter])?.focus();
    if (/^(Digit|Numpad)[1-4]$/.test(e.code)) { selectCharacter(Number(e.code.slice(-1)) - 1, false); focusCard(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); selectCharacter(selectedCharacter + 1, false); focusCard(); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); selectCharacter(selectedCharacter - 1, false); focusCard(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyE' || e.code === 'KeyS') { e.preventDefault(); changeSkin(1); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyQ' || e.code === 'KeyW') { e.preventDefault(); changeSkin(-1); }
    else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); confirmCharacter(); }
    else if (e.code === 'Escape') toStart();
  } else if (e.code === 'Enter' && !e.repeat && mode === 'start' && document.activeElement === document.body) {
    showCharacterSelect();
  }
});

// Pause automatically when the tab or window loses focus (also when fullscreen is exited with Esc). Not in film mode,
// where the recorder drives the game in a window that never has focus.
window.addEventListener('blur', () => {
  if (!film) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !film) pause();
});
document.addEventListener('fullscreenchange', () => {
  if (!isFullscreen() && !film) pause();
  setTimeout(fit, 50);
});
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 100));
gameCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Debug mode (?debug) ----------

/**
 * Stress test: minute 15, a build with combinations, max lawyers, without being able to die.
 * sumMs/maxMs = the time per frame spent on logic + drawing (average and worst single frame), slowFrames = frames
 * over 16.7 ms (a visible hitch).
 */
let stress = /** @type {null | {name: string, duration: number, time: number, frames: number, minFps: number, sumFps: number, measurements: number, heapStart: number, heapMax: number, heapEnd: number, sumMs: number, maxMs: number, msFrames: number, slowFrames: number, log: string[]}} */ (null);
const heap = () => (/** @type {any} */ (performance).memory ? /** @type {any} */ (performance).memory.usedJSHeapSize / 1048576 : -1);

/**
 * The stress test scenarios (Endringsprompt 6, section 7): every combination (four at a time, the slots are four),
 * The Matrix, each boss, and a capture-point event with the office events on top. «main» is the original 5-minute test.
 * @type {Record<string, {text: string, combos?: string[], matrix?: boolean, boss?: string, event?: boolean}>}
 */
const STRESS = {
  main: { text: 'Tofaktor, Kontorprinteren, Ping of Death, The Matrix + Anonymous', combos: ['password', 'toner', 'pingpong'], matrix: true, boss: 'frida' },
  kombo1: { text: 'Full omstart, Kontorprinteren, Tofaktor, Kabelkaos', combos: ['powerCycle', 'toner', 'password', 'hdmi'] },
  kombo2: { text: 'Domene-admin, Musematta, Ctrl+Alt+Del, Tvungen oppdatering', combos: ['remote', 'mouse', 'ctrlz', 'beam'] },
  kombo3: { text: 'Allmøte på Teams, Himmelsk serviceavtale, Hjemmekontor, Ping of Death', combos: ['teams', 'angel', 'headset', 'pingpong'] },
  kombo4: { text: 'Neste generasjons brannmur, Allmøte, Tofaktor, Musematta', combos: ['bodyguard', 'teams', 'password', 'mouse'] },
  boss1: { text: 'Nørdic-konsulenten', combos: ['password', 'toner', 'pingpong'], matrix: true, boss: 'nordic' },
  boss2: { text: 'Multifunksjonsmonsteret', combos: ['password', 'toner', 'pingpong'], matrix: true, boss: 'printerBoss' },
  boss3: { text: 'Anonymous og venninnene', combos: ['password', 'toner', 'pingpong'], matrix: true, boss: 'frida' },
  boss4: { text: 'Johan', combos: ['password', 'toner', 'pingpong'], matrix: true, boss: 'johan' },
  hendelse: { text: 'Snacks på Jacobs + lunsjrush + partnermøte', combos: ['teams', 'angel', 'mouse', 'pingpong'], event: true },
};
/** The scenarios of «Stresstest-serie», each for «seriesSeconds». */
const STRESS_SERIES = ['kombo1', 'kombo2', 'kombo3', 'kombo4', 'main', 'boss1', 'boss2', 'boss3', 'boss4', 'hendelse'];
/** @type {string[]} */
let stressQueue = [];
/** @type {string[]} */
const stressResults = [];

function startStressTest(name = 'main', duration = 300) {
  const sc = STRESS[name];
  startShift();
  if (!game) return;
  const s = game;
  s.debugSkip(15 * 60 - 1);
  // The heaviest weapons as combinations: chains, many projectiles, the bouncing balls of Ping of Death (12 at
  // once), and The Matrix (mini printers, firewalls and the code rain with bullet time)
  s.debugMaxBuild(sc.combos ?? [], true);
  if (sc.matrix) s.debugMatrixBuild();
  s.debug.immortal = true;
  if (sc.boss) {
    // The boss is out during the whole test (with immortality its countdown starts over instead of firing the player)
    s.debugBoss(sc.boss);
    if (s.boss) s.boss.hp = s.boss.maxHp = 1e12;
  }
  if (sc.event) {
    s.debugCapture('snacks');
    s.debugFireEvent('lunchRush');
    s.debugFireEvent('partnerMeeting');
  }
  hud.iconsChanged();
  handleEvents();
  pendingMatrix = false;
  stress = { name, duration, time: 0, frames: 0, minFps: 999, sumFps: 0, measurements: 0, heapStart: heap(), heapMax: heap(), heapEnd: 0, sumMs: 0, maxMs: 0, msFrames: 0, slowFrames: 0, log: [] };
  console.log(`[stresstest] start «${name}»: minutt 15, ${sc.text}, maks advokater, ${duration} s`);
}

/** «Stresstest-serie»: every scenario one after the other (about 10 minutes), then a summary in the console. */
let inSeries = false;
function startStressSeries() {
  stressResults.length = 0;
  stressQueue = STRESS_SERIES.slice();
  inSeries = true;
  nextInSeries();
}
function nextInSeries() {
  const name = stressQueue.shift();
  if (!name) {
    inSeries = false;
    console.log('[stresstest] SERIE FERDIG\n' + stressResults.join('\n'));
    /** @type {any} */ (window).stressSeries = stressResults.slice();
    return;
  }
  startStressTest(name, name === 'main' ? 300 : 60);
}

/**
 * «Bot-test» in ?debug (Endringsprompt 6): the automatic test player plays CONFIG.botTest.browserRounds rounds in the
 * page with no drawing (one round at a time, so the page stays responsive), then the report is printed to the console
 * and shown in the overlay. For 100+ rounds, use «node tools/bot-test.js» (much faster).
 */
let botTestText = '';
async function runBotTestInPage() {
  const n = CONFIG.botTest.browserRounds, rounds = [];
  for (let i = 0; i < n; i++) {
    botTestText = `Bot-test: runde ${i + 1} av ${n} …`;
    await new Promise((r) => setTimeout(r, 0));
    rounds.push(playBotRound({ date: dateOslo(), character: i % CONFIG.characters.length, runSeed: testSeed(i), skill: 0.9 }));
  }
  botTestText = botReport(rounds, 'Bot-test i nettleseren (god spiller)');
  console.log(botTestText);
}

/** The weapons each character builds toward in the boss test (starting weapon first). */
const TEST_PLANS = [['powerCycle', 'mouse', 'toner', 'remote'], ['toner', 'powerCycle', 'hdmi', 'remote'], ['hdmi', 'powerCycle', 'mouse', 'teams'], ['mouse', 'powerCycle', 'ctrlz', 'beam']];

/** ?debug=boss1 … boss4: jumps straight to that boss with a reasonable build for the time. */
function startBossTest(n) {
  startShift();
  if (!game) return;
  game.debugBossTest(n, TEST_PLANS[game.character]);
  hud.iconsChanged();
  console.log(`[bosstest] boss ${n}: ${game.player.weapons.map((w) => w.id + (w.evo ? '*' : '') + ' +' + w.picks).join(', ')}`);
}

function stressInput() {
  const a = animTime * 0.6;
  return [Math.cos(a), Math.sin(a * 1.3)];
}

function stressTick(dt) {
  if (!stress || !game) return;
  const s = game;
  // Keep the count at the cap at all times
  const p = s.player;
  for (let i = 0; s.enemies.n < CONFIG.spawn.maxConcurrent && i < 40; i++) {
    const v = (s.nextUid * 2.399) % (Math.PI * 2);
    const type = i % 6 === 0 ? 'senior' : i % 7 === 0 ? 'printer' : i % 5 === 0 && s.senderCount < 30 ? 'sender' : 'junior';
    spawnEnemy(s, type, p.x + Math.cos(v) * 260, p.y + Math.sin(v) * 200);
  }
  stress.time += dt;
  stress.frames++;
  if (Math.floor(stress.time) !== Math.floor(stress.time - dt)) {
    stress.minFps = Math.min(stress.minFps, perf.fps);
    stress.sumFps += perf.fps;
    stress.measurements++;
    const h = heap();
    stress.heapMax = Math.max(stress.heapMax, h);
    if (Math.floor(stress.time) % 30 === 0) {
      const line = `${mmss(stress.time)}: ${perf.fps} FPS, oppdatering ${perf.msUpdate.toFixed(2)} ms, tegning ${perf.msDraw.toFixed(2)} ms, advokater ${s.enemies.n}, effekter ${s.effects.n}, minne ${h.toFixed(1)} MB, kvalitet ${renderer.quality}`;
      stress.log.push(line);
      console.log('[stresstest] ' + line);
    }
  }
  if (stress.time >= stress.duration) {
    stress.heapEnd = heap();
    const res = `Stresstest «${stress.name}» ferdig: snitt ${Math.round(stress.sumFps / Math.max(1, stress.measurements))} FPS, laveste ${stress.minFps} FPS, ` +
      `frametid snitt ${(stress.sumMs / Math.max(1, stress.msFrames)).toFixed(2)} ms, verste ${stress.maxMs.toFixed(1)} ms, hakk (>16,7 ms) ${stress.slowFrames}, ` +
      `minne start ${stress.heapStart.toFixed(1)} MB → maks ${stress.heapMax.toFixed(1)} MB → slutt ${stress.heapEnd.toFixed(1)} MB, prosjektiler ${s.projectiles.n}, effekter ${s.effects.n}`;
    console.log('[stresstest] ' + res);
    console.log('[stresstest] e-poster nå: ' + s.enemyShots.n + ', avsendere: ' + s.senderCount);
    stress.log.push(res);
    stressResults.push(res);
    /** @type {any} */ (window).stressResult = stress;
    s.status = 'done';
    toolEnded = true;
    stress = null;
    if (inSeries) setTimeout(nextInSeries, 600);
  }
}

/** @type {{t: number, h: Record<string, number>}[]} */
const helpLog = [];

/** The cap warnings already shown (Endringsprompt 6: warn once per problem). */
const capWarned = new Set();

/**
 * The automatic level cap check in debug mode: warns (console, banner and overlay) if any weapon goes over
 * CONFIG.limits.weaponLevel or any passive over CONFIG.limits.passiveLevel, so the bug from version 6–7.1 cannot return.
 */
function checkCaps(s) {
  const bad = capViolations(s);
  for (const b of bad) {
    if (capWarned.has(b)) continue;
    capWarned.add(b);
    console.error('[nivåtak] brutt: ' + b);
    hud.showBanner('Nivåtaket er brutt: ' + b, 'boss', 5000);
  }
  return bad.length ? `NIVÅTAK BRUTT: ${bad.join(', ')}` : `nivåtak ok (hjelpemidler ${CONFIG.limits.weaponLevel}, passive ${CONFIG.limits.passiveLevel})`;
}

/** The level pace over the last two minutes of shift time (Endringsprompt 5: aim for about 20–30 s at minute 8). */
function levelPace(s) {
  const from = Math.max(0, s.time - 120);
  let n = 0;
  for (const t of s.levelLog) if (t >= from) n++;
  return n ? `nivåopp hvert ${Math.round((s.time - from) / n)}. s (siste 2 min)` : 'nivåopp: ingen siste 2 min';
}

/**
 * Endringsprompt 7: where the experience and the levels came from (debug overlay). The level-ups paid by experience
 * are shared out over the sources by their share of the experience, so «≈ n nivåer» is an estimate per source; the
 * free levels from capture points and the increments from supplier packages are exact counts.
 */
function xpSourcesText(s) {
  const L = s.xpLog;
  const names = { fresh: 'ferske lapper', stale: 'gamle lapper', pile: 'saksbunker', cloud: 'Sky-synk', partner: 'partnerlapper', lunch: 'Gratis lunsj', bonus: 'erfaringsbonus', debug: 'debug' };
  const total = Object.values(L).reduce((a, b) => a + b, 0) || 1;
  const lines = Object.keys(names).filter((k) => L[k] > 0).map((k) =>
    `  ${names[k]}: ${Math.round(L[k])} xp (${Math.round((L[k] / total) * 100)} %, ≈ ${((s.levelsBy.xp * L[k]) / total).toFixed(1).replace('.', ',')} nivåer)`);
  return `erfaring (bonus ×${s.player.mod.xp.toFixed(2)}, tak +${Math.round(CONFIG.level.xpBonusCap * 100)} %):\n${lines.join('\n') || '  ingen ennå'}\n` +
    `nivåopp: ${s.levelsBy.xp} fra erfaring, ${s.levelsBy.capture} fra punkt-hendelser  ·  oppgraderinger: ${s.upgradesBy.card} kort, ${s.upgradesBy.package} fra pakker`;
}

function showDebug() {
  const y = perf;
  const memory = heap();
  let t = `FPS ${y.fps} (min ${y.minFps}, snitt ${y.avgFps})  kvalitet ${QUALITY_NAMES[renderer.quality]}\n` +
    `ms/bilde: oppdatering ${y.msUpdate.toFixed(2)}  tegning ${y.msDraw.toFixed(2)}\n` +
    (memory >= 0 ? `minne ${memory.toFixed(1)} MB\n` : 'minne: ikke tilgjengelig i denne nettleseren\n');
  if (game) {
    const s = game;
    t += `tid ${mmss(s.time)}  ${s.phaseName}\n` +
      `advokater ${s.enemies.n}  prosjektiler ${s.projectiles.n}  effekter ${s.effects.n}\n` +
      `lapper ${s.tickets.n}  glade (animasjon) ${renderer.happyShown}  spart ${s.spared}\n` +
      `inn/sek ${spawnRate(s.time).toFixed(1)}  frustrasjon ×${frustrationFactor(s.time).toFixed(2)}\n` +
      `mult x${multiplier(s).toFixed(1)}  hjulpne ${s.helped}  nivå ${s.level}\n` +
      `${levelPace(s)}  sky-synk ${s.stat.cloudSyncs}  punkt ${s.stat.captures}/${s.stat.captureEvents}\n` +
      `${checkCaps(s)}\n` +
      `${xpSourcesText(s)}\n` +
      `udødelig: ${s.debug.immortal ? 'JA' : 'nei'}  dagens vakt: ${s.date}\nrundeseed: ${s.runSeed}  (spill av på nytt: ?debug&seed=${s.runSeed})`;
  }
  if (game) {
    // Help per second per weapon (last ca. 10 seconds) – used to compare weapons and combinations
    const now = game.time;
    helpLog.push({ t: now, h: { ...game.stat.helpPerWeapon } });
    while (helpLog.length > 2 && now - helpLog[0].t > 10) helpLog.shift();
    const atFirst = helpLog[0];
    const dt = now - atFirst.t;
    if (dt > 1) {
      t += '\nhjelp/s siste ' + Math.round(dt) + ' s:';
      for (const w of game.player.weapons) {
        const id = w.id;
        const hps = ((game.stat.helpPerWeapon[id] ?? 0) - (atFirst.h[id] ?? 0)) / dt;
        t += `\n  ${w.evo ? CONFIG.weapons[id].combination.name : CONFIG.weapons[id].name}: ${Math.round(hps)}`;
      }
    }
  }
  if (stress) t += `\nSTRESSTEST «${stress.name}» ${mmss(stress.time)} / ${mmss(stress.duration)}  laveste FPS ${stress.minFps === 999 ? '-' : stress.minFps}  frametid ${(stress.sumMs / Math.max(1, stress.msFrames)).toFixed(2)} ms` + (inSeries ? `  (serie: ${stressQueue.length} igjen)` : '');
  else if (/** @type {any} */ (window).stressResult) t += '\n' + /** @type {any} */ (window).stressResult.log.slice(-1)[0];
  if (botTestText) t += '\n' + botTestText;
  el('debuginfo').textContent = t;
}

if (DEBUG) {
  el('debug').hidden = false;
  // Endringsprompt 13: one button per elite lawyer (one for the three Martins), made from the data
  {
    const box = /** @type {HTMLElement} */ (document.querySelector('#debug .debugButtons'));
    const stress = box.querySelector('[data-d="stress"]');
    let martins = false;
    for (const p of CONFIG.colleagues.people) {
      if (p.group === 'martins') {
        if (martins) continue;
        martins = true;
      }
      const b = document.createElement('button');
      b.dataset.d = 'colleague:' + p.id;
      b.textContent = 'Elite: ' + (p.group === 'martins' ? CONFIG.colleagues.groups.martins.name : p.tag);
      box.insertBefore(b, stress);
    }
  }
  el('debug').addEventListener('click', (e) => {
    const d = /** @type {HTMLElement} */ (e.target).dataset?.d;
    if (!d) return;
    if (d === 'stress') {
      startStressTest();
      return;
    }
    if (d === 'stressSeries') {
      startStressSeries();
      return;
    }
    if (d === 'botTest') {
      runBotTestInPage();
      return;
    }
    if (/^boss[1-4]$/.test(d)) {
      startBossTest(Number(d.slice(4)));
      return;
    }
    if (!game) return;
    if (d === 't60') game.debugSkip(60);
    else if (d === 't180') game.debugSkip(180);
    else if (d === 'level') game.debugLevelUp();
    else if (d === 'level10') {
      game.debug.used = true;
      for (let n = game.level, i = 0; i < 10; i++) {
        game.xp += xpNeeded(n + i);
        game.xpLog.debug += xpNeeded(n + i);
      }
      game.checkLevel();
    } else if (d === 'max') game.debugMaxBuild();
    else if (d === 'matrixBuild') game.debugMatrixBuild();
    else if (d === 'pingBuild') {
      game.debugMaxBuild(['pingpong', 'bodyguard'], false, CONFIG.upgrades.combinationAfter);
      for (let i = 0; i < CONFIG.limits.passiveLevel; i++) game.debugGivePassive('sneakers');
    }
    else if (d === 'combo') game.debugMaxBuild(game.player.weapons.map((w) => w.id).concat(['powerCycle', 'mouse', 'toner', 'remote']).filter((v, i, a) => a.indexOf(v) === i), true);
    else if (d === 'immortal') {
      game.debug.used = true;
      game.debug.immortal = !game.debug.immortal;
    } else if (d === 'swarm') {
      game.debug.used = true;
      const p = game.player;
      for (let i = 0; i < 100; i++) {
        const a = (i / 100) * Math.PI * 2;
        spawnEnemy(game, i % 7 === 0 ? 'senior' : 'junior', p.x + Math.cos(a) * (200 + (i % 5) * 20), p.y + Math.sin(a) * (200 + (i % 5) * 20));
      }
    } else if (d.startsWith('capture:')) game.debugCapture(d.slice(8));
    else if (d.startsWith('colleague:')) game.debugColleague(d.slice(10));
    else game.debugSpawn(d);
    hud.iconsChanged();
    handleEvents();
    // a debug tool can change the world while the game is paused
    redrawWorld();
    if (pendingMatrix && mode === 'game') startMatrixIntro();
    if (game.status === 'levelUp' && mode === 'game') openLevelUp();
    if (game.status === 'package' && mode === 'game') openPackage();
  });
  // Make the game available in the console for testing.
  Object.defineProperty(window, 'hds', { get: () => ({ game, CONFIG, mode, renderer, hud, input, settings, perf, startStressTest, jumpscare, film }) });
}

// The client's own pixel art for the four playable characters (assets/karakterer/) must be loaded before anything is drawn.
// … and Thomas for the game-over jumpscare (Endringsprompt 9), so it never stutters when it starts
await Promise.all([renderer.fig.loadCharacters(), jumpscare.load()]);
ui.setPortraitSource((i, skin) => renderer.fig.portrait(i, skin));
ui.setFigureSource((i, skin) => renderer.fig.skinSheet(i, skin));
// Endringsprompt 8: all 16 skin walk cycles are made now, before anything is shown (no stutter later)
renderer.fig.makeAllSkins();
fit();
updateSoundButtons();
toStart();
// Endringsprompt 11: new players are asked once if they want to see the intro video (never in debug mode)
askIntroFirstTime();
const debugParam = new URLSearchParams(location.search).get('debug') ?? '';
if (debugParam === 'karakterer') ui.showCharacterPreview(renderer.fig, jumpscare.images);
// ?debug=jumpscare: plays the game-over jumpscare right away (over the start screen, with the reason for an empty
// energy bar), then back to the start
if (debugParam === 'jumpscare') {
  mode = 'jumpscare';
  jumpscare.start({ jump: settings.v.jumpscare, reduced: settings.v.fewerFlashes, shake: settings.v.shake, firedBy: '' }, toStart);
}
// ?debug=boss1 … boss4: straight to that boss (after the figures are made)
if (/^boss[1-4]$/.test(debugParam)) setTimeout(() => startBossTest(Number(debugParam.slice(4))), 300);
// ?debug=film (Endringsprompt 11): film mode for recording the intro video (see js/film.js). «&opptak» hides the debug
// panel (the recorder uses it).
if (FILM) {
  const { installFilm } = await import('./film.js');
  film = installFilm({
    game: () => game,
    mode: () => mode,
    renderer, hud, input, sound, settings, gameCanvas, hudCanvas,
    frame,
    startShift,
    showCharacterSelect,
    selectCharacter: (i) => selectCharacter(i, false),
    changeSkin: (delta) => changeSkin(delta),
    // straight to a skin, without the sound and the slide (not saved: film mode never changes the player's choices)
    changeSkinTo: (i, skin) => {
      selectedSkins[i] = Math.max(0, Math.min(CONFIG.characters[i].skins.length - 1, skin));
    },
    chooseCard,
    showEnd,
    toStart,
    handleEvents,
    fit,
    unlockCards: () => {
      cardsReady = 0;
    },
  });
  film.steering = true;
  // the selected skins are not saved in film mode
  saveSkinsAllowed = false;
  if (new URLSearchParams(location.search).has('opptak')) el('debug').hidden = true;
  else addFilmButtons();
  /** @type {any} */ (window).filmReady = true;
}

/** The film buttons in the debug panel (HUD, zoom, the bot's direction, the manual clock). */
function addFilmButtons() {
  const row = /** @type {HTMLElement} */ (document.querySelector('.debugButtons'));
  const add = (text, fn) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = 'film';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      fn();
    });
    row.prepend(b);
  };
  add('Film: HUD av/på', () => film.setHud(!film.hudOn));
  add('Film: zoom 1× / 1,5× / 2×', () => film.setZoom(film.zoom === 1 ? 1.5 : film.zoom === 1.5 ? 2 : 1));
  add('Film: bot auto', () => film.act({ do: 'bot', bot: { mode: 'auto' } }));
  add('Film: bot til drikken', () => film.act({ do: 'bot', bot: { mode: 'drink' } }));
  add('Film: bot i ring', () => film.act({ do: 'bot', bot: { mode: 'circle', r: 90 } }));
  add('Film: bot til punktet', () => film.act({ do: 'bot', bot: { mode: 'capture' } }));
  add('Film: bot står stille', () => film.act({ do: 'bot', bot: { mode: 'still' } }));
  add('Film: bot av/på', () => (film.steering = !film.steering));
}

// Make all the figure variants while the start screen is shown. The atlases must never change during play
// (that forces the browser to copy the whole atlas again and causes stutter).
setTimeout(function makeSome() {
  if (!renderer.fig.makeSome(8)) setTimeout(makeSome, 16);
}, 50);
requestAnimationFrame((ms) => {
  previous = ms / 1000;
  requestAnimationFrame(onFrame);
});
