// @ts-check
// Elite lawyers («elite-advokater», Endringsprompt 13): rare, tougher lawyers with the look of a real colleague.
// Each one is an ordinary lawyer of an existing type (CONFIG.colleagues.groups[…].base) with a few numbers changed and
// at most a small addition: the QA group shoots bugs instead of emails, the Martins come three at a time and walk in
// a row (and give «MARTIN-KOMBO!»), Infrastruktur is heavier and slower, Nils is faster. Everything about who comes and
// when is drawn from the run's own stream (s.rng.colleagues), so the same choices give the same elite lawyers.
// All numbers and texts are in CONFIG.colleagues. The figures are drawn in js/figures.js.
import { CONFIG } from './config.js';
import { spawnEnemy, findSpawnSpot } from './enemies.js';
import { givePoints } from './score.js';
import { dropTicket } from './tickets.js';
import { effect } from './effects.js';
import { INSIDE } from './map.js';

const K = CONFIG.colleagues;
/** The people in their fixed order (index = figure variant; e.colleague = index + 1). */
export const PEOPLE = K.people;
/** Index of each person by id (for the debug shortcut and the preview). */
export const PERSON_INDEX = Object.fromEntries(PEOPLE.map((p, i) => [p.id, i]));
/** The indices of the Martins, in order (they always come together). */
const MARTINS = PEOPLE.map((p, i) => (p.group === 'martins' ? i : -1)).filter((i) => i >= 0);

/** @param {import('./utils.js').Rng} rng the run's colleagues stream */
export function makeColleagueState(rng) {
  return {
    /** When the next one is due (it waits while a boss is out or the cap is reached). */
    next: K.from + rng.between(0, K.intervalMin / 4),
    /** The Martin combo in progress: which group (its id), how many of it are happy, and the deadline. */
    martin: { group: 0, n: 0, until: 0 },
    /** Id for the next Martin group. */
    nextGroup: 1,
  };
}

/** The group definition of an elite lawyer (e.colleague > 0). @returns {any} */
export function groupOf(e) {
  return /** @type {any} */ (K.groups)[PEOPLE[e.colleague - 1].group];
}

/**
 * One update: when one is due, and no boss is out, and there is room under the cap, draw who comes and let them in.
 * The stream is only drawn from when one actually comes, so a wait never shifts it.
 */
export function updateColleagues(s) {
  const st = s.colleagues;
  if (s.time < st.next) return;
  if (s.boss && s.boss.active) {
    st.next = s.time + K.retry;
    return;
  }
  // Who is out now, and how many «units» (a Martin group counts as one)
  let present = 0, units = 0, martins = false;
  const f = s.enemies;
  for (let i = 0; i < f.n; i++) {
    const e = f.items[i];
    if (!e.active || !e.colleague) continue;
    present |= 1 << (e.colleague - 1);
    if (PEOPLE[e.colleague - 1].group === 'martins') martins = true;
    else units++;
  }
  if (martins) units++;
  if (units >= K.maxConcurrent) {
    st.next = s.time + K.retry;
    return;
  }
  const rng = s.rng.colleagues;
  st.next = s.time + rng.between(K.intervalMin, K.intervalMax);
  // Weighted draw among those not already on the map (a Martin on the map blocks all three)
  let total = 0;
  for (let i = 0; i < PEOPLE.length; i++) if (available(i, present)) total += PEOPLE[i].weight;
  let x = rng.next() * total;
  let pick = -1;
  for (let i = 0; i < PEOPLE.length; i++) {
    if (!available(i, present)) continue;
    pick = i;
    x -= PEOPLE[i].weight;
    if (x < 0) break;
  }
  if (pick < 0) return;
  const pl = findSpawnSpot(s);
  spawnColleague(s, pick, pl.x, pl.y);
  s.events.push('colleague');
}

/** Can person i come now (not on the map already)? */
function available(i, present) {
  if (PEOPLE[i].group === 'martins') return !MARTINS.some((m) => present & (1 << m));
  return !(present & (1 << i));
}

/**
 * Lets an elite lawyer in at (x, y). Drawing a Martin brings all three, in a short row pointing away from the player.
 * Used by the schedule and by the debug shortcut. Not under the lawyer cap (like the urgent case), so one always comes.
 * @param {number} idx the person's index in CONFIG.colleagues.people
 */
export function spawnColleague(s, idx, x, y) {
  const person = PEOPLE[idx];
  const g = /** @type {any} */ (K.groups)[person.group];
  const base = Array.isArray(g.base) ? g.base[s.rng.colleagues.integer(g.base.length)] : g.base;
  if (!g.trio) return makeOne(s, idx, base, x, y, 0, null);
  // The Martins: a row, the first one closest to the player, the others behind it
  const p = s.player;
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1;
  const group = s.colleagues.nextGroup++;
  let leader = null;
  for (let k = 0; k < MARTINS.length; k++) {
    const mx = Math.min(INSIDE.x1 - 12, Math.max(INSIDE.x0 + 12, x + (dx / d) * g.spacing * k));
    const my = Math.min(INSIDE.y1 - 12, Math.max(INSIDE.y0 + 12, y + (dy / d) * g.spacing * k));
    leader = makeOne(s, MARTINS[k], base, mx, my, group, leader);
  }
  return leader;
}

/** One elite lawyer: an ordinary lawyer of the base type with the group's numbers. */
function makeOne(s, idx, base, x, y, group, leader) {
  const g = /** @type {any} */ (K.groups)[PEOPLE[idx].group];
  const e = spawnEnemy(s, base, x, y);
  e.colleague = idx + 1;
  // the figure variant is the person (the looks stream was still drawn by spawnEnemy, so it stays in step)
  e.variant = idx;
  e.hp *= g.frustration ?? K.frustration;
  e.maxHp = e.hp;
  e.points = Math.round(e.points * K.points);
  e.speed *= g.speed ?? 1;
  e.r += g.radiusAdd ?? 0;
  e.group = group;
  e.leader = leader;
  e.leaderUid = leader ? leader.uid : 0;
  return e;
}

/**
 * A Martin with a leader walks to a spot just behind it (so the three keep a tight row) instead of straight at the
 * player – but only while the leader is still out and not close to the player. Returns false to walk as usual.
 * @param {{x: number, y: number}} out the direction to walk (unit vector), written when it returns true
 */
export function followLeader(s, e, out) {
  const l = e.leader;
  if (!l || !l.active || l.uid !== e.leaderUid) {
    e.leader = null;
    return false;
  }
  const p = s.player;
  if ((l.x - p.x) ** 2 + (l.y - p.y) ** 2 < 60 * 60) return false;
  const g = /** @type {any} */ (K.groups.martins);
  const lx = l.x - p.x, ly = l.y - p.y, ld = Math.hypot(lx, ly) || 1;
  const tx = l.x + (lx / ld) * g.spacing - e.x, ty = l.y + (ly / ld) * g.spacing - e.y;
  const td = Math.hypot(tx, ty);
  if (td < 2) {
    // in place: walk on toward the player like the leader does
    out.x = -lx / ld;
    out.y = -ly / ld;
    return true;
  }
  out.x = tx / td;
  out.y = ty / td;
  return true;
}

/**
 * An elite lawyer became happy: a gold ticket worth its (4 ×) points and experience, and the Martin combo.
 * Called by becomesHappy in enemies.js.
 */
export function colleagueHappy(s, e) {
  dropTicket(s, e.x, e.y, e.points, 'colleague');
  s.stat.colleaguesHelped++;
  const person = PEOPLE[e.colleague - 1];
  if (person.group !== 'martins') return;
  const g = /** @type {any} */ (K.groups.martins);
  const m = s.colleagues.martin;
  if (m.group !== e.group || s.time > m.until) {
    m.group = e.group;
    m.n = 0;
    m.until = s.time + g.comboWindow;
  }
  m.n++;
  if (m.n === MARTINS.length) {
    const pts = givePoints(s, g.comboBonus);
    effect(s, 'text', e.x, e.y - 34, 1.6, 0, 0, 0, false, '+' + pts);
    s.stat.martinCombos++;
    m.group = 0;
    s.events.push('martinCombo');
  }
}
