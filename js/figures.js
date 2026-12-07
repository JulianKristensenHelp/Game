// @ts-check
// Figure generator: draws the player and all the lawyers as color-indexed pixel grids.
// Each lawyer is assembled from layers (skin, hair, hairstyle, age, body, clothes and accessories) with palette swaps,
// so two lawyers rarely look alike. The looks are purely cosmetic and never affect gameplay.
import { CONFIG } from './config.js';
import { Raster, ramp, hex, toCanvas, makeCanvas, ctx2d } from './pixel.js';
import { Rng } from './utils.js';
import { drawJohan, drawJohanPortrait, JOHAN_PALETTE } from './johan.js';
import { drawFrida, drawFriend, FRIDA_PALETTE } from './frida.js';

/** Figures drawn with their own material palette (coloured outlines), in the style of the client's pixel art. */
const OWN_PALETTE = ['johan', 'frida', 'friend'];

/** Color indices. Numbers with _S/_L are the shadow (+1) and light (+2) of the same color. */
const I = {
  OUT: 1, SKIN: 2, HAIR: 5, KL: 8, SHIRT: 11, ACC: 14, BELLY: 17, SHOES: 20, ITEM: 23, HIJ: 26,
  EYE: 29, MOUTH: 30, WHITE: 31, GLASSES: 32, GOLD: 33, BLUSH: 34, SWEAT: 35, OUT_LIGHT: 36, GRAY: 37, GREEN: 38,
  BELT: 39, SCREEN: 42, PURPLE: 43, BLUE: 44,
  /** Endringsprompt 13 (the elite lawyers): eye colour, and a beard colour (+ shadow, light) separate from the hair. */
  IRIS: 45, BEARD: 46,
};
/** Number of palette slots (the last ramp, BEARD, uses 46–48). */
const PALETTE_SIZE = 49;

// ---------- Colors ----------

/** Skin colors from very light to very dark. */
const SKIN_COLORS = ['#f8dfcd', '#f0c6a4', '#dea47c', '#c68a5c', '#a06a43', '#774a2c', '#52321e'];
/** Hair colors: black, brown, blond, red, gray, white. */
const HAIR_COLORS = { black: '#2a2220', brown: '#6b4429', blond: '#e0bd68', red: '#b5502a', gray: '#9c9ca3', white: '#e9e9ec' };

const CLOTHES = {
  /** Junior associate: light shirt without a jacket */
  junior: ['#f3f5f8', '#cfe3f7', '#f6d6dc', '#dfe8d2', '#f3e7c9', '#dcd6f0', '#cfeae4'],
  /** Printer enthusiast: cardigan in medium colors */
  printer: ['#3f8f5f', '#8a3b4a', '#c99a2e', '#2f7f86', '#6a4a8c', '#b5633a'],
  /** Senior partner: dark suit or pantsuit */
  senior: ['#1f2a44', '#2e3138', '#1a1a20', '#3b2c26', '#26343a', '#2c2442'],
  urgent: ['#e2ad2e', '#d99f1f', '#e8b840'],
  boss: ['#7a1f2b', '#5c1a2a', '#6a2234'],
  /** The «Haster!» ("Urgent!") sender: purple sweater and always an open laptop */
  sender: ['#7b4fb8', '#6a3fa3', '#8e5cc9', '#5f3f9a'],
};
const PANTS = ['#2e3a59', '#4a4f57', '#6b5a43', '#1f2024', '#3d4a3a', '#5a3d3d'];
const SHIRTS = ['#f4f6f8', '#d6e6f7', '#f5dde2', '#efe9dc'];
const ACCENTS = ['#c0392b', '#2e86c1', '#8e44ad', '#16a085', '#d35400', '#d4ac0d', '#c2447a', '#34495e'];
const HIJAB_COLORS = ['#2c3e66', '#7a2e3a', '#2f7f6e', '#c9b38a', '#5b5f66', '#26262b', '#6b6b2e'];

/** Hairstyles. Distributed evenly. */
const STYLES = ['short', 'long', 'ponytail', 'curly', 'afro', 'braids', 'bun', 'bald', 'hijab', 'bob'];
/** Hairstyles that can be combined with a beard/moustache. */
const BEARD_OK = ['short', 'curly', 'afro', 'bald', 'bob'];

/**
 * Dimensions for each figure type (in logical pixels).
 * kb/kh = body width/height, bein = leg length, k = size of facial features (2 = double).
 */
export const TYPES = {
  junior: { w: 24, h: 32, rx: 6, ry: 6, kb: 10, kh: 8, legs: 5, shoes: 2, arm: 3, k: 1, item: 'laptop', clothes: 'shirt', margin: 2 },
  printer: { w: 28, h: 32, rx: 6, ry: 6, kb: 12, kh: 8, legs: 5, shoes: 2, arm: 3, k: 1, item: 'paper', clothes: 'cardigan', margin: 2 },
  senior: { w: 32, h: 40, rx: 7, ry: 7, kb: 14, kh: 11, legs: 7, shoes: 2, arm: 4, k: 1, item: 'folder', clothes: 'dress', margin: 2 },
  urgent: { w: 32, h: 40, rx: 7, ry: 7, kb: 12, kh: 10, legs: 7, shoes: 2, arm: 3, k: 1, item: 'folder', clothes: 'dress', margin: 2 },
  boss: { w: 64, h: 64, rx: 12, ry: 12, kb: 30, kh: 18, legs: 11, shoes: 3, arm: 7, k: 2, item: 'folder', clothes: 'dress', margin: 2 },
  sender: { w: 26, h: 32, rx: 6, ry: 6, kb: 10, kh: 8, legs: 5, shoes: 2, arm: 3, k: 1, item: 'openLaptop', clothes: 'sweater', margin: 2 },
  /** The playable characters: the client's own 32 × 32 pixel art (only the size and anchor are used here). */
  player: { w: 32, h: 32, rx: 6, ry: 6, kb: 12, kh: 8, legs: 5, shoes: 2, arm: 3, k: 1, item: 'none', clothes: 'none', margin: 3 },
  /** The final boss (drawn in js/johan.js, 64 × 64). */
  johan: { w: 64, h: 64, rx: 12, ry: 12, kb: 26, kh: 16, legs: 10, shoes: 4, arm: 6, k: 2, item: 'none', clothes: 'none', margin: 2 },
  /** Boss 1: the Nørdic consultant – big, friendly, with headset, laptop and a polo shirt with the logo. */
  nordic: { w: 64, h: 64, rx: 12, ry: 12, kb: 30, kh: 17, legs: 10, shoes: 4, arm: 7, k: 2, item: 'laptop', clothes: 'polo', margin: 3 },
  /** Boss 2: Multifunksjonsmonsteret (the multifunction monster) – a big printer on small legs (drawn separately). */
  printerBoss: { w: 64, h: 64, rx: 0, ry: 0, kb: 52, kh: 34, legs: 7, shoes: 3, arm: 0, k: 2, item: 'none', clothes: 'none', margin: 3 },
  /** Boss 3: Fiske-Frida (drawn in js/frida.js, 64 × 64) and her two friends (32 × 40). */
  frida: { w: 64, h: 64, rx: 12, ry: 12, kb: 30, kh: 16, legs: 6, shoes: 3, arm: 6, k: 2, item: 'none', clothes: 'none', margin: 2 },
  friend: { w: 32, h: 40, rx: 7, ry: 7, kb: 14, kh: 10, legs: 5, shoes: 2, arm: 3, k: 1, item: 'none', clothes: 'none', margin: 2 },
  /**
   * Endringsprompt 13: the elite lawyers – real colleagues, the size of the senior partner (32 × 40). Each person's
   * clothes, item and features come from COLLEAGUE_LOOKS below (v.top, v.item …); a thin glow is baked around them.
   */
  colleague: { w: 32, h: 40, rx: 7, ry: 7, kb: 14, kh: 11, legs: 7, shoes: 2, arm: 4, k: 1, item: 'folder', clothes: 'dress', margin: 2 },
};

/** Extra frames for the bosses (after the normal walk/flash/happy frames): attack poses and the disappointed look. */
export const POSE = { point: 0, clap: 1, raise: 2, sad: 3, crossed: 4, count: 5 };

/** The order of the frames in each sprite sheet. */
export const TILE = { walk: 0, blink: 4, happy: 8, left: 9, count: 18 };

/** Anchor point (middle of the body) for each type. */
export function anchor(type) {
  // Johan (js/johan.js): the middle of the body, with the feet on row 61
  if (type === 'johan') return { ax: 32, ay: 44 };
  // Frida's feet are on row 61 like Johan's; the friends' on row 37
  if (type === 'frida') return { ax: 32, ay: 44 };
  if (type === 'friend') return { ax: 16, ay: 26 };
  const T = TYPES[type];
  const bottom = T.h - T.margin;
  const legsTop = bottom - T.shoes - T.legs + 1;
  return { ax: T.w / 2, ay: legsTop - Math.floor(T.kh / 2) };
}

// ---------- Variants ----------

/**
 * @typedef {Object} Variant
 * @property {number} skin 0–6
 * @property {string} age 'young' | 'medium' | 'older'
 * @property {string} style hairstyle
 * @property {string} hair hair color
 * @property {number} height −1, 0, 1
 * @property {number} width −1, 0, 1
 * @property {boolean} glasses
 * @property {string} beard 'none' | 'beard' | 'moustache'
 * @property {boolean} earrings
 * @property {boolean} skirt
 * @property {string} neck 'none' | 'tie' | 'scarf'
 * @property {string} clothes
 * @property {string} pants
 * @property {string} shirt
 * @property {string} accent
 * @property {string} hijab
 * @property {boolean} sweat
 */

/** Original type names, used only in the appearance seed. */
const LEGACY_SEED_NAMES = { urgent: 'hastesak', sender: 'avsender', player: 'spiller' };

/** Makes a fixed table of variants for a type. All properties are distributed evenly and shuffled. */
function makeVariants(type, n) {
  // The seed keeps the original (Norwegian) type names so every lawyer looks exactly as before.
  const rng = new Rng('figurer|' + (LEGACY_SEED_NAMES[type] ?? type));
  /** @template T @param {T[]} values @returns {T[]} */
  const evenly = (values) => {
    const a = [];
    for (let i = 0; i < n; i++) a.push(values[i % values.length]);
    for (let i = a.length - 1; i > 0; i--) {
      const j = rng.integer(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const skin = evenly([0, 1, 2, 3, 4, 5, 6]);
  const age = evenly(['young', 'medium', 'older']);
  const style = evenly(STYLES);
  const youngHair = evenly(['black', 'brown', 'blond', 'red', 'black', 'brown']);
  const oldHair = evenly(['gray', 'white']);
  const height = evenly([-1, 0, 1]);
  const width = evenly([-1, 0, 1]);
  const glasses = evenly([true, false, false]);
  const beard = evenly(['beard', 'moustache', 'none', 'none']);
  const earrings = evenly([true, false, false]);
  const skirt = evenly([true, false, false]);
  const neck = type === 'sender' ? evenly(['none', 'none', 'scarf']) : type === 'junior' ? evenly(['tie', 'scarf', 'none', 'none']) : type === 'printer' ? evenly(['scarf', 'none', 'none']) : evenly(['tie', 'tie', 'scarf']);
  const clothes = evenly(CLOTHES[type] ?? CLOTHES.senior);
  const pants = evenly(PANTS);
  const shirt = evenly(SHIRTS);
  const accent = evenly(ACCENTS);
  const hijab = evenly(HIJAB_COLORS);
  const sweat = evenly([true, false]);
  /** @type {Variant[]} */
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = style[i];
    const ok = BEARD_OK.includes(s);
    out.push({
      skin: skin[i], age: age[i], style: s,
      hair: age[i] === 'older' ? oldHair[i] : youngHair[i],
      height: height[i], width: width[i], glasses: glasses[i],
      beard: ok ? beard[i] : 'none',
      earrings: s !== 'hijab' && earrings[i],
      skirt: !(ok && beard[i] !== 'none') && skirt[i] && type !== 'boss',
      neck: neck[i], clothes: clothes[i], pants: type === 'senior' || type === 'boss' || type === 'urgent' ? clothes[i] : pants[i],
      shirt: shirt[i], accent: accent[i], hijab: hijab[i],
      sweat: type === 'boss' || type === 'urgent' || sweat[i],
    });
  }
  return out;
}

/** Shared default values for the hand-made boss variants below. */
const COMMON = { age: 'young', height: 0, width: 0, glasses: false, beard: 'none', earrings: false, skirt: false, hijab: '#000000', sweat: false, accent: '#1b1b1f' };

/** Johan (the final boss) is drawn in js/johan.js. Variant 1 = jacket off (second phase). */
export const JOHAN = /** @type {any[]} */ ([{ johanVariant: 0 }, { johanVariant: 1 }]);

/**
 * Boss 1, the Nørdic consultant: an invented IT supplier («Nørdic», a pun on «nørd», nerd) with its own simple logo
 * – a pair of curly brackets around an «N». Short dark hair, stubble, headset.
 * Endringsprompt 9: an orange top (was forest green) with darker orange shadows (from the palette ramp), and the logo
 * and the name in dark navy so they stand out on the orange (were lime). Only the look changed.
 */
export const NORDIC = /** @type {(Variant & {skinHex: string, belt: string, shoes: string})[]} */ ([
  { ...COMMON, skin: 2, skinHex: '#e3b08c', style: 'short', hair: '#3a2a20', beard: 'beard', neck: 'none', clothes: '#ee7a1c', shirt: '#ee7a1c', accent: '#1c2547', pants: '#3a3d44', belt: '#1d1d22', shoes: '#25252b' },
]);

/**
 * Endringsprompt 13: the elite lawyers – real colleagues, drawn from reference photos that are never in the project.
 * One look per person, in the order of CONFIG.colleagues.people (the figure variant is the person's index). Only
 * friendly, recognisable features: hair, beard, glasses, eye colour and the clothes they wore in the photo.
 * top = clothes style (dress = blazer/suit with the shirt in the V, shirt, blouse, sweater, zip, knitPolo),
 * pattern = plaid/check in the accent colour, item = what they carry (openLaptop like the QA senders, laptop, folder).
 * Martin Kvam's photo is in greyscale; he is drawn with light skin, blue eyes and brown hair as the brief says.
 * Ond Johannes has no photo: his figure is made from Johannes's own pixel art (see Figures.evilSheet).
 * @type {any[]}
 */
const CALM = { ...COMMON, face: 'calm', neck: 'none' };
export const COLLEAGUE_LOOKS = [
  // QA: Torill – ash-blond hair pulled back in a knot, black glasses, black blazer over a white shirt, jeans
  { ...CALM, id: 'torill', skin: 0, skinHex: '#f3cfb6', style: 'pulledBack', hair: '#9c8158', glasses: true, top: 'dress', clothes: '#1f1f26', shirt: '#f4f6f8', pants: '#3f5f93', belt: '#5a3a22', accent: '#a5804c', item: 'openLaptop' },
  // QA: Stian – blond hair swept up, black knitted polo, navy trousers
  { ...CALM, id: 'stian', skin: 0, skinHex: '#f1c9a8', style: 'slickedBack', hair: '#e8c878', height: 2, top: 'knitPolo', clothes: '#1b1b21', shirt: '#1b1b21', pants: '#252e48', item: 'openLaptop' },
  // QA: Katja – long dark hair, light blue shirt, black trousers
  { ...CALM, id: 'katja', skin: 1, skinHex: '#ecc4a2', style: 'long', hair: '#2b1d18', height: -1, width: -1, top: 'shirt', clothes: '#cfe0f5', shirt: '#cfe0f5', pants: '#1d1d23', item: 'openLaptop' },
  // QA: Ond Johannes – drawn from Johannes's pixel art (Figures.evilSheet); this entry only holds the place
  { ...CALM, id: 'ondJohannes', evil: true, skin: 1, style: 'short', hair: 'blond', clothes: '#1b1b21', shirt: '#1b1b21', pants: '#1b1b21' },
  // The Martins: Martin Sirnes Langtvet – ginger hair and beard, dark check blazer over a white T-shirt, jeans
  { ...CALM, id: 'martinSL', skin: 0, skinHex: '#f2cdb0', style: 'short', hair: '#c8642a', beard: 'beard', beardHex: '#b8581f', width: 1, top: 'dress', pattern: 'check', clothes: '#3b3e45', shirt: '#f4f6f8', accent: '#7b5c3e', pants: '#6f88ab', item: 'laptop' },
  // Martin Marelis Johnsen – short dark-blond hair, burgundy quarter-zip with a white collar, beige chinos
  { ...CALM, id: 'martinMJ', skin: 0, skinHex: '#f0c7a6', style: 'short', hair: '#a8854f', height: 1, top: 'zip', clothes: '#6d1f2f', shirt: '#f4f6f8', pants: '#c2a682', item: 'laptop' },
  // Martin Kvam – brown tousled hair, full brown beard, blue eyes, a heather-blue sweater (his photo is greyscale)
  { ...CALM, id: 'martinK', skin: 0, skinHex: '#f2cdb0', style: 'fringe', hair: '#6b4429', beard: 'beard', beardHex: '#5e3a22', eyeHex: '#3a86e0', top: 'sweater', clothes: '#55708f', shirt: '#55708f', pants: '#2e3440', item: 'laptop' },
  // Infrastruktur: Daniel – long curly black hair and beard, navy suit and a blue shirt
  { ...CALM, id: 'daniel', skin: 4, skinHex: '#a46d45', style: 'longCurly', hair: '#1c1615', beard: 'beard', beardHex: '#1c1615', top: 'dress', clothes: '#2f4f9c', shirt: '#6d87c2', pants: '#2f4f9c', belt: '#5a3a22', width: 1, height: 1, item: 'laptop' },
  // Infrastruktur: Tom Stian – bald with a short white beard, blue-and-green plaid shirt, khaki trousers
  { ...CALM, id: 'tomStian', skin: 1, skinHex: '#f0bf9f', style: 'bald', hair: '#c9b49a', beard: 'beard', beardHex: '#e6e0d6', top: 'shirt', pattern: 'plaid', clothes: '#3a6fc4', shirt: '#e8eef6', accent: '#2a9c86', pants: '#a8946a', width: 1, height: 1, item: 'laptop' },
  // Front enders: Nils – short black hair, navy sweater, black trousers
  { ...CALM, id: 'nils', skin: 2, skinHex: '#dba57c', style: 'short', hair: '#1c1615', top: 'sweater', clothes: '#1f2a4a', shirt: '#1f2a4a', pants: '#1d1d22', item: 'laptop' },
  // Anders – blond hair swept up, dark glasses, a cream shirt, navy trousers with a dark belt
  { ...CALM, id: 'anders', skin: 0, skinHex: '#f6d2b8', style: 'slickedBack', hair: '#d9a85a', glasses: true, height: 2, width: -1, top: 'shirt', clothes: '#efe6cf', shirt: '#efe6cf', pants: '#24315a', belt: '#2a1f18', item: 'folder' },
  // Bjørn Olof – short light-brown hair and stubble, navy blazer over a dark grey shirt, beige trousers
  { ...CALM, id: 'bjornOlof', skin: 1, skinHex: '#efc4a2', style: 'short', hair: '#8a6a48', beard: 'stubble', beardHex: '#7a5a3a', height: 1, top: 'dress', clothes: '#27304f', shirt: '#4a4a52', pants: '#b9a07c', item: 'folder' },
  // Nathalie – long dark-brown hair with a middle part, a white blouse, a small necklace, light grey trousers
  { ...CALM, id: 'nathalie', skin: 1, skinHex: '#eec29e', style: 'longPart', hair: '#3b2519', width: -1, top: 'blouse', clothes: '#f6f4ef', shirt: '#f6f4ef', necklace: true, pants: '#b8b8be', item: 'folder' },
  // Mona – curly auburn hair to the shoulders, a burgundy dress
  { ...CALM, id: 'mona', skin: 0, skinHex: '#f3cdb2', style: 'curlyBob', hair: '#8a4422', height: -1, top: 'sweater', skirt: true, clothes: '#8e1f30', shirt: '#8e1f30', pants: '#8e1f30', item: 'folder' },
];

/** Boss 2 has no person to vary – one look. */
const PRINTER_BOSS = /** @type {any[]} */ ([{ ...COMMON, skin: 0, style: 'bald', hair: 'black', neck: 'none', clothes: '#d9dde3', shirt: '#93d6a4', accent: '#3a4350', pants: '#2b2f38' }]);

/** Tiny 3 × 5 letters for logos and the printer display. */
const TINY = {
  N: '#.# ### ### ### #.#', Ø: '.## #.# ### #.# ##.', R: '##. #.# ##. #.# #.#', D: '##. #.# #.# #.# ##.', I: '### .#. .#. .#. ###',
  C: '.## #.. #.. #.. .##', S: '.## #.. .#. ..# ##.', T: '### .#. .#. .#. .#.', O: '.#. #.# #.# #.# .#.', P: '##. #.# ##. #.. #..',
  '{': '.## .#. #.. .#. .##', '}': '##. .#. ..# .#. ##.', '!': '.#. .#. .#. ... .#.', ':': '... .#. ... .#. ...', '(': '..# .#. .#. .#. ..#', ')': '#.. .#. .#. .#. #..',
};
function tinyText(r, text, x, y, c) {
  for (const ch of text) {
    const g = TINY[ch];
    if (g) r.stamp(g, x, y, { '#': c });
    x += 4;
  }
}

function palette(v, type) {
  if (type === 'johan') return JOHAN_PALETTE.slice();
  if (type === 'frida' || type === 'friend') return FRIDA_PALETTE.slice();
  /** @type {(number[] | null)[]} */
  const p = new Array(PALETTE_SIZE).fill(null);
  const set = (i, color) => {
    const r = ramp(color);
    p[i] = r[0];
    p[i + 1] = r[1];
    p[i + 2] = r[2];
  };
  set(I.SKIN, v.skinHex ?? SKIN_COLORS[v.skin]);
  set(I.HAIR, HAIR_COLORS[v.hair] ?? v.hair);
  set(I.KL, v.clothes);
  set(I.SHIRT, v.shirt);
  set(I.ACC, v.accent);
  set(I.BELLY, v.pants);
  set(I.SHOES, v.shoes ?? '#2b2220');
  set(I.BELT, v.belt ?? '#2b2220');
  if (type === 'colleague') {
    // Endringsprompt 13: the item follows what the person carries; the eyes and beard can have their own colours
    set(I.ITEM, v.item === 'folder' ? '#6e4325' : '#c3c9d2');
    set(I.BEARD, v.beardHex ?? HAIR_COLORS[v.hair] ?? v.hair);
  } else if (type === 'junior' || type === 'sender') set(I.ITEM, '#c3c9d2');
  else if (type === 'printer') set(I.ITEM, '#ffffff');
  else if (type === 'printerBoss') set(I.ITEM, '#f6f6f0');
  else if (type === 'nordic') set(I.ITEM, '#b58a57');
  else set(I.ITEM, type === 'urgent' ? '#5a3a1e' : '#6e4325');
  set(I.HIJ, v.hijab);
  p[I.OUT] = hex(type === 'urgent' ? '#5a3a00' : '#1d1626');
  p[I.EYE] = hex('#1d1626');
  p[I.MOUTH] = hex('#7a2430');
  p[I.WHITE] = hex('#ffffff');
  p[I.GLASSES] = hex(v.skin >= 5 ? '#d9c27a' : '#2a2a35');
  p[I.GOLD] = hex('#f5cf3a');
  p[I.BLUSH] = hex('#ef7f8e');
  p[I.SWEAT] = hex('#8fd3ff');
  p[I.OUT_LIGHT] = hex('#f2fffb');
  p[I.GRAY] = hex('#9aa3ad');
  p[I.GREEN] = hex('#2fd06a');
  p[I.SCREEN] = hex('#8fd3ff');
  p[I.PURPLE] = hex('#c06bd8');
  p[I.BLUE] = hex('#3aa0ff');
  p[I.IRIS] = hex(v.eyeHex ?? '#1d1626');
  if (type === 'printerBoss') {
    // the cartridge lamps: cyan, magenta, yellow, black
    p[I.BLUE] = hex('#19b5c9');
    p[I.PURPLE] = hex('#e0409a');
    p[I.MOUTH] = hex('#e5484d');
  }
  return p;
}

// ---------- Drawing a single figure ----------

const inE = (x, y, cx, cy, rx, ry) => {
  const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
  return nx * nx + ny * ny <= 1;
};

/**
 * Draws one figure in one frame.
 * @param {keyof typeof TYPES} type
 * @param {Variant} v
 * @param {number} frame 0–3 walk cycle, 4 = happy (thumbs up), 5 + POSE.x = a boss pose (standing still)
 * @param {boolean} [mirror] facing left – the figure is mirrored, but text (logos) is still drawn the right way round
 */
function drawFigure(type, v, frame, mirror = false) {
  const T = TYPES[type];
  const r = new Raster(T.w, T.h);
  /** Text that is stamped on after an eventual mirroring. @type {[string, number, number, number][]} */
  const texts = [];
  const k = T.k;
  const happy = frame === 4;
  const pose = frame >= 5 ? frame - 5 : -1;
  const still = happy || pose >= 0;
  const older = v.age === 'older';
  const legOff = still ? 0 : [0, 1, 0, -1][frame];
  const bob = still || older ? 0 : [0, -1, 0, -1][frame] * (k > 1 ? 2 : 1);
  const arm = still ? 0 : [0, -1, 0, 1][frame] * k;
  /** Friendly face (the playable characters and Johan) instead of a frustrated lawyer. */
  const friendly = type === 'nordic' && pose !== POSE.sad;
  /** Endringsprompt 13: a person (the elite lawyers) can have their own clothes and item instead of the type's. */
  const clothes = v.top ?? T.clothes;
  const item = v.item ?? T.item;
  /** An elite lawyer (a real colleague): own beard colour, glasses and a smaller laptop. */
  const own = type === 'colleague';

  const bottom = T.h - T.margin;
  const legs = T.legs + v.height;
  const legsTop = bottom - T.shoes - legs + 1;
  const kb = T.kb + v.width * 2;
  const kTop = legsTop - T.kh + bob;
  const kV = T.w / 2 - kb / 2, kH = T.w / 2 + kb / 2; // body from kV to kH-1
  const cx = T.w / 2, cy = kTop - T.ry + 2 + (older ? 1 : 0);
  const rx = T.rx, ry = T.ry;
  const H = I.HAIR;

  /** Hair with simple shading. */
  const hairPx = (x, y) => {
    const rightSide = x + 0.5 > cx + rx * 0.35;
    const top = y + 0.5 < cy - ry * 0.75 && x + 0.5 < cx - rx * 0.05 && x + 0.5 > cx - rx * 0.7;
    r.px(x, y, top ? H + 2 : rightSide ? H + 1 : H);
  };
  const hairArea = (pred, x0, y0, x1, y1) => {
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) if (pred(x, y)) hairPx(x, y);
  };
  /** Lock of hair at the top of the head (cut = how far down the fringe goes), with sides down to «sides». */
  const cap = (cut, sides, extra = 1) => {
    hairArea((x, y) => {
      if (!inE(x, y, cx, cy, rx + extra, ry + extra)) return false;
      if (y + 0.5 <= cy - ry * cut) return true;
      return Math.abs(x + 0.5 - cx) >= rx - 1.2 * k && y + 0.5 <= cy + sides;
    }, cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry);
  };
  /** Face pixel in «face units» (scaled by k). */
  const f = (x, y, c) => r.rect(cx + x * k, cy + y * k, k, k, c);

  // 1. Hair behind the head
  if (v.style === 'longCurly' || v.style === 'curlyBob') {
    // Endringsprompt 13: curly hair down to the shoulders (curlyBob) or well past them (longCurly), with a ragged edge
    const lenPx = v.style === 'longCurly' ? ry + Math.round(ry * 1.1) : ry + Math.round(ry * 0.4);
    const wide = v.style === 'longCurly' ? 2.5 : 2;
    hairArea((x, y) => {
      const dx = Math.abs(x + 0.5 - cx), dy = y + 0.5 - (cy - 1);
      if (dy < 0) return false;
      const edge = rx + wide - (dy > lenPx - 3 ? (dy - (lenPx - 3)) * 0.8 : 0) - ((x + y) % 3 === 0 ? 0.8 : 0);
      return dx <= edge && dy <= lenPx - ((x * 5 + y) % 4 === 0 ? 1 : 0);
    }, cx - rx - 4, cy - 1, cx + rx + 4, cy + lenPx + 1);
  } else if (v.style === 'long' || v.style === 'longPart') {
    hairArea((x, y) => x >= cx - rx - 1 && x < cx + rx + 1 && y >= cy - 1 && y <= cy + ry + Math.round(ry * 0.9), cx - rx - 1, cy - 1, cx + rx + 1, cy + 2 * ry);
  } else if (v.style === 'afro') {
    hairArea((x, y) => inE(x, y, cx, cy - ry * 0.3, rx + 3 * k, ry + 2 * k), cx - rx - 4 * k, cy - 2 * ry, cx + rx + 4 * k, cy + ry);
  } else if (v.style === 'ponytail') {
    hairArea((x, y) => inE(x, y, cx + rx + 1 * k, cy + 1 * k, 2 * k, 4 * k), cx + rx - 2 * k, cy - 4 * k, cx + rx + 4 * k, cy + 6 * k);
    r.rect(cx + rx - 1 * k, cy - 3 * k, 2 * k, k, I.ACC);
  } else if (v.style === 'bun') {
    hairArea((x, y) => inE(x, y, cx, cy - ry - 0.5 * k, 3 * k, 2.5 * k), cx - 4 * k, cy - ry - 4 * k, cx + 4 * k, cy - ry + 2 * k);
  } else if (v.style === 'pulledBack') {
    // Elite lawyers: hair pulled back into a small knot that peeks out behind the head
    hairArea((x, y) => inE(x, y, cx + rx - 0.5, cy - ry * 0.35, 2.2, 2.4), cx + rx - 3, cy - ry - 2, cx + rx + 3, cy + 1);
  }

  // 2. Legs and shoes (or skirt)
  const bb = Math.max(2, Math.floor(kb * 0.3));
  const lLeg = Math.floor(kV + 1), rLeg = Math.ceil(kH - 1 - bb);
  const drawLegs = (x, off) => {
    const lengthPx = legs + off;
    const color = v.skirt ? I.BELLY + 1 : I.BELLY;
    r.rect(x, legsTop, bb, lengthPx - (off < 0 ? 0 : 0), color);
    r.rect(x + bb - 1, legsTop, 1, lengthPx, color + (v.skirt ? 0 : 1));
    const shoesY = legsTop + lengthPx;
    r.rect(x - (x < cx ? 1 : 0), shoesY, bb + 1, T.shoes, I.SHOES);
    r.rect(x - (x < cx ? 1 : 0), shoesY, bb + 1, 1, I.SHOES + 2);
  };
  drawLegs(lLeg, Math.min(0, legOff) === legOff ? legOff : legOff);
  drawLegs(rLeg, -legOff);
  if (v.skirt) {
    const sh = Math.round(legs * 0.55);
    for (let y = 0; y < sh; y++) r.rect(kV - Math.floor(y / 2), legsTop + y, kb + Math.floor(y / 2) * 2, 1, y === sh - 1 ? I.BELLY + 1 : I.BELLY);
  } else {
    r.rect(kV + 1, legsTop, kb - 2, 1, I.BELLY);
  }

  // 3. Body and clothes
  const body = type === 'junior' ? I.SHIRT : I.KL;
  const bodyColor = type === 'junior' ? (x) => (x === Math.floor(kH - 1) ? I.KL + 1 : x === Math.floor(kV) ? I.KL + 2 : I.KL) : (x) => (x >= kH - 2 ? I.KL + 1 : x === Math.floor(kV) ? I.KL + 2 : I.KL);
  for (let y = kTop; y < legsTop + 1; y++) {
    for (let x = Math.floor(kV); x < kH; x++) {
      const corner = y === kTop && (x === Math.floor(kV) || x === Math.floor(kH - 1));
      if (corner) continue;
      r.px(x, y, y === legsTop ? I.KL + 1 : bodyColor(x));
    }
  }
  void body;
  if (clothes === 'dress') {
    // jacket lapels (V) with shirt
    const vh = Math.round(T.kh * 0.5);
    for (let y = 0; y < vh; y++) {
      const b = Math.max(0, Math.round((vh - y) * (k > 1 ? 1.6 : 1)));
      if (b > 0) r.rect(cx - b / 2, kTop + y, b, 1, I.SHIRT);
    }
    r.px(cx - 1, kTop + vh + 1, I.KL + 1);
    r.px(cx - 1, kTop + vh + 3, I.KL + 1);
    if (k > 1) {
      r.rect(cx - 1, kTop + vh + 2, 2, 2, I.KL + 1);
      r.rect(cx - 1, kTop + vh + 6, 2, 2, I.KL + 1);
    }
  } else if (clothes === 'cardigan') {
    r.rect(cx - 1, kTop, 2, T.kh, I.SHIRT);
    r.px(cx + 1, kTop + 3, I.KL + 1);
    r.px(cx + 1, kTop + 6, I.KL + 1);
  } else if (clothes === 'shirt') {
    // shirt (uses the clothes color) with collar and button row
    r.px(cx - 2, kTop, I.SHIRT + 2);
    r.px(cx + 1, kTop, I.SHIRT + 2);
    r.px(cx - 1, kTop, I.SKIN);
    r.px(cx, kTop, I.SKIN);
    r.px(cx - 1, kTop + 3, I.KL + 1);
    r.px(cx - 1, kTop + 5, I.KL + 1);
  } else if (clothes === 'sweater') {
    // sweater with round neck
    r.rect(cx - 2, kTop, 4, 1, I.KL + 1);
  } else if (clothes === 'zip') {
    // Endringsprompt 13: a quarter-zip sweater with a shirt collar peeking out
    // (the chin covers the top two rows in the middle, so the collar sits just under it)
    r.rect(cx - 3, kTop + 2, 2, 1, I.SHIRT);
    r.rect(cx + 1, kTop + 2, 2, 1, I.SHIRT);
    r.rect(cx - 1, kTop + 2, 2, 1, I.KL + 1);
    r.rect(cx - 1, kTop + 3, 1, 3, I.GRAY);
  } else if (clothes === 'knitPolo') {
    // Endringsprompt 13: a knitted polo – a small collar and a short button placket
    r.rect(cx - 3, kTop + 2, 2, 1, I.KL + 2);
    r.rect(cx + 1, kTop + 2, 2, 1, I.KL + 2);
    r.rect(cx - 1, kTop + 2, 2, 1, I.SKIN);
    r.rect(cx - 1, kTop + 3, 1, 3, I.KL + 1);
  } else if (clothes === 'blouse') {
    // Endringsprompt 13: a loose blouse with a small V at the neck and a row of buttons
    // (the chin covers the top two rows in the middle, so the V goes a little lower than a collar)
    r.rect(cx - 2, kTop, 4, 3, I.SKIN);
    r.rect(cx - 1, kTop + 3, 2, 1, I.SKIN);
    r.px(cx - 1, kTop + 5, I.KL + 1);
    r.px(cx - 1, kTop + 8, I.KL + 1);
  } else if (clothes === 'polo') {
    // The Nørdic consultant's polo shirt: collar, button placket, own logo «{N}» and the name across the chest
    r.rect(cx - 6, kTop, 4, 2, I.KL + 2);
    r.rect(cx + 2, kTop, 4, 2, I.KL + 1);
    r.rect(cx - 2, kTop, 4, 1, I.SKIN);
    r.rect(cx - 1, kTop + 1, 2, 5, I.KL + 1);
    r.px(cx - 1, kTop + 2, I.ACC);
    r.px(cx - 1, kTop + 4, I.ACC);
    texts.push(['{N}', kV + 3, kTop + 2, I.ACC], ['NØRDIC', cx - 12, kTop + 9, I.ACC]);
    r.rect(kV, legsTop - 1, kb, 2, I.KL + 1);
  }
  // Endringsprompt 13: a checked pattern (a plaid shirt or a check blazer) in the accent colour, and a small necklace
  if (v.pattern === 'plaid' || v.pattern === 'check') {
    const step = v.pattern === 'plaid' ? 3 : 4;
    for (let y = kTop + 1; y < legsTop; y++) for (let x = Math.floor(kV) + 1; x < kH - 1; x++) {
      const c = r.get(x, y);
      if (c !== I.KL && c !== I.KL + 1 && c !== I.KL + 2) continue;
      const row = (y - kTop) % step === 0, col = (x - Math.floor(kV)) % step === 0;
      if (row || col) r.px(x, y, row && col ? I.ACC + 1 : v.pattern === 'plaid' && row ? I.SHIRT : I.ACC);
    }
  }
  if (v.necklace) {
    r.px(cx - 2, kTop + 2, I.GOLD);
    r.px(cx + 1, kTop + 2, I.GOLD);
    r.rect(cx - 1, kTop + 3, 2, 1, I.GOLD);
  }
  // Tie or scarf
  if (v.neck === 'tie') {
    const lengthPx = Math.round(T.kh * 0.6);
    r.rect(cx - k, kTop, 2 * k, k, I.ACC + 1);
    r.rect(cx - k, kTop + k, 2 * k, lengthPx - k, I.ACC);
    r.rect(cx, kTop + k, k, lengthPx - k, I.ACC + 1);
  } else if (v.neck === 'scarf') {
    r.rect(kV + 1, kTop, kb - 2, 2 * k, I.ACC);
    r.rect(kV + 1, kTop + k, kb - 2, k, I.ACC + 1);
    r.rect(kV + 2 * k, kTop + 2 * k, 2 * k, 3 * k, I.ACC);
    r.rect(kV + 3 * k, kTop + 2 * k, k, 3 * k, I.ACC + 1);
  }

  // 4. Arms and things in the hands
  const ab = T.arm;
  const armLength = T.kh - 1;
  const hand = 2 * k;
  const sleeveColor = I.KL;
  const drawArm = (x, dy) => {
    const y0 = kTop + 1;
    r.rect(x, y0, ab, armLength - hand + dy, sleeveColor);
    r.rect(x + ab - 1, y0, 1, armLength - hand + dy, sleeveColor + 1);
    r.rect(x, y0 + armLength - hand + dy, ab, hand, I.SKIN);
    r.rect(x + ab - 1, y0 + armLength - hand + dy, 1, hand, I.SKIN + 1);
    return y0 + armLength + dy;
  };
  const lArmX = Math.floor(kV) - ab, rArmX = Math.ceil(kH);
  if (item === 'laptop' && pose < 0) {
    // laptop under right arm
    const ly = kTop + 3 * k;
    r.rect(rArmX - 3 * k, ly, ab + 6 * k, 2 * k, I.ITEM);
    r.rect(rArmX - 3 * k, ly, ab + 6 * k, k, I.ITEM + 2);
    r.rect(rArmX - 3 * k, ly + 2 * k, ab + 6 * k, 1, I.ITEM + 1);
  }
  /** Sleeve (with shadow on the right edge) and a hand at the end. */
  const sleeve = (x, y, w, h) => {
    r.rect(x, y, w, h, sleeveColor);
    r.rect(x + w - 1, y, 1, h, sleeveColor + 1);
  };
  const handAt = (x, y) => {
    r.rect(x, y, hand, hand, I.SKIN);
    r.rect(x + hand - 1, y, 1, hand, I.SKIN + 1);
  };
  let rHandBottom = 0;
  if (type === 'nordic' && pose === POSE.raise) {
    // hand on the headset («Du er nummer 47 i køen»)
    drawArm(lArmX, 0);
    sleeve(rArmX, cy + 4, ab, kTop - cy - 3);
    handAt(rArmX - 2, cy - 1);
    rHandBottom = kTop;
  } else if (type === 'nordic' && pose === POSE.point) {
    // lifts the ticket box up to the chin («Saken er sendt videre»)
    const by = kTop - 3;
    sleeve(lArmX, kTop + 1, ab, 6);
    sleeve(rArmX, kTop + 1, ab, 6);
    r.rect(cx - 12, by, 24, 11, I.ITEM);
    r.rect(cx - 12, by, 24, 2, I.ITEM + 2);
    r.rect(cx + 10, by, 2, 11, I.ITEM + 1);
    r.rect(cx - 7, by + 4, 14, 4, I.GOLD);
    r.rect(cx - 5, by + 5, 10, 1, I.OUT);
    handAt(cx - 14, by + 4);
    handAt(cx + 10, by + 4);
    rHandBottom = by + 11;
  } else if (type === 'nordic' && pose === POSE.clap) {
    // takes the headset off and holds it out («Vi ringer deg tilbake»)
    drawArm(lArmX, 0);
    sleeve(rArmX, kTop + 2, 12, ab - 1);
    handAt(rArmX + 12, kTop + 2);
    r.rect(rArmX + 11, kTop - 8, 2, 10, I.GRAY);
    r.rect(rArmX + 18, kTop - 8, 2, 10, I.GRAY);
    r.rect(rArmX + 11, kTop - 9, 9, 2, I.GRAY);
    r.rect(rArmX + 9, kTop - 2, 4, 5, I.EYE);
    r.rect(rArmX + 18, kTop - 2, 4, 5, I.EYE);
    rHandBottom = kTop + 2 + ab;
  } else if (pose === POSE.crossed || pose === POSE.sad) {
    // arms crossed over the chest: upper arms down the sides, forearms across
    const by = kTop + Math.round(T.kh * 0.4);
    sleeve(lArmX, kTop + 1, ab, by - kTop + ab - 1);
    sleeve(rArmX, kTop + 1, ab, by - kTop + ab - 1);
    sleeve(lArmX + 1, by + 2, rArmX - lArmX + ab - 2, ab - 1);
    sleeve(lArmX + 2, by, rArmX - lArmX - 4, ab - 2);
    r.rect(lArmX + 2, by + ab - 2, rArmX - lArmX - 4, 1, sleeveColor + 1);
    handAt(lArmX + ab, by - 1);
    handAt(rArmX - hand, by + 2);
    rHandBottom = by + ab;
  } else if (pose === POSE.clap) {
    // hands together in front of the chest
    const hy = kTop + Math.round(T.kh * 0.45);
    sleeve(lArmX, kTop + 1, ab, hy - kTop);
    sleeve(rArmX, kTop + 1, ab, hy - kTop);
    sleeve(lArmX + ab - 1, hy - 1, cx - lArmX - ab, ab - 2);
    sleeve(cx + 1, hy - 1, rArmX - cx, ab - 2);
    r.rect(cx - hand, hy - hand, 2 * hand, hand + 2, I.SKIN);
    r.rect(cx, hy - hand, 1, hand + 2, I.SKIN + 1);
    rHandBottom = hy + 2;
  } else if (pose === POSE.point) {
    // left arm down, right arm straight out with a pointing finger
    drawArm(lArmX, 0);
    const py = kTop + 2;
    sleeve(rArmX, py, 14, ab - 1);
    handAt(rArmX + 14, py);
    r.rect(rArmX + 14 + hand, py, 2 * k, k, I.SKIN);
    rHandBottom = py + ab;
  } else if (pose === POSE.raise) {
    // right arm raised above the head (holding up the calendar)
    drawArm(lArmX, 0);
    const top = kTop - 18;
    sleeve(rArmX, top + hand, ab, kTop - top);
    handAt(rArmX + 1, top);
    rHandBottom = top + hand;
  } else {
    if (!happy) drawArm(lArmX, arm);
    rHandBottom = drawArm(rArmX, -arm);
  }
  if (item === 'folder') {
    const mb = 6 * k, mh = 5 * k;
    const mx = rArmX + Math.floor(ab / 2) - Math.floor(mb / 2), my = rHandBottom + k;
    r.rect(mx + 2 * k, my - k, mb - 4 * k, k, I.ITEM + 1);
    r.rect(mx, my, mb, mh, I.ITEM);
    r.rect(mx, my, mb, k, I.ITEM + 2);
    r.rect(mx, my + mh - k, mb, k, I.ITEM + 1);
    r.rect(mx + mb / 2 - k / 2, my + k, k, k, I.GOLD);
  } else if (item === 'paper') {
    // stack of papers in front of the body, held with both hands
    const py = kTop + T.kh - 6;
    for (let i = 0; i < 3; i++) r.rect(kV + 1 + (i % 2), py + i, kb - 3, 1, I.ITEM);
    r.rect(kV + 1, py + 3, kb - 2, 3, I.ITEM);
    r.rect(kV + 2, py + 4, kb - 5, 1, I.GRAY);
    r.rect(kV + 1, py + 6, kb - 2, 1, I.ITEM + 1);
    r.rect(kV, py + 3, 2, 2, I.SKIN);
    r.rect(kH - 2, py + 3, 2, 2, I.SKIN);
  } else if (item === 'openLaptop' && own) {
    // Elite lawyers: a smaller open laptop held low, so the person's own clothes stay visible above it
    const ly = kTop + Math.round(T.kh * 0.45);
    r.rect(cx - 4, ly, 8, 5, I.ITEM);
    r.rect(cx - 4, ly, 8, 1, I.ITEM + 2);
    r.rect(cx + 3, ly + 1, 1, 4, I.ITEM + 1);
    r.px(cx - 1, ly + 2, I.PURPLE);
    r.rect(cx - 6, ly + 2, 2, 2, I.SKIN);
    r.rect(cx + 4, ly + 2, 2, 2, I.SKIN);
  } else if (item === 'openLaptop') {
    // open laptop held in front of the chest (the lid faces us)
    const ly = kTop + 1;
    r.rect(cx - 6, ly, 12, 7, I.ITEM);
    r.rect(cx - 6, ly, 12, 1, I.ITEM + 2);
    r.rect(cx + 5, ly + 1, 1, 6, I.ITEM + 1);
    r.rect(cx - 6, ly + 7, 12, 1, I.ITEM + 1);
    r.rect(cx - 1, ly + 3, 2, 2, I.PURPLE);
    r.rect(cx - 7, ly + 5, 2, 2, I.SKIN);
    r.rect(cx + 5, ly + 5, 2, 2, I.SKIN);
  }

  // 5. Head
  r.ball(cx, cy, rx, ry, I.SKIN, I.SKIN + 1, I.SKIN + 2);
  if (v.style === 'hijab') {
    for (let y = cy - ry - 2; y <= cy + ry + 2; y++) {
      for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
        if (!inE(x, y, cx, cy + 0.5 * k, rx + 1.5, ry + 1.5)) continue;
        const opening = inE(x, y, cx, cy + 1 * k, rx - 1.3 * k, ry - 0.6 * k) && y + 0.5 >= cy - ry * 0.45;
        if (!opening) r.px(x, y, x + 0.5 > cx + rx * 0.4 ? I.HIJ + 1 : y + 0.5 < cy - ry * 0.6 && x + 0.5 < cx ? I.HIJ + 2 : I.HIJ);
      }
    }
    r.rect(kV - 1, kTop, kb + 2, 3 * k, I.HIJ);
    r.rect(kH - 1, kTop, 2, 3 * k, I.HIJ + 1);
  }

  // 6. Beard (Endringsprompt 13: the elite lawyers have their own beard colour, and a short stubble)
  const beardPx = (x, y) => (own ? r.px(x, y, x + 0.5 > cx + rx * 0.35 ? I.BEARD + 1 : I.BEARD) : hairPx(x, y));
  if (v.beard === 'beard') {
    for (let y = cy; y <= cy + ry + 1; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      if (inE(x, y, cx, cy, rx, ry + 0.8 * k) && y + 0.5 >= cy + ry * 0.25 && Math.abs(x + 0.5 - cx) <= rx - 0.5) beardPx(x, y);
    }
  } else if (v.beard === 'stubble') {
    for (let y = cy; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      if (inE(x, y, cx, cy, rx, ry) && y + 0.5 >= cy + ry * 0.4 && Math.abs(x + 0.5 - cx) <= rx - 1 && (x + y) % 2 === 0) r.px(x, y, I.BEARD + 1);
    }
  }

  // 7. Face
  const ex = Math.round((rx / k) * 0.45);
  const eyeL = -ex, eyeR = ex - 1;
  if (!happy) {
    // (Endringsprompt 13: a person with coloured eyes gets the colour in the lower eye pixel)
    f(eyeL, 0, I.EYE);
    f(eyeL, 1, v.eyeHex ? I.IRIS : I.EYE);
    f(eyeR, 0, I.EYE);
    f(eyeR, 1, v.eyeHex ? I.IRIS : I.EYE);
    if (k > 1) {
      r.px(cx + eyeL * k, cy, I.WHITE);
      r.px(cx + eyeR * k, cy, I.WHITE);
    }
  }
  if (friendly && !happy) {
    // Nørdic: brows, a warm closed smile (thin line) and smile lines
    for (const ox of [eyeL, eyeR]) r.rect(cx + (ox - 1) * k + 1, cy - 2 * k, 3 * k - 1, 1, H + 1);
    r.px(cx - 4, cy + 5, I.MOUTH);
    r.rect(cx - 3, cy + 6, 6, 1, I.MOUTH);
    r.px(cx + 3, cy + 5, I.MOUTH);
    r.px(cx - 6, cy + 4, I.SKIN + 1);
    r.px(cx + 5, cy + 4, I.SKIN + 1);
  } else if (pose === POSE.sad) {
    // disappointed: brows raised in the middle, mouth turned down
    f(eyeL - 1, -2, I.EYE);
    f(eyeL, -3, I.EYE);
    f(eyeR + 1, -2, I.EYE);
    f(eyeR, -3, I.EYE);
    f(-1, 3, I.MOUTH);
    f(0, 3, I.MOUTH);
    f(-2, 4, I.MOUTH);
    f(1, 4, I.MOUTH);
  } else if (v.face === 'calm' && !happy) {
    // Endringsprompt 13: the elite lawyers are real colleagues – a calm, friendly face (straight brows, small mouth)
    // instead of the frustrated one, so nobody is drawn as angry
    for (const ox of [eyeL, eyeR]) r.rect(cx + (ox - 1) * k + (ox === eyeL ? 1 : 0), cy - 2 * k, 2 * k, 1, H + 1);
    f(-1, 3, I.MOUTH);
    f(0, 3, I.MOUTH);
  } else if (!happy) {
    // stressed and frustrated: furrowed brows and mouth corners down
    f(eyeL - 1, -3, I.EYE);
    f(eyeL, -2, I.EYE);
    f(eyeR + 1, -3, I.EYE);
    f(eyeR, -2, I.EYE);
    f(-1, 3, I.MOUTH);
    f(0, 3, I.MOUTH);
    f(-2, 4, I.MOUTH);
    f(1, 4, I.MOUTH);
    if (v.sweat) {
      r.rect(cx + rx - 1, cy - ry + 3 * k, k, 2 * k, I.SWEAT);
      r.rect(cx + rx - 1, cy - ry + 2 * k, k, k, I.WHITE);
    }
  } else {
    // happy: closed, smiling eyes, big smile and red cheeks
    f(eyeL, 0, I.EYE);
    f(eyeL - 1, 1, I.EYE);
    f(eyeL + 1, 1, I.EYE);
    f(eyeR, 0, I.EYE);
    f(eyeR - 1, 1, I.EYE);
    f(eyeR + 1, 1, I.EYE);
    f(-2, 3, I.MOUTH);
    f(-1, 3, I.WHITE);
    f(0, 3, I.WHITE);
    f(1, 3, I.MOUTH);
    f(-1, 4, I.MOUTH);
    f(0, 4, I.MOUTH);
    f(eyeL - 2, 2, I.BLUSH);
    f(eyeR + 2, 2, I.BLUSH);
  }
  if (v.beard === 'moustache') {
    f(-2, 2, H);
    f(-1, 2, H + 1);
    f(0, 2, H + 1);
    f(1, 2, H);
  } else if (own && v.beard === 'beard') {
    // a full beard on an elite lawyer has a moustache over the mouth
    for (let x = -2; x <= 1; x++) f(x, 2, x === 1 ? I.BEARD + 1 : I.BEARD);
  }

  // 8. Hair in front
  switch (v.style) {
    case 'short': cap(0.35, -1); break;
    case 'bob': cap(0.3, ry * 0.6); break;
    case 'long': cap(0.3, ry); break;
    case 'longPart':
      // Endringsprompt 13: long hair with a middle part
      cap(0.28, ry, 1.1);
      r.rect(cx - 1, cy - ry - 1, 1, Math.round(ry * 0.5), I.SKIN + 1);
      break;
    case 'longCurly':
    case 'curlyBob':
      // Endringsprompt 13: the curly top for the curly hair that falls to (or past) the shoulders
      hairArea((x, y) => {
        const inside = inE(x, y, cx, cy, rx + 1.6, ry + 1.6) || (inE(x, y, cx, cy, rx + 2.4, ry + 2.4) && (x + y) % 3 === 0);
        if (!inside) return false;
        return y + 0.5 <= cy - ry * 0.3 || (Math.abs(x + 0.5 - cx) >= rx - 1.4 * k && y + 0.5 <= cy + 3);
      }, cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + 4);
      for (let y = cy - ry - 2; y < cy + ry; y += 2) for (let x = cx - rx - 3; x < cx + rx + 3; x += 3) if (r.get(x + (y % 4 === 0 ? 1 : 0), y) === H) r.px(x + (y % 4 === 0 ? 1 : 0), y, H + 1);
      break;
    case 'ponytail': cap(0.35, -1); break;
    case 'bun': cap(0.4, -2); break;
    case 'pulledBack':
      // smooth hair pulled back: covers the top of the head, short at the sides, a light streak where it is combed
      cap(0.42, -1, 1);
      for (let x = cx - rx + 2; x < cx + rx - 1; x += 2) r.px(x, cy - ry + 1, H + 2);
      break;
    case 'curly':
      hairArea((x, y) => {
        const inside = inE(x, y, cx, cy, rx + 1.4, ry + 1.4) || (inE(x, y, cx, cy, rx + 2.4, ry + 2.4) && (x + y) % 3 === 0);
        if (!inside) return false;
        return y + 0.5 <= cy - ry * 0.2 || (Math.abs(x + 0.5 - cx) >= rx - 1.2 * k && y + 0.5 <= cy + 1);
      }, cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + 2);
      for (let y = cy - ry - 2; y < cy; y += 2) for (let x = cx - rx; x < cx + rx; x += 3) if (r.get(x + (y % 4 === 0 ? 1 : 0), y) === H) r.px(x + (y % 4 === 0 ? 1 : 0), y, H + 1);
      break;
    case 'afro':
      cap(0.45, -1, 1.5);
      for (let y = cy - 2 * ry; y < cy + ry; y += 2) for (let x = cx - rx - 4 * k; x < cx + rx + 4 * k; x += 3) if (r.get(x + (y % 4 === 0 ? 1 : 0), y) === H) r.px(x + (y % 4 === 0 ? 1 : 0), y, H + 1);
      break;
    case 'braids': {
      cap(0.35, -1);
      r.rect(cx - 1, cy - ry - 1, 1, Math.round(ry * 0.5), H + 1);
      const top = cy - 1, lengthPx = ry + 3 * k;
      for (const x of [cx - rx - 1, cx + rx - 2 * k + 1]) {
        for (let y = 0; y < lengthPx; y++) r.rect(x, top + y, 2 * k, 1, Math.floor(y / (2 * k)) % 2 ? H + 1 : H);
        r.rect(x, top + lengthPx, 2 * k, k, I.ACC);
      }
      break;
    }
    case 'fringe':
      // tousled hair with a fringe down toward the brows
      cap(0.18, -1, 1.2);
      for (const [dx, dy] of [[-4, -1], [-1, -2], [2, -1], [4, 0]]) r.px(cx + dx, cy - ry - 1 + dy + 1, H);
      r.px(cx - 3, cy - 2, H + 1);
      r.px(cx + 1, cy - 2, H + 1);
      break;
    case 'slickedBack':
      // light hair with volume, swept back, short sides
      cap(0.5, -2, 1);
      hairArea((x, y) => inE(x, y, cx - 0.5, cy - ry + 0.5, rx * 0.85, 2.6), cx - rx, cy - ry - 3, cx + rx, cy - ry + 3);
      for (let x = cx - rx + 2; x < cx + rx - 2; x += 3) r.px(x, cy - ry, H + 2);
      break;
    case 'middlePart':
      // black hair with a middle part and a fringe falling to the sides
      cap(0.25, 0, 1.1);
      r.rect(cx - 1, cy - ry, 1, Math.round(ry * 0.6), I.SKIN + 1);
      r.px(cx, cy - ry + 1, H + 2);
      r.px(cx - 2, cy - ry + 1, H + 2);
      break;
    case 'waves':
      // auburn, wavy hair
      hairArea((x, y) => {
        const inside = inE(x, y, cx, cy, rx + 1.6, ry + 1.6) || (inE(x, y, cx, cy, rx + 2.3, ry + 2.3) && (x * 3 + y) % 4 === 0);
        if (!inside) return false;
        return y + 0.5 <= cy - ry * 0.3 || (Math.abs(x + 0.5 - cx) >= rx - 1.3 && y + 0.5 <= cy);
      }, cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + 1);
      for (let y = cy - ry - 1; y < cy - 1; y += 2) for (let x = cx - rx; x < cx + rx; x += 3) if (r.get(x + ((y >> 1) & 1), y) === H) r.px(x + ((y >> 1) & 1), y, H + 2);
      break;
    case 'bald':
      for (let y = cy - 2 * k; y <= cy + 1; y++) for (let x = cx - rx; x < cx + rx; x++) {
        if (inE(x, y, cx, cy, rx + 0.6, ry) && Math.abs(x + 0.5 - cx) >= rx - 1.2 * k) hairPx(x, y);
      }
      r.rect(cx - Math.round(rx * 0.5), cy - ry + 1 * k, 2 * k, k, I.SKIN + 2);
      break;
    default:
      break;
  }

  // 9. Glasses and earrings
  if (v.glasses && own && k === 1) {
    // Elite lawyers (follow-up to Endringsprompt 13): a 4 × 4 frame with the eye and a light lens pixel inside, so the
    // glasses read as glasses and not as sunglasses at 1×
    for (const ox of [eyeL, eyeR]) {
      const x0 = cx + ox - 1;
      r.rect(x0, cy - 1, 4, 1, I.GLASSES);
      r.rect(x0, cy + 2, 4, 1, I.GLASSES);
      r.rect(x0, cy, 1, 2, I.GLASSES);
      r.rect(x0 + 3, cy, 1, 2, I.GLASSES);
      if (!happy) r.rect(cx + ox + 1, cy, 1, 2, I.OUT_LIGHT);
    }
    r.px(cx, cy, I.GLASSES);
  } else if (v.glasses) {
    // Thin frame (1 pixel) around each eye, and a bridge between
    let lEdge = 0, rEdge = 0;
    for (const ox of [eyeL, eyeR]) {
      const x0 = cx + (ox - 1) * k, x1 = cx + (ox + 2) * k - 1;
      const y0 = cy - k, y1 = cy + 3 * k - 1;
      r.rect(x0, y0, x1 - x0 + 1, 1, I.GLASSES);
      r.rect(x0, y1, x1 - x0 + 1, 1, I.GLASSES);
      r.rect(x0, y0, 1, y1 - y0 + 1, I.GLASSES);
      r.rect(x1, y0, 1, y1 - y0 + 1, I.GLASSES);
      if (ox === eyeL) lEdge = x1;
      else rEdge = x0;
    }
    r.rect(lEdge, cy - k, rEdge - lEdge, 1, I.GLASSES);
  }
  if (v.earrings) {
    r.rect(cx - rx - (k > 1 ? 1 : 0), cy + 2 * k, k, k, I.GOLD);
    r.rect(cx + rx - 1, cy + 2 * k, k, k, I.GOLD);
  }
  // The Nørdic consultant's headset: band over the head, ear cups and a microphone toward the mouth
  if (type === 'nordic' && pose !== POSE.clap) {
    for (let x = cx - rx; x < cx + rx; x++) {
      const nx = (x + 0.5 - cx) / (rx + 0.5);
      r.px(x, Math.round(cy - Math.sqrt(Math.max(0, 1 - nx * nx)) * (ry + 1)), I.GRAY);
    }
    r.rect(cx - rx - 2, cy - 2, 4, 7, I.EYE);
    r.rect(cx - rx - 1, cy - 1, 2, 5, I.GRAY);
    r.rect(cx + rx - 2, cy - 2, 4, 7, I.EYE);
    r.rect(cx + rx - 1, cy - 1, 2, 5, I.GRAY);
    r.rect(cx - rx + 1, cy + 6, 8, 1, I.EYE);
    r.rect(cx - rx + 8, cy + 5, 3, 3, I.GRAY);
  }

  // 10. Happy: thumbs up with left arm
  if (happy) {
    const ax = lArmX;
    const topY = cy - ry + 1;
    const bottomY = kTop + 3;
    r.rect(ax, topY + 3 * k, ab, bottomY - topY - 3 * k, sleeveColor);
    r.rect(ax + ab - 1, topY + 3 * k, 1, bottomY - topY - 3 * k, sleeveColor + 1);
    // fist and thumb
    r.rect(ax - k, topY, ab + k, 3 * k, I.SKIN);
    r.rect(ax + ab - 1, topY, 1, 3 * k, I.SKIN + 1);
    r.rect(ax, topY - 2 * k, k, 2 * k, I.SKIN);
    r.rect(ax, topY - 2 * k, k, k, I.SKIN + 2);
  }


  finishText(r, texts, mirror);
  r.outline(I.OUT);
  return r;
}

/**
 * Boss 2, Multifunksjonsmonsteret (the multifunction monster): a big office printer (about 64 × 64) on small legs,
 * with an angry face on its display, paper trays that clatter when it walks, and blinking warning lamps.
 * frame: 0–3 walk, 4 happy (smiley, green lamps, waves a sheet of paper as a thumbs up), 5 + POSE.x = poses:
 * point = the lamps light up in CMYK (cartridges coming), raise = shakes and «warms up» (print job),
 * clap = paper jam («STOPP» on the display), sad = disappointed, crossed = idle.
 */
function drawPrinterBoss(frame, mirror = false) {
  const r = new Raster(64, 64);
  /** @type {[string, number, number, number][]} */
  const texts = [];
  const happy = frame === 4;
  const pose = frame >= 5 ? frame - 5 : -1;
  const walk = frame < 4 ? frame : 0;
  const bob = walk === 1 || walk === 3 ? -1 : 0;
  const x0 = 6, w = 52, top = 16 + bob, h = 33;
  // small legs (the front pair, alternating)
  const legY = top + h;
  const lo = frame < 4 ? [0, 2, 0, -2][walk] : 0;
  for (const [lx, off] of [[13, lo], [44, -lo]]) {
    r.rect(lx, legY, 5, 8 + Math.min(0, off), I.BELLY);
    r.rect(lx + 4, legY, 1, 8 + Math.min(0, off), I.BELLY + 1);
    r.rect(lx - 1, legY + 8 + Math.min(0, off), 7, 3, I.SHOES);
  }
  // the body
  r.rect(x0, top, w, h, I.KL);
  r.rect(x0 + w - 4, top, 4, h, I.KL + 1);
  r.rect(x0, top, w, 2, I.KL + 2);
  r.rect(x0, top + h - 2, w, 2, I.KL + 1);
  // the lid with sheets sticking out of the output tray
  r.rect(x0 + 3, top - 4, w - 6, 4, I.KL + 1);
  r.rect(x0 + 3, top - 4, w - 6, 1, I.KL + 2);
  r.rect(x0 + 12, top - 9, 22, 6, I.ITEM);
  r.rect(x0 + 14, top - 11, 18, 3, I.ITEM);
  r.rect(x0 + 15, top - 8, 14, 1, I.GRAY);
  r.rect(x0 + 15, top - 6, 10, 1, I.GRAY);
  // the display (green LCD) with the face
  const dx = x0 + 5, dy = top + 4, dw = 28, dh = 14;
  r.rect(dx - 1, dy - 1, dw + 2, dh + 2, I.EYE);
  r.rect(dx, dy, dw, dh, I.SHIRT);
  r.rect(dx, dy, dw, 1, I.SHIRT + 2);
  const ink = I.EYE;
  if (pose === POSE.clap) {
    // paper jam
    texts.push(['STOPP', dx + 4, dy + 2, ink], ['!!!', dx + 8, dy + 8, I.MOUTH]);
  } else if (happy) {
    // smiley
    r.rect(dx + 8, dy + 3, 2, 3, ink);
    r.rect(dx + 18, dy + 3, 2, 3, ink);
    r.rect(dx + 7, dy + 9, 2, 1, ink);
    r.rect(dx + 9, dy + 10, 10, 1, ink);
    r.rect(dx + 19, dy + 9, 2, 1, ink);
  } else if (pose === POSE.sad) {
    // disappointed
    r.rect(dx + 7, dy + 4, 4, 1, ink);
    r.rect(dx + 17, dy + 4, 4, 1, ink);
    r.rect(dx + 9, dy + 10, 10, 1, ink);
    r.rect(dx + 8, dy + 11, 1, 1, ink);
    r.rect(dx + 19, dy + 11, 1, 1, ink);
  } else {
    // angry: slanted brows, narrow eyes, frown
    r.px(dx + 6, dy + 2, ink);
    r.rect(dx + 7, dy + 3, 2, 1, ink);
    r.rect(dx + 9, dy + 4, 2, 1, ink);
    r.px(dx + 21, dy + 2, ink);
    r.rect(dx + 19, dy + 3, 2, 1, ink);
    r.rect(dx + 17, dy + 4, 2, 1, ink);
    r.rect(dx + 8, dy + 6, 3, 2, ink);
    r.rect(dx + 17, dy + 6, 3, 2, ink);
    r.rect(dx + 9, dy + 11, 10, 1, ink);
    r.px(dx + 8, dy + 12, ink);
    r.px(dx + 19, dy + 12, ink);
  }
  // the warning lamps (C, M, Y, K when the cartridges are coming)
  const lampColors = happy ? [I.GREEN, I.GREEN, I.GREEN, I.GREEN]
    : pose === POSE.point ? [I.BLUE, I.PURPLE, I.GOLD, I.EYE]
      : pose === POSE.raise ? [I.GOLD, I.MOUTH, I.GOLD, I.MOUTH]
        : pose === POSE.clap || pose === POSE.sad ? [I.MOUTH, I.MOUTH, I.MOUTH, I.MOUTH]
          : [I.GRAY, I.GRAY, I.MOUTH, I.GRAY];
  for (let i = 0; i < 4; i++) {
    const lx = x0 + 37 + (i % 2) * 6, ly = top + 5 + Math.floor(i / 2) * 6;
    r.rect(lx, ly, 4, 4, lampColors[i]);
    r.px(lx, ly, I.WHITE);
  }
  // the output slot and two paper trays (they clatter when it walks)
  r.rect(x0 + 4, top + 20, w - 8, 2, I.EYE);
  for (let t = 0; t < 2; t++) {
    const off = frame < 4 && (walk + t) % 2 === 1 ? 1 : 0;
    const ty = top + 23 + t * 5;
    r.rect(x0 + 3 + off, ty, w - 7, 4, I.KL + 1);
    r.rect(x0 + 3 + off, ty, w - 7, 1, I.KL + 2);
    r.rect(x0 + w / 2 - 4 + off, ty + 2, 8, 1, I.ACC);
  }
  // happy: waves a sheet of paper like a thumbs up
  if (happy) {
    r.rect(x0 - 3, 11, 3, top + 8 - 11, I.KL + 1);
    r.rect(1, 1, 9, 11, I.ITEM);
    r.rect(2, 4, 6, 1, I.GRAY);
    r.rect(2, 7, 6, 1, I.GRAY);
  }
  finishText(r, texts, mirror);
  r.outline(I.OUT);
  return r;
}

/** Mirrors the grid if the figure faces left, then stamps on the text so it can still be read. */
function finishText(r, texts, mirror) {
  if (mirror) r.d.set(r.mirrored().d);
  for (const [t, x, y, c] of texts) {
    const w = [...t].length * 4 - 1;
    tinyText(r, t, mirror ? r.w - x - w : x, y, c);
  }
}

/** Draws one frame of any figure type. */
function drawAny(type, v, frame, mirror = false) {
  if (type === 'johan') {
    const r = drawJohan(frame, v.johanVariant);
    return mirror ? r.mirrored() : r;
  }
  if (type === 'frida' || type === 'friend') {
    const r = type === 'frida' ? drawFrida(frame) : drawFriend(frame, v.friendVariant);
    return mirror ? r.mirrored() : r;
  }
  return type === 'printerBoss' ? drawPrinterBoss(frame, mirror) : drawFigure(/** @type {any} */ (type), v, frame, mirror);
}

/** Figures with text on them are drawn again for the left-facing frames (instead of being mirrored). */
const HAS_TEXT = ['nordic', 'printerBoss'];
const leftFacing = (type, v, frame, r) => (HAS_TEXT.includes(type) ? drawAny(type, v, frame, true) : r.mirrored());

// ---------- Sprite sheets with cache ----------

/**
 * @typedef {Object} Sheet
 * @property {HTMLCanvasElement} canvas the atlas for the type
 * @property {number} sy the y position of the variant's row in the atlas
 * @property {number} w
 * @property {number} h
 * @property {number} ax
 * @property {number} ay
 * @property {{canvas: HTMLCanvasElement, sy: number, h: number} | null} [shadowed] the same row in an atlas where the
 *   floor shadow is already under the walk and flash frames (same frame width; h is a little taller than the figure)
 * @property {number} [top] the first drawn row of the figure (Endringsprompt 13: where the name tag goes)
 */

/** Extra rows under each figure in the shadowed atlas (the largest shadow reaches one pixel below the frame). */
const SHADOW_PAD = 2;

/**
 * Endringsprompt 13: a glow around a figure, baked into the image – every empty pixel next to a drawn one (also
 * diagonally) gets the colour at «alpha»; with rings = 2 a fainter second ring follows. Looks only.
 * @param {ImageData} img @param {number} w @param {number} h @param {string} color @param {number} alpha @param {number} rings
 */
function addGlow(img, w, h, color, alpha, rings) {
  const [cr, cg, cb] = hex(color);
  const d = img.data;
  let filled = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) filled[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  for (let ring = 0; ring < rings; ring++) {
    const a = Math.round(255 * alpha * (ring === 0 ? 1 : 0.45));
    const next = filled.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (filled[i]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && filled[ny * w + nx]) {
          near = true;
          break;
        }
      }
      if (!near) continue;
      d[i * 4] = cr;
      d[i * 4 + 1] = cg;
      d[i * 4 + 2] = cb;
      d[i * 4 + 3] = a;
      next[i] = 1;
    }
    filled = next;
  }
}

/**
 * Endringsprompt 13: Ond Johannes's colours – Johannes's standard figure (assets/skins/person3_johannes, skin 0) with
 * these exact colours swapped: the clothes and shirt go dark, the green eyes and the owl's yellow eyes go red.
 * Keys are the colours in the client's image; a colour that is not in it is simply never matched.
 */
const EVIL_COLORS = {
  '3a3c34': '17141c', '6a6c60': '2c2433', 'a6a99a': '3d3247', '878a7c': '342a3d', // jacket and trousers
  f2f2ee: '6a1a26', c4c4be: '4a1620', // shirt and collar: dark red
  '2c5834': '7a0c18', '649a5c': 'ff3b3b', // eyes: red
  ecbe40: 'ff3b3b', // the owl's eyes: red
};

/** Writes one pixel of an ImageData (hex colour, or null for transparent). */
function setPx(img, x, y, color) {
  const i = (y * img.width + x) * 4;
  if (!color) {
    img.data[i + 3] = 0;
    return;
  }
  const [r, g, b] = hex(color);
  img.data[i] = r;
  img.data[i + 1] = g;
  img.data[i + 2] = b;
  img.data[i + 3] = 255;
}

/**
 * Turns Johannes's 32 × 32 figure into Ond Johannes (in place). Standing: angled brows and a lopsided, sly grin.
 * Happy: closed eyes, a smile and a thumbs up with his left hand beside the head (the hanging arm is taken away).
 * The pixel positions are those of the client's image (face rows 9–15, left arm columns 9–10).
 * @param {ImageData} img @param {boolean} happy
 */
function evilRecolor(img, happy) {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const key = ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, '0');
    const to = EVIL_COLORS[key];
    if (to) setPx(img, (i / 4) % img.width, Math.floor(i / 4 / img.width), '#' + to);
  }
  const DARK = '#2a1810', MOUTH = '#5a1a1a', SKIN = '#eebb96';
  if (!happy) {
    // brows slanting down toward the nose, and a grin that goes up on one side
    setPx(img, 12, 9, DARK);
    setPx(img, 19, 9, DARK);
    for (let x = 14; x <= 17; x++) setPx(img, x, 15, MOUTH);
    setPx(img, 18, 14, MOUTH);
    return;
  }
  // happy: eyes closed (the iris row becomes skin), a smile, and a thumbs up
  for (const x of [12, 13, 18, 19]) setPx(img, x, 11, SKIN);
  setPx(img, 14, 14, MOUTH);
  setPx(img, 15, 15, MOUTH);
  setPx(img, 16, 15, MOUTH);
  setPx(img, 17, 14, MOUTH);
  for (let y = 19; y <= 23; y++) for (const x of [9, 10]) setPx(img, x, y, null);
  const hand = ['..O...', '.OSO..', '.OSOO.', 'OSSSSO', 'OSSSDO', 'OSSSDO', '.OOOO.', '.OKKO.', '..OKKO', '...OKK'];
  const col = { O: '#24140c', S: SKIN, D: '#d39470', K: '#2c2433' };
  hand.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c !== '.') setPx(img, 3 + dx, 9 + dy, col[c]);
  }));
}

/** The first row with a drawn pixel in the first frame of a strip (the top of the head; for name tags). */
function topRow(strip, w, h) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (strip.get(x, y)) return y;
  return 0;
}

export class Figures {
  constructor() {
    /** @type {Record<string, any[]>} */
    this.variants = {};
    for (const [type, n] of Object.entries(CONFIG.figureVariants)) this.variants[type] = makeVariants(type, n);
    /** The playable characters come from the client's own pixel art (assets/karakterer/), see loadCharacters(). */
    this.variants.player = CONFIG.characters;
    /** images[character][skin] (Endringsprompt 8). @type {{sprite: HTMLImageElement, portrait: HTMLImageElement}[][]} */
    this.images = [];
    this.variants.johan = JOHAN;
    this.variants.nordic = NORDIC;
    this.variants.printerBoss = PRINTER_BOSS;
    this.variants.frida = [{ fridaVariant: 0 }];
    this.variants.friend = [{ friendVariant: 0 }, { friendVariant: 1 }];
    /** Endringsprompt 13: the elite lawyers, one look per person (variant = the person's index). */
    this.variants.colleague = COLLEAGUE_LOOKS;
    /** @type {Map<number | string, HTMLCanvasElement>} */
    this.portraits = new Map();
    /** Pose frames for the bosses. @type {Map<string, Sheet>} */
    this.poseCache = new Map();
    /** The playable characters' skin sheets, by «player<character>|<skin>». @type {Map<string, Sheet>} */
    this.cache = new Map();
    /**
     * Every other figure's sheet, by type and then by variant number. The renderer asks for a sheet per lawyer per
     * frame, so the lookup must not build a string. @type {Record<string, Map<number, Sheet>>}
     */
    this.byType = {};
    /**
     * The floor shadow per figure type (set by the renderer before any sheet is made; types without one get no
     * shadowed sheet). @type {Record<string, {canvas: HTMLCanvasElement, w: number, h: number, ax: number, ay: number}>}
     */
    this.shadows = {};
    /** A second atlas per type where the shadow is already under the walk and flash frames (see Sheet.shadowed). @type {Map<string, {canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D}>} */
    this.shadowAtlas = new Map();
    /**
     * One atlas (large canvas) per type with all the variants stacked below each other.
     * Drawing from one shared canvas is much faster than from many small ones (especially without a graphics card).
     * @type {Map<string, {canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D}>}
     */
    this.atlas = new Map();
    /** Reused scratch canvas for one strip. */
    this.scratchCanvas = document.createElement('canvas');
    /** Figures that have not been made yet. @type {[string, number][] | null} */
    this.queue = null;
  }

  /**
   * The sprite sheet for one figure (made the first time it is needed).
   * The frames are in a row: walk 0–3, flash 4–7, happy 8 – and the same mirrored (left) from 9.
   * The row is in a shared atlas for the type, from y = sy.
   */
  sheet(type, variant) {
    if (type === 'player') return this.skinSheet(variant % CONFIG.characters.length, 0);
    let made = this.byType[type];
    if (!made) made = this.byType[type] = new Map();
    let a = made.get(variant);
    if (a) return a;
    const list = this.variants[type];
    const vi = variant % list.length;
    const v = list[vi];
    // Endringsprompt 13: Ond Johannes is made from Johannes's own pixel art, not drawn here
    if (type === 'colleague' && v.evil) {
      a = this.evilSheet();
      made.set(variant, a);
      return a;
    }
    const T = TYPES[type];
    const strip = new Raster(T.w * TILE.count, T.h);
    /** The flash frames are drawn with a lighter palette (not fully white), so the figure is still recognizable. */
    const blinkStrip = new Raster(T.w * TILE.count, T.h);
    for (let b = 0; b < 5; b++) {
      const r = drawAny(type, v, b);
      const s = leftFacing(type, v, b, r);
      const col = b < 4 ? b : TILE.happy;
      strip.lim(r, col * T.w, 0);
      strip.lim(s, (col + TILE.left) * T.w, 0);
      if (b < 4) {
        blinkStrip.lim(r, (TILE.blink + b) * T.w, 0);
        blinkStrip.lim(s, (TILE.blink + b + TILE.left) * T.w, 0);
      }
    }
    const { ax, ay } = anchor(type);
    const pal = palette(v, type);
    const lightPal = pal.map((f, i) => (f && (OWN_PALETTE.includes(type) || i !== I.OUT) ? f.map((c) => Math.round(c + (255 - c) * 0.6)) : f));
    // Merge normal and flash into one strip (the flash columns use the light palette)
    const W = T.w * TILE.count;
    for (let i = 0; i < blinkStrip.d.length; i++) if (blinkStrip.d[i]) strip.d[i] = 0;
    const scratchCanvas = this.scratchCanvas;
    if (scratchCanvas.width < W || scratchCanvas.height < T.h) {
      scratchCanvas.width = Math.max(scratchCanvas.width, W);
      scratchCanvas.height = Math.max(scratchCanvas.height, T.h);
    }
    const mctx = /** @type {CanvasRenderingContext2D} */ (scratchCanvas.getContext('2d'));
    const frame = mctx.createImageData(W, T.h);
    for (let i = 0; i < strip.d.length; i++) {
      const c = strip.d[i] || blinkStrip.d[i];
      if (!c) continue;
      const f = strip.d[i] ? pal[c] : lightPal[c];
      if (!f) continue;
      frame.data[i * 4] = f[0];
      frame.data[i * 4 + 1] = f[1];
      frame.data[i * 4 + 2] = f[2];
      frame.data[i * 4 + 3] = 255;
    }
    // Endringsprompt 13: the elite lawyers get a thin gold glow baked around the figure (no cost while drawing)
    if (type === 'colleague') addGlow(frame, W, T.h, CONFIG.colleagues.glow.color, CONFIG.colleagues.glow.alpha, 1);
    mctx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
    mctx.putImageData(frame, 0, 0);
    let at = this.atlas.get(type);
    if (!at) {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = T.h * list.length;
      at = { canvas, ctx: /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')) };
      this.atlas.set(type, at);
    }
    at.ctx.drawImage(scratchCanvas, 0, 0, W, T.h, 0, vi * T.h, W, T.h);
    a = { canvas: at.canvas, sy: vi * T.h, w: T.w, h: T.h, ax, ay, shadowed: null, top: topRow(strip, T.w, T.h) };
    // The same row once more with the floor shadow already under the walk and flash frames (both directions), so the
    // renderer draws a lawyer with one copy instead of two. The happy frame has no shadow, as before.
    const sh = this.shadows[type];
    if (sh) {
      const rowH = T.h + SHADOW_PAD;
      let sat = this.shadowAtlas.get(type);
      if (!sat) {
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = rowH * list.length;
        sat = { canvas, ctx: /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')) };
        this.shadowAtlas.set(type, sat);
      }
      // where the renderer used to put the shadow: centred under the figure, three pixels above the frame's bottom edge
      const dx = Math.round(ax - sh.ax), dy = Math.round(T.h - 3 - sh.ay);
      for (let col = 0; col < TILE.count; col++) {
        if (col === TILE.happy || col === TILE.happy + TILE.left) continue;
        sat.ctx.drawImage(sh.canvas, col * T.w + dx, vi * rowH + dy);
      }
      sat.ctx.drawImage(scratchCanvas, 0, 0, W, T.h, 0, vi * rowH, W, T.h);
      a.shadowed = { canvas: sat.canvas, sy: vi * rowH, h: rowH };
    }
    made.set(variant, a);
    return a;
  }

  /**
   * Loads the client's pixel art for all skins of the four playable characters (Endringsprompt 8: 4 × 4 skins, a
   * 32 × 32 figure and a 64 × 64 portrait each, 32 small files). The files are used exactly as they are – never
   * redrawn, recoloured or scaled. this.images[character][skin] = {sprite, portrait}.
   */
  async loadCharacters() {
    const load = (src) => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Fant ikke ' + src));
      im.src = src + '?v=' + CONFIG.characterArtVersion;
    });
    this.images = await Promise.all(CONFIG.characters.map((k) => Promise.all(k.skins.map(async (sk) => {
      const dir = `assets/skins/${k.skinFolder}/`;
      return { sprite: await load(`${dir}figur_${k.person}_${sk.file}.png`), portrait: await load(`${dir}portrett_${k.person}_${sk.file}.png`) };
    }))));
    // Any sheet made before the images were (re)loaded is dropped, so no old look can be left behind
    for (const key of [...this.cache.keys()]) if (key.startsWith('player')) this.cache.delete(key);
  }

  /** How many skins character no. i has. */
  skinCount(i) {
    return CONFIG.characters[i % CONFIG.characters.length].skins.length;
  }

  /**
   * The sprite sheet (walk cycle, flash and mirrored frames) for character no. i in skin no. skin, made the first
   * time it is needed and kept (one small 32 × 576 canvas per skin, at most 16).
   */
  skinSheet(i, skin = 0) {
    const n = CONFIG.characters.length;
    const ci = ((i % n) + n) % n;
    const sk = Math.max(0, Math.min(this.skinCount(ci) - 1, skin | 0));
    const key = 'player' + ci + '|' + sk;
    let a = this.cache.get(key);
    if (!a) {
      a = this.playerSheet(ci, sk);
      this.cache.set(key, a);
    }
    return a;
  }

  /** Makes all 16 skin sheets at once (at start-up, so nothing is made in the middle of a round). */
  makeAllSkins() {
    CONFIG.characters.forEach((k, i) => k.skins.forEach((_, s) => this.skinSheet(i, s)));
  }

  /**
   * The sprite sheet for playable character no. i in skin no. skin, made from the client's 32 × 32 image:
   * frame 0 is the image exactly as it is. The walk cycle only changes the legs and feet (rows 27–30): in frames 1 and 3
   * the whole figure dips one pixel and one foot is lifted. The head and upper body are copied unchanged.
   * Flash frames (4–7) are white silhouettes that the renderer lays on top of the normal frame.
   * All 16 skin figures have the same leg area (rows 27–30, columns 11–20, checked when the skin pack was added), and
   * every accessory (hats, the owl, the lightsaber) sits above row 27, so it is copied with the head and upper body and
   * follows the dip exactly.
   */
  playerSheet(i, skin = 0) {
    return this.sheetFromImage(this.images[i][skin].sprite);
  }

  /**
   * The sheet-making of playerSheet for any 32 × 32 figure image (Endringsprompt 13: also used for Ond Johannes).
   * @param {CanvasImageSource} img the standing figure (frame 0) @param {CanvasImageSource} [happy] the happy frame
   *   (default: the image itself, as for the playable characters)
   */
  sheetFromImage(img, happy = img) {
    const S = 32, LEGS = 27, BOTTOM = 31;
    const canvas = document.createElement('canvas');
    canvas.width = S * TILE.count;
    canvas.height = S;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.imageSmoothingEnabled = false;
    /** Draws walk frame f (facing right) at x. Only whole-pixel copies of parts of the image – nothing is scaled. */
    const walkFrame = (c2, f, x) => {
      const dip = f === 1 || f === 3 ? 1 : 0;
      // head and upper body (rows 0–26), moved down one pixel on the dip
      c2.drawImage(img, 0, 0, S, LEGS, x, dip, S, LEGS);
      for (const [x0, w, lifted] of [[0, S / 2, f === 1], [S / 2, S / 2, f === 3]]) {
        if (lifted) {
          // the lifted leg: rows 28–30 one pixel higher (the top leg row is hidden under the body)
          c2.drawImage(img, x0, LEGS + 1, w, BOTTOM - LEGS - 1, x + x0, LEGS + dip, w, BOTTOM - LEGS - 1);
        } else {
          c2.drawImage(img, x0, LEGS, w, BOTTOM - LEGS, x + x0, LEGS + dip, w, BOTTOM - LEGS);
        }
      }
    };
    for (let f = 0; f < 4; f++) walkFrame(ctx, f, f * S);
    ctx.drawImage(happy, 0, 0, S, S, TILE.happy * S, 0, S, S);
    // flash: white silhouettes of the walk frames
    for (let f = 0; f < 4; f++) {
      const t = document.createElement('canvas');
      t.width = S;
      t.height = S;
      const tc = /** @type {CanvasRenderingContext2D} */ (t.getContext('2d'));
      walkFrame(tc, f, 0);
      tc.globalCompositeOperation = 'source-in';
      tc.fillStyle = '#ffffff';
      tc.fillRect(0, 0, S, S);
      ctx.drawImage(t, (TILE.blink + f) * S, 0);
    }
    // facing left: the same frames mirrored
    for (let f = 0; f < TILE.left; f++) {
      ctx.save();
      ctx.translate((TILE.left + f + 1) * S, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(canvas, f * S, 0, S, S, 0, 0, S, S);
      ctx.restore();
    }
    return { canvas, sy: 0, w: S, h: S, ax: 16, ay: 20 };
  }

  /**
   * Endringsprompt 13: Ond Johannes, the «evil twin» elite lawyer. Made from Johannes's own standard figure (with his
   * new hair and the owl), recoloured: darker clothes, red eyes, red owl eyes and a sly grin. The happy frame has a
   * smile and a thumbs up like the other lawyers, and a faint dark aura is baked around him instead of the gold glow.
   */
  evilSheet() {
    const S = 32;
    const ci = Math.max(0, CONFIG.characters.findIndex((k) => k.person === 'person3'));
    const src = this.images[ci]?.[0]?.sprite;
    const stand = makeCanvas(S, S), happy = makeCanvas(S, S);
    if (src) {
      for (const [c, isHappy] of /** @type {[HTMLCanvasElement, boolean][]} */ ([[stand, false], [happy, true]])) {
        const x = ctx2d(c);
        x.drawImage(src, 0, 0);
        const img = x.getImageData(0, 0, S, S);
        evilRecolor(img, isHappy);
        x.putImageData(img, 0, 0);
      }
    }
    const a = this.sheetFromImage(stand, happy);
    // the dark aura around every frame (two rings, the outer one fainter)
    const ctx = ctx2d(a.canvas);
    const all = ctx.getImageData(0, 0, a.canvas.width, a.canvas.height);
    const G = CONFIG.colleagues.glow;
    addGlow(all, a.canvas.width, a.canvas.height, G.evilColor, G.evilAlpha, 2);
    ctx.putImageData(all, 0, 0);
    return { ...a, top: 1 };
  }

  /** Portrait (64 × 64) of character no. i (0–3) in skin no. skin (0–3): the client's image as it is. */
  portrait(i, skin = 0) {
    const set = this.images[i % this.images.length];
    return set[Math.max(0, Math.min(set.length - 1, skin | 0))].portrait;
  }

  /** Johan's portrait (64 × 64), for the boss introduction, the end screen and the preview. */
  johanPortrait() {
    let c = this.portraits.get('johan');
    if (c) return c;
    c = toCanvas(drawJohanPortrait(), JOHAN_PALETTE);
    this.portraits.set('johan', c);
    return c;
  }

  /**
   * The boss poses (POSE) for one figure, in a row: the poses, then the same mirrored (left) from POSE.count.
   * Each pose also has a light flash copy below (row 2), used while the boss is being helped.
   */
  poses(type, variant) {
    const key = type + variant;
    let a = this.poseCache.get(key);
    if (a) return a;
    const list = this.variants[type];
    const v = list[variant % list.length];
    const T = TYPES[type];
    const strip = new Raster(T.w * POSE.count * 2, T.h);
    for (let p = 0; p < POSE.count; p++) {
      const r = drawAny(type, v, 5 + p);
      strip.lim(r, p * T.w, 0);
      strip.lim(leftFacing(type, v, 5 + p, r), (p + POSE.count) * T.w, 0);
    }
    const pal = palette(v, type);
    const lightPal = pal.map((f, i) => (f && (OWN_PALETTE.includes(type) || i !== I.OUT) ? f.map((c) => Math.round(c + (255 - c) * 0.6)) : f));
    const canvas = document.createElement('canvas');
    canvas.width = strip.w;
    canvas.height = T.h * 2;
    toCanvas(strip, pal, canvas, 0, 0);
    const light = document.createElement('canvas');
    light.width = strip.w;
    light.height = T.h;
    toCanvas(strip, lightPal, light, 0, 0);
    /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).drawImage(light, 0, T.h);
    const { ax, ay } = anchor(type);
    a = { canvas, sy: 0, w: T.w, h: T.h, ax, ay };
    this.poseCache.set(key, a);
    return a;
  }

  /**
   * Makes some of the figures that have not been made yet. Called in idle moments at startup.
   * @param {number} count max number of variants this time
   * @returns {boolean} true when all are done
   */
  makeSome(count) {
    if (!this.queue) {
      this.queue = [];
      for (const type of Object.keys(this.variants)) for (let v = 0; v < this.variants[type].length; v++) this.queue.push([type, v]);
      // The bosses' poses too
      for (const type of ['nordic', 'printerBoss', 'boss', 'johan', 'frida', 'friend']) for (let v = 0; v < this.variants[type].length; v++) this.queue.push(['pose:' + type, v]);
    }
    while (count-- > 0 && this.queue.length) {
      const [type, v] = /** @type {[string, number]} */ (this.queue.shift());
      if (type.startsWith('pose:')) this.poses(type.slice(5), v);
      else this.sheet(type, v);
    }
    return this.queue.length === 0;
  }
}
