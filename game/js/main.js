// main.js — MOONFISH MARKET: the night loop.
// Aim with the mouse, hold to charge, release to cast, tap on the ! to hook,
// then hold/release against the fish's own fighting pattern. Sell the bucket
// at the night market, upgrade rod/line/lantern/bucket, fill the species
// book, and close the ledger at 02:00. Deterministic with ?seed=.

import { makeRng, seedFromUrl } from "./core/rng.js";
import { SPECIES, FIGHT_BLURB, SHOP } from "./data/species.js";
import {
  freshState, makeQuest, chooseSpecies, rollCatch, startFight, updateFight,
  safeBand, advanceTime, bucketValue, bucketCapacity, baitOf, shopPrice,
  questProgress, NIGHT_END,
} from "./systems/fishing.js";
import { drawScene } from "./render/lake.js";
import {
  refreshHud, refreshShop, refreshSpecies, showCatchCard, hideCatchCard,
  showDayEnd, updateFightUi, hideFightUi, toast, prompt,
} from "./ui/hud.js";
import { sfx, setSound, soundOn } from "./audio/sfx.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const rng = makeRng(seedFromUrl());
const seeded = new URLSearchParams(location.search).has("seed");
let state = load() || freshState(rng);

// --- scene dressing -------------------------------------------------------
const shadows = Array.from({ length: 8 }, (_, i) => ({
  species: SPECIES[i % SPECIES.length],
  x: 420 + rng.next() * 760,
  y: 492 + rng.next() * 150,
  size: 30 + rng.next() * 40,
  dir: rng.chance(0.5) ? 1 : -1,
  speed: 14 + rng.next() * 26,
  phase: rng.next() * 9,
}));
let particles = [];
let ripples = [];

function splash(x, y, n = 22, colour = "#bfe6ff", power = 1) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y, vx: (Math.random() - 0.5) * 190 * power, vy: -Math.random() * 210 * power - 40,
      r: 1.4 + Math.random() * 2.6, age: 0, life: 0.55 + Math.random() * 0.5, colour,
    });
  }
  ripples.push({ x, y: y + 4, age: 0, life: 1.5 });
}
function sparkle(x, y, n = 16, colour = "#ffd76a") {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 50,
      vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 50,
      r: 1.6 + Math.random() * 2.4, age: 0, life: 0.8 + Math.random() * 0.7, colour,
    });
  }
}

// --- the fishing state machine ---------------------------------------------
// idle → charging → flying → waiting → bite → fight → card → idle …
let phase = "idle";
let aim = { x: 820, y: 545 };
let charge = 0;
let bobber = null;          // {x, y, dip}
let flight = null;          // {t, dur, fromX, fromY, toX, toY, power}
let waitTimer = 0, nibbleTimer = 0, biteTimer = 0;
let castDistance = 0.5;
let fight = null;
let pendingCatch = null;
let modalOpen = false;
let reelClickTimer = 0, strainTimer = 0;
let elapsed = 0;

const ROD_BASE = { x: 340, y: 428 };

function rodTip() {
  const bend = phase === "fight" && fight ? Math.min(1, fight.tension / 100) : charge * 0.5;
  return {
    x: ROD_BASE.x + 92 - bend * 26,
    y: ROD_BASE.y - 118 + bend * 44 + (phase === "charging" ? charge * 30 : 0),
    bend,
  };
}

function setPhase(next) {
  phase = next;
  const prompts = {
    idle: "Aim at the water — hold to cast 🎣",
    charging: "Release to cast!",
    flying: "",
    waiting: "Wait for the bite… watch the bobber",
    bite: "NOW! Tap to hook it!",
    fight: "",
    card: "",
  };
  prompt(prompts[next] ?? "");
  $("btn-cast").classList.toggle("held", next === "charging" || next === "fight");
}

function startCharge() {
  if (phase !== "idle" || modalOpen) return;
  sfx.unlock();
  charge = 0;
  setPhase("charging");
}

function releaseCast() {
  if (phase !== "charging") return;
  const bait = baitOf(state);
  if (state.coins < bait.cost) {
    state.bait = "crumb";
    toast("Not enough coins for that bait — bread crumb it is.");
    refreshHud(state);
  } else if (bait.cost > 0) {
    state.coins -= bait.cost;
  }
  const power = Math.max(0.22, charge);
  castDistance = power;
  const tip = rodTip();
  // A weak cast lands short of the aim; a full cast reaches past it.
  const reach = 0.45 + power * 0.65;
  const toX = Math.min(1240, ROD_BASE.x + (aim.x - ROD_BASE.x) * reach);
  const toY = Math.max(452, Math.min(628, aim.y + (power - 0.6) * 50));
  flight = { t: 0, dur: 0.55 + power * 0.45, fromX: tip.x, fromY: tip.y, toX, toY, power };
  bobber = null;
  sfx.cast();
  setPhase("flying");
  refreshHud(state);
}

function landBobber() {
  bobber = { x: flight.toX, y: flight.toY, dip: 0 };
  flight = null;
  splash(bobber.x, bobber.y, 20);
  sfx.splash();
  const bait = baitOf(state);
  waitTimer = rng.range(1.7, 4.6) / bait.biteSpeed;
  nibbleTimer = rng.range(0.7, 1.4);
  setPhase("waiting");
}

function startBite() {
  biteTimer = 0.9 + state.upgrades.rod * 0.12;
  if (bobber) bobber.dip = 9;
  splash(bobber.x, bobber.y, 12, "#ffe9a8", 0.7);
  sfx.bite();
  setPhase("bite");
}

function hookFish() {
  const species = chooseSpecies(rng, state, castDistance);
  const caught = rollCatch(rng, state, species);
  pendingCatch = caught;
  fight = startFight(species, caught.kg);
  fight.x = bobber.x; fight.y = bobber.y;
  document.getElementById("fight-pattern").textContent = FIGHT_BLURB[species.fight];
  splash(bobber.x, bobber.y, 34, "#bfe6ff", 1.3);
  sfx.hook();
  setPhase("fight");
  updateFightUi(fight, safeBand(state));
}

function missBite(reason) {
  sfx.escape();
  toast(reason);
  bobber = null;
  endCast(9);
}

function endCast(minutes) {
  const skyChanged = advanceTime(rng, state, minutes);
  if (skyChanged) {
    const label = { clear: "The sky clears 🌙", mist: "Mist rolls over Moonlake 🌫️",
      rain: "Soft rain begins 🌧️", moonbloom: "🌕 MOONBLOOM — the Sovereign may rise!" }[state.weather];
    toast(label, 3400);
    if (state.weather === "rain") sfx.thunder();
  }
  charge = 0;
  refreshHud(state);
  save();
  if (state.hour >= NIGHT_END && phase !== "card") closeDay();
  else setPhase("idle");
}

function fightOutcome() {
  hideFightUi();
  const outcome = fight.outcome;
  const species = fight.species;
  if (outcome === "caught") {
    splash(fight.x, fight.y, 40, "#ffd76a", 1.4);
    sparkle(fight.x, fight.y - 30, 22);
    sfx.catchJingle(["rare", "epic", "legendary"].includes(pendingCatch.rarity));
    const isNew = !state.collection[pendingCatch.speciesId];
    state.log.unshift(pendingCatch);
    state.caughtTotal += 1;
    const entry = state.collection[pendingCatch.speciesId] ||
      (state.collection[pendingCatch.speciesId] = { count: 0, bestKg: 0 });
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, pendingCatch.kg);
    if (!state.bestToday || pendingCatch.price > state.bestToday.price) {
      state.bestToday = { name: pendingCatch.name, price: pendingCatch.price };
    }
    if (state.luck > 0) state.luck -= 1;
    bobber = null;
    setPhase("card");
    modalOpen = true;
    showCatchCard(state, pendingCatch, isNew);
    checkQuest();
    refreshHud(state);
  } else if (outcome === "snapped") {
    sfx.snap();
    toast(`💥 The line snapped! The ${species.name} keeps your ${baitOf(state).name}.`);
    bobber = null;
    endCast(14);
  } else {
    sfx.escape();
    toast(`The ${species.name} slipped the hook and is gone.`);
    bobber = null;
    endCast(14);
  }
  fight = null;
}

function checkQuest() {
  if (!state.questDone && questProgress(state).done) {
    state.questDone = true;
    state.coins += state.quest.reward;
    state.earnedToday += state.quest.reward;
    sfx.quest();
    toast(`🏆 Today's order complete! +${state.quest.reward}c`, 3600);
  }
}

function keepCatch() {
  if (state.bucket.length >= bucketCapacity(state)) {
    sfx.denied();
    toast("Bucket is full! Sell it at the market (B) or release this one.");
    return;
  }
  state.bucket.push(pendingCatch);
  pendingCatch = null;
  hideCatchCard();
  modalOpen = false;
  refreshHud(state);
  endCast(12);
}

function releaseCatch() {
  state.luck = Math.min(3, state.luck + 1);
  toast("🌙 Released. The lake remembers kindness — rarer fish gather.");
  sparkle(640, 520, 18, "#b8f1ff");
  pendingCatch = null;
  hideCatchCard();
  modalOpen = false;
  refreshHud(state);
  endCast(12);
}

function sellBucket() {
  const value = bucketValue(state);
  if (value <= 0) { sfx.denied(); toast("The bucket is empty — catch something first!"); return; }
  state.coins += value;
  state.earnedToday += value;
  const n = state.bucket.length;
  state.bucket = [];
  sfx.coins();
  toast(`🪣 Sold ${n} fish for ${value}c. The market approves.`, 3200);
  checkQuest();
  refreshHud(state);
  refreshShop(state);
  save();
}

function closeDay() {
  setPhase("idle");
  modalOpen = true;
  showDayEnd(state, state.questDone);
  save();
}

function nextDay() {
  state.day += 1;
  state.hour = 18;
  state.log = [];
  state.earnedToday = 0;
  state.bestToday = null;
  state.quest = makeQuest(rng, state.day);
  state.questDone = false;
  state.weather = "clear";
  document.getElementById("day-end").classList.add("hidden");
  modalOpen = false;
  toast(`☀️ Day ${state.day} — a new dusk, a new order: ${state.quest.text}`);
  refreshHud(state);
  save();
  setPhase("idle");
}

// --- input ------------------------------------------------------------------
function stageScale() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById("stage").style.transform = `scale(${s})`;
  return s;
}
addEventListener("resize", stageScale);
stageScale();

function pointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (1280 / rect.width),
    y: (e.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener("mousemove", (e) => {
  const p = pointerPos(e);
  aim.x = Math.max(400, Math.min(1245, p.x));
  aim.y = Math.max(452, Math.min(668, p.y));
});

let pressHeld = false;
function pressDown() {
  if (modalOpen) return;
  sfx.unlock();
  pressHeld = true;
  if (phase === "idle") startCharge();
  else if (phase === "bite") hookFish();
  else if (phase === "waiting") {
    toast("Too soon! You scared it off…");
    bobber = null;
    endCast(6);
  } else if (phase === "fight" && fight) fight.holding = true;
}
function pressUp() {
  pressHeld = false;
  if (phase === "charging") releaseCast();
  if (fight) fight.holding = false;
}
canvas.addEventListener("mousedown", pressDown);
addEventListener("mouseup", pressUp);
canvas.addEventListener("touchstart", (e) => { e.preventDefault(); pressDown(); }, { passive: false });
canvas.addEventListener("touchend", (e) => { e.preventDefault(); pressUp(); }, { passive: false });

const castBtn = $("btn-cast");
castBtn.addEventListener("mousedown", (e) => { e.preventDefault(); pressDown(); });
castBtn.addEventListener("mouseup", pressUp);

addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Space") { e.preventDefault(); pressDown(); }
  else if (e.code === "KeyB") toggleShop();
  else if (e.code === "KeyL") toggleSpecies();
  else if (e.code === "Escape") closeModals();
  else if (e.code === "ArrowLeft") aim.x = Math.max(400, aim.x - 36);
  else if (e.code === "ArrowRight") aim.x = Math.min(1245, aim.x + 36);
  else if (e.code === "ArrowUp") aim.y = Math.max(452, aim.y - 22);
  else if (e.code === "ArrowDown") aim.y = Math.min(668, aim.y + 22);
  else if (["Digit1", "Digit2", "Digit3"].includes(e.code)) {
    selectBait(["crumb", "worm", "moth"][Number(e.code.slice(-1)) - 1]);
  }
});
addEventListener("keyup", (e) => {
  if (e.code === "Space") { e.preventDefault(); pressUp(); }
});

function selectBait(id) {
  state.bait = id;
  sfx.plip();
  refreshHud(state);
}
$("bait-row").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-bait]");
  if (btn) selectBait(btn.dataset.bait);
});
$("btn-keep").addEventListener("click", keepCatch);
$("btn-release").addEventListener("click", releaseCatch);
$("btn-sell").addEventListener("click", sellBucket);
$("btn-shop-sell").addEventListener("click", sellBucket);
$("btn-next-day").addEventListener("click", nextDay);
$("btn-sound").addEventListener("click", () => {
  $("btn-sound").textContent = setSound(!soundOn()) ? "🔊" : "🔇";
});

function toggleShop() {
  const el = $("shop");
  const opening = el.classList.contains("hidden");
  closeModals();
  if (opening && phase !== "card") {
    refreshShop(state);
    el.classList.remove("hidden");
    modalOpen = true;
  }
}
function toggleSpecies() {
  const el = $("species");
  const opening = el.classList.contains("hidden");
  closeModals();
  if (opening && phase !== "card") {
    refreshSpecies(state);
    el.classList.remove("hidden");
    modalOpen = true;
  }
}
function closeModals() {
  $("shop").classList.add("hidden");
  $("species").classList.add("hidden");
  if (phase !== "card" && $("day-end").classList.contains("hidden")) modalOpen = false;
}
$("btn-shop").addEventListener("click", toggleShop);
$("btn-log").addEventListener("click", toggleSpecies);
$("btn-shop-close").addEventListener("click", closeModals);
$("btn-species-close").addEventListener("click", closeModals);
$("shop-items").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-buy]");
  if (!btn || btn.disabled) return;
  buyUpgrade(btn.dataset.buy);
});

function buyUpgrade(id) {
  const item = SHOP.find((s) => s.id === id);
  const price = shopPrice(state, item);
  if (state.upgrades[id] >= item.max || state.coins < price) { sfx.denied(); return; }
  state.coins -= price;
  state.upgrades[id] += 1;
  sfx.buy();
  toast(`${item.icon} ${item.tiers[state.upgrades[id] - 1]} — yours!`);
  sparkle(640, 360, 20);
  refreshHud(state);
  refreshShop(state);
  save();
}

// --- persistence --------------------------------------------------------------
function save() {
  if (seeded) return;
  try { localStorage.setItem("moonfish-market", JSON.stringify(state)); } catch { /* private mode */ }
}
function load() {
  if (seeded) return null;
  try {
    const raw = localStorage.getItem("moonfish-market");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.upgrades && parsed.quest ? parsed : null;
  } catch { return null; }
}

// --- main loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function update(dt) {
  // ambient life
  for (const sh of shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 1300) { sh.x = 1300; sh.dir = -1; }
    if (sh.x < 360) { sh.x = 360; sh.dir = 1; }
    if (phase === "waiting" && bobber && Math.random() < 0.004) {
      sh.dir = bobber.x > sh.x ? 1 : -1;   // curious fish drift to the bobber
    }
  }
  particles = particles.filter((p) => (p.age += dt) < p.life);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  ripples = ripples.filter((r) => (r.age += dt) < r.life);
  if (Math.random() < dt * 0.5) {
    ripples.push({ x: 430 + Math.random() * 800, y: 470 + Math.random() * 190, age: 0, life: 1.6 });
  }

  if (phase === "charging") {
    charge = Math.min(1, charge + dt / 1.15);
    if (charge >= 1) prompt("FULL POWER — release!");
  } else if (phase === "flying" && flight) {
    flight.t += dt;
    if (flight.t >= flight.dur) landBobber();
  } else if (phase === "waiting") {
    waitTimer -= dt;
    nibbleTimer -= dt;
    if (bobber) bobber.dip = Math.max(0, bobber.dip - dt * 14);
    if (nibbleTimer <= 0 && waitTimer > 0.5) {
      nibbleTimer = rng.range(0.8, 1.6);
      if (bobber) { bobber.dip = 5; ripples.push({ x: bobber.x, y: bobber.y + 4, age: 0, life: 1.1 }); }
      sfx.plip();
    }
    if (waitTimer <= 0) startBite();
  } else if (phase === "bite") {
    biteTimer -= dt;
    if (bobber) bobber.dip = 9 + Math.sin(elapsed * 22) * 3;
    if (biteTimer <= 0) missBite("It spat the bait and vanished. Patience, angler.");
  } else if (phase === "fight" && fight) {
    fight.holding = pressHeld;
    updateFight(fight, state, dt);
    // the fish is dragged toward the dock and leaps as it tires
    const startX = bobber ? bobber.x : 820;
    fight.x = startX - (startX - 430) * (fight.progress / 100) +
      Math.sin(elapsed * 3.1) * 26 * (1 - fight.progress / 130);
    const leap = Math.max(0, Math.sin(elapsed * 2.6)) * (26 + fight.tension * 0.55);
    fight.y = (bobber ? bobber.y : 545) - leap;
    if (Math.random() < dt * (2 + fight.tension / 14)) {
      splash(fight.x, (bobber ? bobber.y : 545) + 6, 7, "#bfe6ff", 0.8);
    }
    reelClickTimer -= dt;
    if (fight.holding && reelClickTimer <= 0) { reelClickTimer = 0.11; sfx.reelClick(); }
    strainTimer -= dt;
    if (fight.tension > safeBand(state).hi && strainTimer <= 0) {
      strainTimer = 0.4; sfx.strain();
    }
    updateFightUi(fight, safeBand(state));
    if (fight.outcome) fightOutcome();
  }
}

function render() {
  const tip = rodTip();
  let line = null, bobberView = null, hookedFish = null, biteCue = null;

  if (phase === "flying" && flight) {
    const t = Math.min(1, flight.t / flight.dur);
    const x = flight.fromX + (flight.toX - flight.fromX) * t;
    const y = flight.fromY + (flight.toY - flight.fromY) * t - Math.sin(t * Math.PI) * 150;
    line = { fromX: tip.x, fromY: tip.y, toX: x, toY: y, bend: 0.15 };
    bobberView = { x, y, dip: 0 };
  } else if (bobber && ["waiting", "bite"].includes(phase)) {
    const bobY = bobber.y + Math.sin(elapsed * 2.2) * 2.4;
    line = { fromX: tip.x, fromY: tip.y, toX: bobber.x, toY: bobY - bobber.dip, bend: 0.55 };
    bobberView = { x: bobber.x, y: bobY, dip: bobber.dip };
    if (phase === "bite") biteCue = { x: bobber.x, y: bobY };
  } else if (phase === "fight" && fight) {
    line = { fromX: tip.x, fromY: tip.y, toX: fight.x, toY: fight.y, bend: 0.05 };
    hookedFish = {
      species: fight.species, x: fight.x, y: fight.y,
      size: 92 + Math.min(90, fight.kg * 20),
      flip: Math.sin(elapsed * 1.7) > 0 ? -1 : 1,
    };
  } else if (phase === "charging") {
    line = { fromX: tip.x, fromY: tip.y, toX: tip.x + 26, toY: tip.y + 34, bend: 0.7 };
    bobberView = { x: tip.x + 26, y: tip.y + 40, dip: 0 };
  }

  drawScene(ctx, {
    hour: state.hour,
    weather: state.weather,
    t: elapsed,
    shadows,
    particles,
    ripples,
    aim: phase === "idle" || phase === "charging"
      ? { x: aim.x, y: aim.y, power: phase === "charging" ? charge : 0 } : null,
    line, bobber: bobberView, hookedFish, biteCue,
    lanternLevel: state.upgrades.lantern,
    bucketCount: state.bucket.length,
    fisherLean: phase === "fight" && fight ? Math.min(1, fight.tension / 90) : charge * 0.3,
    rodTip: tip,
    rodBend: tip.bend,
  });
}

refreshHud(state);
setPhase("idle");
toast("🌙 Day " + state.day + " at Moonlake — " + state.quest.text, 3800);
requestAnimationFrame(frame);

// A small honest window for playtests: read the phase, drive real input.
window.__moonfish = {
  get phase() { return phase; },
  get state() { return state; },
  get fight() { return fight; },
  get bobber() { return bobber; },
};
