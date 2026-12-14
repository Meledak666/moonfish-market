// data/species.js — the fourteen fish of Moonlake, the baits, the market
// shelves and the daily orders. Pure data; every system reads from here.
//
// A species: rarity tier, weight range (kg), base price per kg, how it fights
// (pattern), when it feeds (hours 18..26, where 24 = midnight), which sky it
// loves, and the colours the painter uses. `fight` drives systems/fishing.js.

export const RARITIES = {
  common:    { label: "COMMON",    weight: 100 },
  uncommon:  { label: "UNCOMMON",  weight: 46 },
  rare:      { label: "RARE",      weight: 18 },
  epic:      { label: "EPIC",      weight: 6 },
  legendary: { label: "LEGENDARY", weight: 1.6 },
};

export const SPECIES = [
  { id: "minnow", name: "Dusk Minnow", rarity: "common", kg: [0.1, 0.5], priceKg: 26,
    fight: "timid", power: 0.55, hours: [18, 26], sky: "any",
    body: "#9fc7e8", belly: "#eaf6ff", fin: "#5b8fc4", stripe: "#3f6ea8",
    flavour: "Small, silver, and absolutely certain it is the moon." },
  { id: "perch", name: "Lantern Perch", rarity: "common", kg: [0.3, 1.1], priceKg: 34,
    fight: "timid", power: 0.7, hours: [18, 24], sky: "any",
    body: "#e8b45a", belly: "#fff0c8", fin: "#c47f2e", stripe: "#8a5a1d",
    flavour: "Glows faintly where the lantern light touches the water." },
  { id: "carp", name: "Copper Carp", rarity: "common", kg: [0.8, 2.6], priceKg: 30,
    fight: "steady", power: 0.85, hours: [18, 26], sky: "any",
    body: "#c97e4a", belly: "#f2d3ac", fin: "#9c5527", stripe: "#7a3f1a",
    flavour: "An old coin of a fish. The market respects it." },
  { id: "trout", name: "Mist Trout", rarity: "uncommon", kg: [0.5, 1.8], priceKg: 58,
    fight: "dasher", power: 1.0, hours: [19, 26], sky: "mist",
    body: "#7fd8c8", belly: "#e6fff8", fin: "#3fa88f", stripe: "#2a7a66",
    flavour: "Only bites when the mist is thick enough to hide in." },
  { id: "pike", name: "Reed Pike", rarity: "uncommon", kg: [1.2, 3.8], priceKg: 52,
    fight: "dasher", power: 1.1, hours: [18, 23], sky: "any",
    body: "#6fa85a", belly: "#e2f2c8", fin: "#477a38", stripe: "#2f5524",
    flavour: "A green spear with opinions about your bait." },
  { id: "catfish", name: "Mud Catfish", rarity: "uncommon", kg: [1.5, 4.5], priceKg: 48,
    fight: "diver", power: 1.15, hours: [20, 26], sky: "any",
    body: "#7a7f9c", belly: "#d5d9ea", fin: "#4c5170", stripe: "#333856",
    flavour: "Whiskers first. It has read the bottom of the lake." },
  { id: "koi", name: "Paper Koi", rarity: "rare", kg: [0.6, 2.0], priceKg: 120,
    fight: "spinner", power: 1.2, hours: [18, 22], sky: "clear",
    body: "#fff4e0", belly: "#ffffff", fin: "#ffb84d", stripe: "#e86a4a",
    flavour: "Folded by somebody's grandmother, released at dusk." },
  { id: "eel", name: "Static Eel", rarity: "rare", kg: [0.8, 2.4], priceKg: 110,
    fight: "spinner", power: 1.3, hours: [21, 26], sky: "rain",
    body: "#4a5ad6", belly: "#b8c4ff", fin: "#ffd76a", stripe: "#2a357f",
    flavour: "Crackles when it rains. Reel gently, hold nothing metal." },
  { id: "sturgeon", name: "Bell Sturgeon", rarity: "rare", kg: [3.0, 7.5], priceKg: 84,
    fight: "steady", power: 1.45, hours: [19, 26], sky: "any",
    body: "#8a93b8", belly: "#e8ecfa", fin: "#5a6288", stripe: "#ffd76a",
    flavour: "Each plate rings a different note when it surfaces." },
  { id: "mothfish", name: "Mothfish", rarity: "epic", kg: [0.4, 1.2], priceKg: 260,
    fight: "dasher", power: 1.5, hours: [22, 26], sky: "clear",
    body: "#e8d8ff", belly: "#ffffff", fin: "#b88aff", stripe: "#7a4ad6",
    flavour: "Drawn to lanterns, allergic to mornings." },
  { id: "glass", name: "Glass Salmon", rarity: "epic", kg: [1.0, 3.0], priceKg: 240,
    fight: "spinner", power: 1.6, hours: [20, 25], sky: "mist",
    body: "#b8f1ff", belly: "#ffffff", fin: "#7fd8ff", stripe: "#3fa7d6",
    flavour: "You can watch its heart decide whether to fight." },
  { id: "ember", name: "Ember Gar", rarity: "epic", kg: [2.0, 5.0], priceKg: 220,
    fight: "diver", power: 1.7, hours: [18, 21], sky: "clear",
    body: "#e86a3a", belly: "#ffd9a8", fin: "#b83a1d", stripe: "#7a1d08",
    flavour: "Last of the sunset, still warm to the touch." },
  { id: "tide", name: "Tidekeeper", rarity: "legendary", kg: [4.0, 8.0], priceKg: 420,
    fight: "diver", power: 1.95, hours: [23, 26], sky: "rain",
    body: "#2a7a9c", belly: "#c8f2ff", fin: "#ffd76a", stripe: "#144a63",
    flavour: "It decides when the lake is full. Tonight it is curious." },
  { id: "sovereign", name: "Moonfish Sovereign", rarity: "legendary", kg: [2.5, 5.5], priceKg: 640,
    fight: "sovereign", power: 2.2, hours: [23, 26], sky: "moonbloom",
    body: "#ffe9a8", belly: "#ffffff", fin: "#ffb84d", stripe: "#7fd8ff",
    flavour: "The crown of Moonlake. It only rises when the moon blooms." },
];

export const BAITS = [
  { id: "crumb", name: "Bread Crumb", icon: "🍞", cost: 0,
    biteSpeed: 1.0, rarityBoost: 1.0, blurb: "Honest. Cheap. Fish respect it." },
  { id: "worm", name: "Glow Worm", icon: "🪱", cost: 6,
    biteSpeed: 1.45, rarityBoost: 1.5, blurb: "Bites come faster, rarer fish notice." },
  { id: "moth", name: "Silver Moth", icon: "🦋", cost: 16,
    biteSpeed: 1.25, rarityBoost: 2.6, blurb: "Epic and legendary fish cannot resist." },
];

export const SHOP = [
  { id: "rod", icon: "🎣", name: "Rod", max: 4, base: 90,
    tiers: ["Bamboo Rod", "Cedar Rod", "Moonwood Rod", "Sovereign Rod"],
    blurb: "Wider safe tension, faster tiredness. Big fish stop laughing." },
  { id: "line", icon: "🧵", name: "Line", max: 4, base: 70,
    tiers: ["Twine Line", "Silk Line", "Spider Line", "Starlight Line"],
    blurb: "Tension climbs slower and forgives your mistakes." },
  { id: "lantern", icon: "🏮", name: "Lantern", max: 3, base: 110,
    tiers: ["Paper Lantern", "Firefly Lantern", "Moonbloom Lantern"],
    blurb: "Rarer fish gather in its light. The Sovereign approves." },
  { id: "bucket", icon: "🪣", name: "Bucket", max: 3, base: 60,
    tiers: ["Big Bucket", "Market Crate", "Coldwater Vault"],
    blurb: "Hold more fish, and they sell for more, fresher." },
];

export const WEATHERS = [
  { id: "clear", label: "Clear", icon: "🌙" },
  { id: "mist", label: "Mist", icon: "🌫️" },
  { id: "rain", label: "Rain", icon: "🌧️" },
  { id: "moonbloom", label: "Moonbloom", icon: "🌕" },
];

export const QUESTS = [
  { kind: "earn", text: "Earn {n}c from the lake", amounts: [150, 320, 600, 1000], reward: 60 },
  { kind: "catch", text: "Catch {n} fish tonight", amounts: [5, 8, 12, 16], reward: 55 },
  { kind: "rare", text: "Catch {n} rare-or-better fish", amounts: [1, 2, 3, 4], reward: 90 },
  { kind: "species", text: "Log {n} different species", amounts: [3, 4, 5, 6], reward: 80 },
];

export const FIGHT_BLURB = {
  timid: "it barely argues",
  steady: "it pulls like a plough",
  dasher: "it dashes in bursts — ease off!",
  diver: "it dives deep and drags",
  spinner: "it spins — tension swings wild",
  sovereign: "the crown itself fights you",
};
