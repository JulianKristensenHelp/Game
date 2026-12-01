// The intro video's script («manus», Endringsprompt 11): the order, timing, texts and shots of the whole video, in one
// place. Change a text or swap a shot here and run tools/trailer/make-trailer.js again.
//
// How the timing works:
//  - The music runs at VIDEO.bpm. Every section starts on a whole beat and every cut lands on a beat.
//  - A section's length comes from its texts: each text stays up for at least 1.5 s + 0.3 s per word (VIDEO.read),
//    one text at a time, plus «lead» before the first and «tail» after the last.
//  - Shots are given in beats («beats»); one shot per section has «fill: true» and takes what is left.
//  - A shot is real footage from the game in film mode (?debug=film, js/film.js): «setup» is passed to film.setup()
//    (character, skin, time in the shift, build, boss, zoom, HUD, the bot's direction …), «actions» are timed film
//    actions (in game seconds from the start of the shot), «warmup» is how many game seconds run before recording,
//    and «speed» is slow motion: [[video seconds from the shot start, speed], …].
//  - «overlay» is drawn on top by the compositor: 'clock' (the cold open), 'keys' (the controls), 'minimap' (marks
//    the minimap). «trans» is the transition into the shot: 'pixel' (pixelates in), otherwise a hard cut.
//  - «sfx» are extra sounds from the game's own sound list, at video seconds from the shot start.
//
// Player-facing text is Norwegian bokmål. Boss names come from CONFIG so they always match the game.
import { CONFIG } from '../../js/config.js';

export const VIDEO = {
  width: 1920,
  height: 1080,
  fps: 30,
  /** Music tempo; cuts land on beats. */
  bpm: 138,
  /** Reading time: min seconds + seconds per word (Endringsprompt 11, section 3). */
  read: { min: 1.5, perWord: 0.3 },
  /** Bitrates: keeps intro.mp4 under 25 MB at about 88 seconds. */
  videoBitrate: 1_900_000,
  aacBitrate: 128_000,
  opusBitrate: 96_000,
  /** One keyframe every this many seconds. */
  keyframeEvery: 2,
  /** Audio: sample rate, the game's sounds' level under the music (0–1), the music's level. */
  sampleRate: 48000,
  sfxLevel: 0.32,
  musicLevel: 0.62,
  /** Which recorded frame (video seconds) is used under the title for the thumbnail. */
  thumbnailAt: 13.0,
};

const boss = (type) => CONFIG.bosses[type].name.toUpperCase();

/** Shared build for late-game shots. */
const LATE = { time: 790, combos: ['toner', 'password', 'pingpong', 'powerCycle'], passives: [['sneakers', 5], ['biggerCan', 5], ['ram', 3]], multStep: 24, score: 214380, helped: 1612, level: 52 };

/**
 * The sections in order. music: 'intro' (sparse), 'drop' (full, the title), 'main', 'lift' (bosses and chaos), 'break'
 * (the consequence: drums out), 'outro', with a final hit at the very end.
 */
export const SECTIONS = [
  {
    id: 'kald-apning', music: 'intro', lead: 0.9, tail: 0,
    texts: [
      { text: 'Mandag. 08:00.', style: 'head', pos: 'lower' },
      { text: 'Skjermen er svart.', pos: 'bottom' },
      { text: 'Printeren virker ikke.', pos: 'bottom' },
      { text: 'Alle har glemt passordet.', pos: 'bottom' },
    ],
    shots: [
      // Black, a pixel clock ticks to 08:00
      { beats: 7, kind: 'black', overlay: 'clock', sfx: [{ at: 0.0, name: 'tick' }, { at: 0.45, name: 'tick' }, { at: 0.9, name: 'tell' }, { at: 1.15, name: 'tell' }] },
      {
        beats: 5.5, warmup: 1.2,
        setup: { character: 0, skin: 0, time: 40, zoom: 2, hud: false, bot: { mode: 'still' }, weapons: [['powerCycle', 1]] },
        actions: [{ at: -1.2, do: 'group', n: 3, dx: 120, dy: -10 }, { at: 0.15, do: 'bubble', text: 'Skjermen er svart!' }],
      },
      {
        beats: 5.5, warmup: 1.3,
        setup: { character: 1, skin: 0, time: 200, zoom: 2, hud: false, bot: { mode: 'still' }, weapons: [['toner', 1]] },
        actions: [{ at: -1.3, do: 'group', type: 'printer', n: 4, dx: -130, dy: 10 }, { at: 0.15, do: 'bubble', text: 'Printeren virker ikke!' }],
      },
      {
        fill: true, warmup: 0.6,
        setup: { character: 3, skin: 0, time: 120, zoom: 1, hud: false, bot: { mode: 'still' }, weapons: [['mouse', 1]] },
        actions: [{ at: -0.6, do: 'swarm', n: 90, r: 250, spread: 22 }, { at: 0.5, do: 'bubble', text: 'Jeg har glemt passordet' }, { at: 1.0, do: 'zoom', z: 1.25 }],
      },
    ],
  },
  {
    id: 'tittel', music: 'drop', lead: 0, tail: 0,
    texts: [{ text: 'HAR DU PRØVD Å SKRU DEN AV OG PÅ?', sub: 'Help Desk Survivors', style: 'title', pos: 'center' }],
    shots: [
      {
        fill: true, trans: 'pixel', warmup: 2.5, shake: [0],
        setup: { ...LATE, character: 1, skin: 3, hud: false, bot: { mode: 'circle', r: 80 } },
        actions: [{ at: -2.5, do: 'swarm', n: 110, r: 200 }, { at: -1.5, do: 'swarm', n: 60, r: 280, turn: 0.4 }],
      },
    ],
  },
  {
    id: 'karakterer', music: 'main', lead: 0, tail: 0,
    texts: [
      { text: 'Du er IT.', style: 'head', pos: 'above' },
      { text: 'Velg din helt.', style: 'head', pos: 'above' },
    ],
    shots: [
      {
        beats: 6, trans: 'pixel', setup: { screen: 'characterSelect', character: 0, skin: 0 },
        actions: [{ at: 0.6, do: 'char', i: 1 }, { at: 1.25, do: 'char', i: 2 }, { at: 1.9, do: 'char', i: 3 }],
      },
      {
        fill: true, setup: { screen: 'characterSelect', character: 2, skin: 0 },
        actions: [{ at: 0.4, do: 'skin', delta: 1 }, { at: 1.1, do: 'skin', delta: 1 }, { at: 1.8, do: 'skin', delta: 1 }, { at: 2.5, do: 'char', i: 0 }, { at: 3.0, do: 'skin', delta: 1 }],
      },
    ],
  },
  {
    id: 'kontroller', music: 'main', lead: 0, tail: 0,
    texts: [
      { text: 'Du styrer bare hvor du går.', pos: 'top' },
      { text: 'Resten skjer automatisk.', pos: 'top' },
    ],
    shots: [
      {
        beats: 7, trans: 'pixel', overlay: 'keys', warmup: 3,
        setup: { character: 3, skin: 2, time: 20, hud: true, bot: { mode: 'walk', dx: 1, dy: 0.35 } },
        actions: [{ at: 0.2, do: 'joystick' }, { at: 1.6, do: 'bot', bot: { mode: 'walk', dx: 0.2, dy: -1 } }, { at: 2.6, do: 'bot', bot: { mode: 'walk', dx: -1, dy: 0.3 } }],
      },
      {
        fill: true, overlay: 'keys', warmup: 3,
        setup: { character: 2, skin: 1, time: 75, hud: true, weapons: [['hdmi', 3]], bot: { mode: 'auto' } },
        actions: [{ at: 0.1, do: 'joystick' }, { at: -2.5, do: 'group', n: 8, dx: 140, dy: -30 }],
      },
    ],
  },
  {
    id: 'advokater', music: 'main', lead: 0, tail: 0,
    texts: [
      { text: 'Hjelp advokatene med IT-trøbbelet.', pos: 'bottom' },
      { text: 'Plukk ticket-lappene før de blir gamle.', pos: 'bottom' },
    ],
    shots: [
      {
        beats: 5, trans: 'pixel', warmup: 0.8,
        setup: { character: 0, skin: 1, time: 100, zoom: 2, hud: false, bot: { mode: 'still' }, weapons: [['powerCycle', 6]] },
        actions: [{ at: -0.8, do: 'group', n: 8, dx: 70, dy: -20 }, { at: -0.5, do: 'group', n: 6, dx: -110, dy: 10 }, { at: 0.2, do: 'bubble', text: 'Hvor er Teams-lenka?' }],
      },
      {
        beats: 5, warmup: 2.5,
        setup: { character: 1, skin: 2, time: 150, zoom: 1.5, hud: false, weapons: [['toner', 6], ['password', 4]], bot: { mode: 'auto' } },
        actions: [{ at: -2.5, do: 'swarm', n: 30, r: 120 }],
      },
      {
        fill: true, warmup: 2,
        setup: { character: 3, skin: 1, time: 220, zoom: 1.5, hud: true, weapons: [['mouse', 6], ['teams', 4]], bot: { mode: 'auto' } },
        actions: [{ at: -2, do: 'swarm', n: 36, r: 140 }],
      },
    ],
  },
  {
    id: 'nivaa', music: 'main', lead: 0, tail: 0,
    texts: [
      { text: 'Gå opp i nivå.', style: 'head', pos: 'bottom' },
      { text: 'Velg nye hjelpemidler.', style: 'head', pos: 'top' },
      { text: 'Maks 4 om gangen. Velg klokt.', pos: 'bottom' },
    ],
    shots: [
      {
        beats: 9, trans: 'pixel', warmup: 1.5,
        setup: { character: 2, skin: 2, time: 260, hud: true, weapons: [['hdmi', 5], ['powerCycle', 3]], bot: { mode: 'auto' } },
        actions: [{ at: -1.5, do: 'swarm', n: 30, r: 160 }, { at: 0, do: 'xp', value: 0.8 }, { at: 1.1, do: 'levelUp' }, { at: 3.6, do: 'choose', card: 1 }],
      },
      { beats: 2, warmup: 2, setup: { character: 0, time: 300, zoom: 1.5, hud: false, weapons: [['powerCycle', 8]], bot: { mode: 'circle', r: 50 } }, actions: [{ at: -2, do: 'swarm', n: 40, r: 110 }] },
      { beats: 2, warmup: 2, setup: { character: 1, time: 300, zoom: 1.5, hud: false, weapons: [['toner', 8]], bot: { mode: 'circle', r: 70 } }, actions: [{ at: -2, do: 'swarm', n: 40, r: 130 }] },
      { beats: 2, warmup: 2, setup: { character: 2, time: 300, zoom: 1.5, hud: false, weapons: [['password', 8]], bot: { mode: 'circle', r: 70 } }, actions: [{ at: -2, do: 'swarm', n: 40, r: 130 }] },
      { beats: 2, warmup: 2, setup: { character: 3, time: 300, zoom: 1.5, hud: false, weapons: [['mouse', 8]], bot: { mode: 'circle', r: 50 } }, actions: [{ at: -2, do: 'swarm', n: 40, r: 110 }] },
      { beats: 2, warmup: 2, setup: { character: 0, skin: 2, time: 300, zoom: 1.5, hud: false, weapons: [['pingpong', 8]], bot: { mode: 'circle', r: 70 } }, actions: [{ at: -2, do: 'swarm', n: 40, r: 130 }] },
      { fill: true, warmup: 2.5, setup: { character: 1, skin: 1, time: 300, zoom: 1.5, hud: false, weapons: [['angel', 8]], bot: { mode: 'circle', r: 70 } }, actions: [{ at: -2.5, do: 'swarm', n: 40, r: 130 }] },
    ],
  },
  {
    id: 'kombinasjoner', music: 'main', lead: 0, tail: 1.6,
    texts: [
      { text: 'Hjelpemiddel på nivå 9 + riktig passiv =', pos: 'bottom' },
      { text: 'KOMBINASJON', style: 'slam', pos: 'center', hold: 0.2 },
    ],
    shots: [
      {
        beats: 8, trans: 'pixel', warmup: 1.5,
        setup: { character: 1, skin: 0, time: 430, hud: true, banners: true, weapons: [['toner', 9], ['powerCycle', 6], ['password', 5]], passives: [['paperTray', 1], ['sneakers', 2]], bot: { mode: 'auto' } },
        actions: [{ at: -1.5, do: 'swarm', n: 50, r: 150 }, { at: 0.3, do: 'levelUp' }, { at: 2.4, do: 'choose', card: 'combination' }],
        speed: [[0, 1], [2.5, 0.3], [3.2, 1]],
      },
      { beats: 3, warmup: 2.5, shake: [0], setup: { character: 2, skin: 3, time: 500, zoom: 1.5, hud: false, combos: ['password'], weapons: [['password', 9]], bot: { mode: 'circle', r: 80 } }, actions: [{ at: -2.5, do: 'swarm', n: 70, r: 150 }] },
      { beats: 3, warmup: 2.5, setup: { character: 0, skin: 1, time: 500, zoom: 1.25, hud: false, combos: ['pingpong'], weapons: [['pingpong', 9]], bot: { mode: 'circle', r: 80 } }, actions: [{ at: -2.5, do: 'swarm', n: 70, r: 170 }] },
      {
        fill: true, warmup: 0.5,
        setup: { character: 3, skin: 3, time: 440, hud: false, weapons: [['angel', 9], ['bodyguard', 9]], passives: [['certification', 1]], bot: { mode: 'auto' } },
        actions: [{ at: -0.5, do: 'levelUp' }, { at: -0.4, do: 'choose', card: 'combination' }],
      },
    ],
  },
  {
    id: 'energi', music: 'main', lead: 0, tail: 0,
    texts: [
      { text: 'Energien din er energidrikk.', pos: 'top' },
      { text: 'Hent den selv.', pos: 'top' },
      { text: 'Snacks på Jacobs? Grip sjansen!', pos: 'top' },
    ],
    shots: [
      {
        beats: 12, trans: 'pixel', overlay: 'minimap', warmup: 1.5,
        setup: { character: 0, skin: 3, time: 170, hud: true, banners: true, energy: 0.28, weapons: [['powerCycle', 5], ['mouse', 4]], bot: { mode: 'still' } },
        actions: [{ at: -1.5, do: 'swarm', n: 45, r: 170 }, { at: -0.2, do: 'pickup', type: 'drink', dx: 470, dy: -150 }, { at: 0.4, do: 'bot', bot: { mode: 'drink', dodge: 0.15 } }],
      },
      {
        fill: true, warmup: 2,
        setup: { character: 2, skin: 0, time: 330, hud: true, banners: true, weapons: [['hdmi', 6], ['remote', 5]], bot: { mode: 'capture' } },
        actions: [{ at: -2, do: 'capture', id: 'snacks' }],
      },
    ],
  },
  {
    id: 'bosser', music: 'lift', lead: 0, tail: 0,
    texts: [
      { text: boss('nordic'), style: 'versus', pos: 'bottom', beats: 4.5, boss: 'nordic' },
      { text: boss('printerBoss'), style: 'versus', pos: 'bottom', beats: 4.5, boss: 'printerBoss' },
      { text: boss('frida'), style: 'versus', pos: 'bottom', beats: 6, boss: 'frida' },
      { text: boss('johan'), style: 'versus', pos: 'bottom', beats: 4.5, boss: 'johan' },
      { text: 'Hver boss har en frist.', style: 'head', pos: 'top' },
    ],
    // one shot per boss name: the names are 1.8 s / 2.4 s (5.5 beats ≈ 2.4 s), the last shot carries the deadline text
    shots: [
      { beats: 4.5, trans: 'pixel', warmup: 1.2, shake: [0], setup: { character: 0, skin: 0, time: 180, hud: true, banners: true, weapons: [['powerCycle', 7], ['mouse', 5], ['toner', 4]], bot: { mode: 'boss', r: 70 } }, actions: [{ at: -1.2, do: 'boss', type: 'nordic' }, { at: -1.1, do: 'bossNear', dx: 140, dy: -20 }] },
      { beats: 4.5, warmup: 1.2, shake: [0], setup: { character: 1, skin: 1, time: 420, hud: true, banners: true, weapons: [['toner', 8], ['password', 6], ['powerCycle', 5]], bot: { mode: 'boss', r: 80 } }, actions: [{ at: -1.2, do: 'boss', type: 'printerBoss' }, { at: -1.1, do: 'bossNear', dx: -150, dy: 10 }] },
      { beats: 6, warmup: 1.4, shake: [0], setup: { character: 2, skin: 2, time: 620, hud: true, banners: true, combos: ['hdmi'], weapons: [['hdmi', 9], ['remote', 7], ['teams', 6]], bot: { mode: 'boss', r: 90 } }, actions: [{ at: -1.4, do: 'boss', type: 'frida' }, { at: -1.3, do: 'bossNear', dx: 150, dy: -30 }] },
      { beats: 4.5, warmup: 2.2, shake: [0], setup: { character: 3, skin: 3, time: 760, hud: true, banners: true, combos: ['mouse', 'toner'], weapons: [['mouse', 9], ['toner', 9], ['angel', 7]], bot: { mode: 'boss', r: 90 } }, actions: [{ at: -2.2, do: 'boss', type: 'johan' }, { at: -2.1, do: 'bossNear', dx: 130, dy: -40 }] },
      { fill: true, warmup: 6, setup: { character: 3, skin: 3, time: 760, zoom: 1.25, hud: true, combos: ['mouse', 'toner'], weapons: [['mouse', 9], ['toner', 9], ['angel', 7]], bot: { mode: 'boss', r: 90 } }, actions: [{ at: -6, do: 'boss', type: 'johan' }, { at: -5.9, do: 'bossNear', dx: 130, dy: -40 }, { at: -0.1, do: 'bossTimer', value: 24.4 }] },
    ],
  },
  {
    id: 'konsekvens', music: 'break', lead: 0, tail: 2.6,
    texts: [{ text: 'Klarer du det ikke i tide …', pos: 'top' }],
    shots: [
      // the boss's clock runs out right at the cut …
      {
        beats: 7, warmup: 2,
        setup: { character: 1, skin: 3, time: 600, hud: true, zoom: 1.25, weapons: [['toner', 4]], bot: { mode: 'circle', r: 110 } },
        actions: [{ at: -2, do: 'boss', type: 'printerBoss' }, { at: -1.9, do: 'bossNear', dx: 140, dy: 0 }, { at: -0.05, do: 'bossTimer', value: 3.1 }, { at: 0, do: 'immortal', on: false }],
      },
      // … and the same round goes on: Thomas and «DU HAR FÅTT SPARKEN»
      { fill: true, continue: true },
    ],
  },
  {
    id: 'kaos', music: 'lift', lead: 0, tail: 0,
    texts: [
      { text: 'Overlev. Hold streaken.', style: 'head', pos: 'top' },
      { text: 'Lenger vakt, flere poeng.', pos: 'top' },
      { text: 'Best runde i dag kåres på huset.', pos: 'top' },
    ],
    shots: [
      { beats: 4, trans: 'pixel', warmup: 3, setup: { ...LATE, character: 0, skin: 2, hud: true, bot: { mode: 'circle', r: 90 } }, actions: [{ at: -3, do: 'swarm', n: 120, r: 210 }, { at: -2, do: 'event', id: 'lunchRush' }] },
      { beats: 4, warmup: 3, setup: { ...LATE, character: 2, skin: 3, zoom: 1.25, hud: true, combos: ['hdmi', 'remote', 'teams', 'mouse'], bot: { mode: 'circle', r: 80, dir: -1 } }, actions: [{ at: -3, do: 'swarm', n: 130, r: 200 }] },
      { beats: 4, warmup: 3, setup: { ...LATE, character: 3, skin: 2, hud: true, matrix: true, combos: ['password', 'pingpong'], bot: { mode: 'auto' } }, actions: [{ at: -3, do: 'swarm', n: 130, r: 220 }] },
      { fill: true, setup: { ...LATE, character: 1, skin: 3, time: 846, score: 263410, helped: 1874, multStep: 27, hud: false }, actions: [{ at: 0, do: 'end' }] },
    ],
  },
  {
    id: 'avslutning', music: 'outro', lead: 0, tail: 0.9,
    texts: [
      { text: 'Klar for vakta?', style: 'head', pos: 'center' },
      { text: 'Åpne spillet og trykk «Start vakt».', pos: 'lower' },
    ],
    shots: [
      { beats: 6, trans: 'pixel', warmup: 3, setup: { character: 3, skin: 0, time: 45, hud: false, zoom: 1.25, weapons: [['mouse', 3]], bot: { mode: 'walk', dx: 1, dy: -0.2 } } },
      { fill: true, setup: { screen: 'start' } },
    ],
  },
];

/** Reading time of a text in seconds: at least 1.5 s, plus 0.3 s per word. */
export function readTime(text) {
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return VIDEO.read.min + VIDEO.read.perWord * words;
}

/**
 * Lays the script out on the beat grid: when every section, text and shot starts and ends (seconds and frames),
 * and checks the rules (text reading time, shot length). Pure function, used by the recorder and the compositor.
 */
export function timeline() {
  const beat = 60 / VIDEO.bpm, q = beat / 4;
  const ceilTo = (t, g) => Math.ceil(t / g - 1e-6) * g;
  const sections = [], texts = [], shots = [], warnings = [];
  let t = 0;
  for (const sec of SECTIONS) {
    const start = t;
    let at = start + sec.lead;
    for (const tx of sec.texts) {
      const s0 = ceilTo(at, q);
      const need = readTime(tx.text);
      // «beats» fixes the length (to follow the shots), otherwise the reading time (+ «hold») rounded up
      const len = tx.beats ? tx.beats * beat : ceilTo(need + (tx.hold ?? 0), q);
      if (len + 1e-6 < need && tx.style !== 'title') warnings.push(`«${tx.text}» står ${len.toFixed(2)} s, trenger ${need.toFixed(2)} s`);
      texts.push({ ...tx, start: s0, end: s0 + len, section: sec.id });
      at = s0 + len;
    }
    // sections end on a half beat (an eighth note), so every cut is on the music's grid
    const end = ceilTo(at + sec.tail, beat / 2);
    const beats = Math.round(((end - start) / beat) * 2) / 2;
    const fixed = sec.shots.filter((s) => !s.fill).reduce((a, s) => a + s.beats, 0);
    const fill = beats - fixed;
    if (fill < 1) warnings.push(`seksjon ${sec.id}: for lite plass til fyll-klippet (${fill} slag)`);
    let st = start;
    sec.shots.forEach((sh, i) => {
      const len = (sh.fill ? fill : sh.beats) * beat;
      if (len > 6.01) warnings.push(`klipp ${sec.id}/${i + 1} er ${len.toFixed(1)} s (maks 6 s)`);
      shots.push({ ...sh, section: sec.id, index: shots.length, start: st, end: st + len, first: i === 0 });
      st += len;
    });
    sections.push({ id: sec.id, music: sec.music, start, end, beats });
    t = end;
  }
  const fps = VIDEO.fps;
  for (const s of shots) {
    s.f0 = Math.round(s.start * fps);
    s.f1 = Math.round(s.end * fps);
  }
  return { beat, duration: t, frames: Math.round(t * fps), sections, texts, shots, warnings };
}
