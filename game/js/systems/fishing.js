// systems/fishing.js — the rules of the lake, kept apart from the painting.
// Species choice, fight physics per pattern, pricing, quests, upgrades.

import { SPECIES, RARITIES, BAITS, SHOP, QUESTS, WEATHERS } from "../data/species.js";

export const BUCKET_BASE = 6;          // fish the first bucket holds
export const NIGHT_START = 18;         // 18:00 dusk
export const NIGHT_END = 26;           // 02:00, the ledger closes

export function freshState(rng) {
  return {
    day: 1,
    coins: 40,
    hour: NIGHT_START,
    weather: "clear",
    bait: "crumb",
    upgrades: { rod: 0, line: 0, lantern: 0, bucket: 0 },
    bucket: [],              // [{speciesId, kg, price}]
    log: [],                 // today's catches, newest first
    collection: {},          // speciesId -> {count, bestKg}
    caughtTotal: 0,
    earnedToday: 0,
    bestToday: null,         // {name, price}
    luck: 0,                 // released fish bless the next casts
    quest: makeQuest(rng, 1),
    questDone: false,
  };
}

export function makeQuest(rng, day) {
  const q = QUESTS[Math.floor(rng.next() * QUESTS.length)];
  const tier = Math.min(q.amounts.length - 1, day - 1);
  const amount = q.amounts[tier];
  return {
    kind: q.kind,
    amount,
    reward: q.reward + tier * 40,
    text: q.text.replace("{n}", amount),
  };
}

export function questProgress(state) {
  const q = state.quest;
  let now = 0;
  if (q.kind === "earn") now = state.earnedToday;
  else if (q.kind === "catch") now = state.log.length;
  else if (q.kind === "rare") {
    now = state.log.filter((c) => ["rare", "epic", "legendary"].includes(c.rarity)).length;
  } else if (q.kind === "species") {
    now = new Set(state.log.map((c) => c.speciesId)).size;
  }
  return { now: Math.min(now, q.amount), amount: q.amount, done: now >= q.amount };
}

export function bucketCapacity(state) {
  return BUCKET_BASE + state.upgrades.bucket * 4;
}
export function bucketValue(state) {
  return state.bucket.reduce((sum, f) => sum + f.price, 0);
}
export function baitOf(state) {
  return BAITS.find((b) => b.id === state.bait) || BAITS[0];
}
export function shopPrice(state, item) {
  const level = state.upgrades[item.id];
  return Math.round(item.base * Math.pow(1.9, level));
}

// Which fish is down there? Rarity table bent by bait, lantern, sky, hour,
// cast distance (far water holds bigger secrets) and released-fish luck.
export function chooseSpecies(rng, state, castDistance) {
  const bait = baitOf(state);
  const candidates = SPECIES.map((sp) => {
    let w = RARITIES[sp.rarity].weight;
    const rareTier = ["rare", "epic", "legendary"].includes(sp.rarity);
    if (rareTier) w *= bait.rarityBoost * (1 + state.upgrades.lantern * 0.55) * (1 + state.luck * 0.35);
    if (sp.rarity === "legendary") w *= 0.55 + castDistance * 1.1;
    if (sp.sky === state.weather) w *= 4.2;
    else if (sp.sky !== "any") w *= 0.22;
    const [h0, h1] = sp.hours;
    if (state.hour < h0 || state.hour > h1) w *= 0.12;
    if (sp.id === "sovereign" && state.weather !== "moonbloom") w = 0;
    if (sp.id === "sovereign" && state.upgrades.lantern < 1) w *= 0.35;
    return { sp, w };
  }).filter((c) => c.w > 0);
  return rng.weighted(candidates, (c) => c.w).sp;
}

export function rollCatch(rng, state, species) {
  // Weight skews small; a trophy roll occasionally doubles the top end.
  const t = Math.pow(rng.next(), 1.35);
  let kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  if (rng.chance(0.05)) kg *= 1.45;
  kg = Math.round(kg * 10) / 10;
  const freshness = 1 + state.upgrades.bucket * 0.12;
  const price = Math.max(3, Math.round(kg * species.priceKg * freshness));
  return { speciesId: species.id, name: species.name, rarity: species.rarity, kg, price };
}

// --- the reel fight -------------------------------------------------------
// Tension 0..100. Holding reels the fish in (progress up, tension up);
// releasing lets tension bleed off but the fish recovers a little ground.
// Each pattern surges differently; the safe band widens with a better rod.

export function startFight(species, kg) {
  const sizeFactor = 0.75 + Math.min(1.1, kg / Math.max(1, species.kg[1])) * 0.55;
  return {
    species,
    kg,
    tension: 32,
    progress: 8,
    power: species.power * sizeFactor,
    t: 0,
    surge: 0,          // current extra pull from the pattern
    surgeTimer: 1.2,
    phase: 0,
    holding: false,
    outcome: null,     // "caught" | "snapped" | "escaped"
  };
}

export function safeBand(state) {
  const rod = state.upgrades.rod;
  return { lo: 18, hi: 68 + rod * 6 };   // above hi: strain; 100: snap
}

export function updateFight(fight, state, dt) {
  if (fight.outcome) return fight;
  fight.t += dt;
  const rod = state.upgrades.rod;
  const line = state.upgrades.line;
  const p = fight.species.fight;

  // Pattern surges: the fish's personality, in newtons.
  fight.surgeTimer -= dt;
  if (p === "timid") {
    fight.surge = Math.sin(fight.t * 2.1) * 4;
  } else if (p === "steady") {
    fight.surge = 9 + Math.sin(fight.t * 0.9) * 3;
  } else if (p === "dasher") {
    if (fight.surgeTimer <= 0) {
      fight.phase = fight.phase ? 0 : 1;
      fight.surgeTimer = fight.phase ? 0.85 : 1.5 + Math.random() * 0.7;
    }
    fight.surge = fight.phase ? 30 : -4;
  } else if (p === "diver") {
    const cycle = (fight.t % 4.6) / 4.6;
    fight.surge = cycle < 0.45 ? 24 * Math.sin((cycle / 0.45) * Math.PI) : -2;
  } else if (p === "spinner") {
    fight.surge = Math.sin(fight.t * 3.4) * 19 + Math.sin(fight.t * 7.1) * 6;
  } else if (p === "sovereign") {
    const cycle = (fight.t % 6.0) / 6.0;
    fight.surge = cycle < 0.3 ? 34 * Math.sin((cycle / 0.3) * Math.PI)
      : cycle < 0.55 ? -6
      : Math.sin(fight.t * 4.2) * 16;
  }

  const pull = fight.surge * fight.power;
  if (fight.holding) {
    const reelRate = 19 + rod * 3.0;
    const inBand = fight.tension <= safeBand(state).hi;
    fight.progress += reelRate * (inBand ? 1 : 0.45) * dt;
    fight.tension += (26 - line * 3.2 + pull) * dt;
  } else {
    fight.tension += (-34 - line * 4 + pull * 0.55) * dt;
    fight.progress -= 1.6 * fight.power * dt;
  }
  fight.tension = Math.max(0, Math.min(112, fight.tension));
  fight.progress = Math.max(0, Math.min(100, fight.progress));

  if (fight.tension >= 100) fight.outcome = "snapped";
  else if (fight.progress >= 100) fight.outcome = "caught";
  else if (fight.t > 75) fight.outcome = "escaped";
  return fight;
}

// Time and sky: every cast costs minutes; the sky re-rolls a few times a
// night, moonbloom only late, and only some nights.
export function advanceTime(rng, state, minutes) {
  state.hour += minutes / 60;
  if (rng.chance(0.16)) {
    const late = state.hour >= 22.5;
    const pool = WEATHERS.filter((w) => w.id !== "moonbloom" || late);
    const weights = { clear: 42, mist: 24, rain: 22, moonbloom: 12 };
    state.weather = rng.weighted(pool, (w) => weights[w.id]).id;
    return true;
  }
  return false;
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
export { SHOP, BAITS, WEATHERS };
