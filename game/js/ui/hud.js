// ui/hud.js — every DOM panel: ledger, catch log, bait row, market shelves,
// species collection, catch card, day summary. Reads state, never owns it.

import { SPECIES, RARITIES, BAITS, SHOP, WEATHERS } from "../data/species.js";
import {
  bucketValue, bucketCapacity, questProgress, clockLabel, shopPrice, speciesById,
} from "../systems/fishing.js";
import { drawFish } from "../render/lake.js";

const $ = (id) => document.getElementById(id);

export function refreshHud(state) {
  $("ui-day").textContent = state.day;
  $("ui-clock").textContent = clockLabel(state.hour);
  const sky = WEATHERS.find((w) => w.id === state.weather);
  $("ui-weather").textContent = `${sky.icon} ${sky.label}`;
  $("ui-coins").textContent = `${state.coins}c`;
  $("ui-caught").textContent = `${state.log.length} fish`;
  $("ui-bucket").textContent = `${bucketValue(state)}c · ${state.bucket.length}/${bucketCapacity(state)}`;
  $("sell-value").textContent = `${bucketValue(state)}c`;

  const q = questProgress(state);
  $("ui-quest").textContent = state.quest.text + (state.questDone ? " ✓" : "");
  $("ui-quest-fill").style.width = `${(q.now / q.amount) * 100}%`;
  $("ui-quest-progress").textContent =
    `${q.now} / ${q.amount} · reward ${state.quest.reward}c${state.questDone ? " · paid!" : ""}`;

  const found = Object.keys(state.collection).length;
  $("ui-species-count").textContent = `${found} / ${SPECIES.length} species`;
  const log = $("ui-log");
  if (!state.log.length) {
    log.innerHTML = `<li class="empty">No fish yet. The moon is listening…</li>`;
  } else {
    log.innerHTML = state.log.slice(0, 6).map((c) =>
      `<li><b class="rarity-${c.rarity}">${c.name}</b><span>${c.kg.toFixed(1)} kg</span>` +
      `<span class="price">${c.price}c</span></li>`).join("");
  }
  const best = state.bestToday ? `${state.bestToday.name} ${state.bestToday.price}c` : "—";
  $("ui-day-worth").textContent = `${state.earnedToday}c earned · best ${best}`;
  refreshBaits(state);
}

export function refreshBaits(state) {
  $("bait-row").innerHTML = BAITS.map((b, i) =>
    `<button class="bait${state.bait === b.id ? " selected" : ""}" data-bait="${b.id}" ` +
    `title="${b.blurb}">${b.icon} ${b.name.split(" ")[1] || b.name}` +
    `<small>${b.cost ? b.cost + "c" : "free"} · key ${i + 1}</small></button>`).join("");
}

let toastTimer = null;
export function toast(text, ms = 2600) {
  const node = $("toast");
  node.textContent = text;
  node.style.opacity = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.style.opacity = "0"; }, ms);
}
export function prompt(text) { $("prompt").textContent = text; }

export function showCatchCard(state, caught, isNew) {
  const sp = speciesById(caught.speciesId);
  $("catch-rarity").textContent =
    `${RARITIES[caught.rarity].label}${isNew ? " · ✨ NEW SPECIES!" : ""}`;
  $("catch-rarity").className = `rarity-${caught.rarity}`;
  $("catch-name").textContent = caught.name;
  $("catch-flavour").textContent = sp.flavour;
  $("catch-weight").textContent = `${caught.kg.toFixed(1)} kg`;
  $("catch-price").textContent = `${caught.price}c`;
  $("catch-count").textContent = `${state.log.length} fish`;
  const c = $("catch-fish");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  const glow = ctx.createRadialGradient(170, 85, 10, 170, 85, 150);
  glow.addColorStop(0, "rgba(127,216,255,0.35)");
  glow.addColorStop(1, "rgba(127,216,255,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, c.width, c.height);
  drawFish(ctx, sp, 170, 88, Math.min(250, 120 + caught.kg * 26), 1, 0.6);
  $("catch-card").classList.remove("hidden");
}
export function hideCatchCard() { $("catch-card").classList.add("hidden"); }

export function refreshShop(state) {
  $("shop-coins").textContent = `${state.coins}c`;
  $("shop-bucket").textContent = `${bucketValue(state)}c (${state.bucket.length} fish)`;
  $("shop-items").innerHTML = SHOP.map((item) => {
    const level = state.upgrades[item.id];
    const maxed = level >= item.max;
    const price = maxed ? null : shopPrice(state, item);
    const pips = "●".repeat(level) + "○".repeat(item.max - level);
    const next = maxed ? "The finest on the lake." : `Next: ${item.tiers[level]}`;
    return `<div class="shop-item">
      <div class="icon">${item.icon}</div>
      <div><h3>${item.name} <span class="pips">${pips}</span></h3>
      <p>${item.blurb}<br><i>${next}</i></p></div>
      <button data-buy="${item.id}" ${maxed || state.coins < price ? "disabled" : ""}>
        ${maxed ? "MAX" : `BUY ${price}c`}</button>
    </div>`;
  }).join("");
}

export function refreshSpecies(state) {
  const found = Object.keys(state.collection).length;
  $("species-count").textContent = `${found} / ${SPECIES.length}`;
  const grid = $("species-grid");
  grid.innerHTML = SPECIES.map((sp) => {
    const got = state.collection[sp.id];
    return `<div class="species-cell${got ? "" : " locked"}">
      <canvas width="150" height="64" data-species="${sp.id}"></canvas>
      <h4>${got ? sp.name : "· · ·"}</h4>
      <p class="rarity-${sp.rarity}">${RARITIES[sp.rarity].label}</p>
      <p>${got ? `×${got.count} · best ${got.bestKg.toFixed(1)} kg` : "not yet caught"}</p>
    </div>`;
  }).join("");
  for (const canvas of grid.querySelectorAll("canvas")) {
    const sp = speciesById(canvas.dataset.species);
    const ctx = canvas.getContext("2d");
    if (!state.collection[sp.id]) {
      drawFish(ctx, { ...sp, body: "#2a3560", belly: "#2a3560", fin: "#1c2548", stripe: "#1c2548" },
        75, 34, 104, 1, 0.4, true);
    } else {
      drawFish(ctx, sp, 75, 34, 104, 1, 0.4);
    }
  }
}

export function showDayEnd(state, questPaid) {
  $("day-end-title").textContent = `🌙 DAY ${state.day} — THE LEDGER CLOSES`;
  const q = questProgress(state);
  $("day-end-body").innerHTML =
    `Fish caught tonight: <span class="gold">${state.log.length}</span><br>` +
    `Earned at the market: <span class="gold">${state.earnedToday}c</span><br>` +
    `Best catch: <span class="gold">${state.bestToday ? `${state.bestToday.name} (${state.bestToday.price}c)` : "the one that got away"}</span><br>` +
    `Today's order: ${state.quest.text} — ${q.done || questPaid ? `<span class="gold">done, +${state.quest.reward}c</span>` : `${q.now}/${q.amount}, unpaid`}<br>` +
    `Species in the book: <span class="gold">${Object.keys(state.collection).length} / ${SPECIES.length}</span> · Coins: <span class="gold">${state.coins}c</span>`;
  $("day-end").classList.remove("hidden");
}

export function updateFightUi(fight, band) {
  $("fight-name").textContent = `${fight.species.name} — ${fight.kg.toFixed(1)} kg on the line!`;
  const fill = $("tension-fill");
  fill.style.width = `${Math.min(100, fight.tension)}%`;
  $("tension-needle").style.left = `${Math.min(100, fight.tension)}%`;
  const safe = $("tension-safe");
  safe.style.left = `${band.lo}%`;
  safe.style.width = `${band.hi - band.lo}%`;
  $("progress-fill").style.width = `${fight.progress}%`;
  $("fight").classList.toggle("hidden", false);
}
export function hideFightUi() { $("fight").classList.add("hidden"); }
