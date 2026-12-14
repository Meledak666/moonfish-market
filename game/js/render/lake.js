// render/lake.js — painting Moonlake on canvas: dusk sky, parallax ridges,
// moonpath on the water, the dock, the fisher, the line, the fish.
// Everything is drawn from code; there are no image files in this game.

const W = 1280, H = 720, HORIZON = 402;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return [0, 1, 2].map((i) => Math.round(lerp(c1[i], c2[i], t)));
}
function rgb(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// Sky keyframes by hour: 18 dusk gold, 20 violet, 22 deep night, 26 pre-dawn.
const SKY_KEYS = [
  { h: 18, top: [58, 62, 128], mid: [214, 120, 92], low: [255, 190, 110] },
  { h: 20, top: [26, 32, 84], mid: [110, 70, 130], low: [232, 130, 96] },
  { h: 22, top: [10, 16, 52], mid: [40, 48, 104], low: [96, 84, 140] },
  { h: 26, top: [14, 22, 58], mid: [52, 62, 116], low: [120, 110, 150] },
];
function skyAt(hour) {
  const keys = SKY_KEYS;
  if (hour <= keys[0].h) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (hour <= keys[i].h) {
      const t = (hour - keys[i - 1].h) / (keys[i].h - keys[i - 1].h);
      return {
        top: mix(keys[i - 1].top, keys[i].top, t),
        mid: mix(keys[i - 1].mid, keys[i].mid, t),
        low: mix(keys[i - 1].low, keys[i].low, t),
      };
    }
  }
  return keys[keys.length - 1];
}

// Fixed starfield / fireflies so the night is the same every visit.
const STARS = Array.from({ length: 170 }, (_, i) => ({
  x: (i * 761) % W, y: (i * 389) % 340, r: 0.6 + ((i * 37) % 10) / 7,
  tw: (i % 13) / 13,
}));
const PINES_FAR = Array.from({ length: 46 }, (_, i) => ({
  x: i * 29 + ((i * 53) % 17), h: 34 + ((i * 71) % 44),
}));
const PINES_NEAR = Array.from({ length: 30 }, (_, i) => ({
  x: i * 45 + ((i * 31) % 23), h: 52 + ((i * 97) % 58),
}));

function pine(ctx, x, baseY, h, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.24, baseY - h * 0.34);
  ctx.lineTo(x - h * 0.1, baseY - h * 0.34);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x + h * 0.1, baseY - h * 0.34);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.34);
  ctx.closePath(); ctx.fill();
}

function ridge(ctx, baseY, amp, colour, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY); ctx.closePath(); ctx.fill();
}

// One fish, drawn anywhere: in the lake, on the line, on the catch card.
export function drawFish(ctx, sp, x, y, size, flip = 1, t = 0, ghost = false) {
  const wag = Math.sin(t * 9) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(t * 5) * 0.05);
  if (ghost) ctx.globalAlpha = 0.2;
  const L = size, Hh = size * 0.33;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -Hh * (0.75 + wag), -L * 0.78, -Hh * 0.95);
  ctx.quadraticCurveTo(-L * 0.62, 0, -L * 0.78, Hh * 0.95);
  ctx.quadraticCurveTo(-L * 0.72, Hh * (0.75 - wag), -L * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.62, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 1.05, L * 0.28, -Hh * 0.62);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.18, L * 0.54, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.18, L * 0.28, Hh * 0.62);
  ctx.quadraticCurveTo(-L * 0.1, Hh * 1.05, -L * 0.48, 0);
  ctx.fill();
  // stripes
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sp.stripe; ctx.globalAlpha *= 0.5;
  for (let i = 0; i < 3; i++) {
    const sx = -L * 0.22 + i * L * 0.2;
    ctx.beginPath();
    ctx.ellipse(sx, 0, L * 0.045, Hh * 1.05, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -Hh * 0.82);
  ctx.quadraticCurveTo(L * 0.05, -Hh * 1.28, L * 0.22, -Hh * 0.7);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.62, -L * 0.12, -Hh * 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.12, Hh * 0.42, L * 0.13, Hh * 0.3, 0.7 + wag, 0, Math.PI * 2);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = sp.stripe; ctx.lineWidth = Math.max(1.5, size * 0.02); ctx.globalAlpha *= 0.8;
  ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.62, -1.1, 1.1); ctx.stroke();
  ctx.globalAlpha = ghost ? 0.2 : 1;
  ctx.fillStyle = "#10142e";
  ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.22, Math.max(2, size * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(L * 0.395, -Hh * 0.27, Math.max(0.8, size * 0.016), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#10142e"; ctx.lineWidth = Math.max(1.2, size * 0.016);
  ctx.beginPath(); ctx.arc(L * 0.5, Hh * 0.08, size * 0.05, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

export function drawScene(ctx, view) {
  const { hour, weather, t } = view;
  const sky = skyAt(hour);
  const night = Math.min(1, Math.max(0, (hour - 18.6) / 2.4));

  // sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  skyGrad.addColorStop(0, rgb(sky.top));
  skyGrad.addColorStop(0.62, rgb(sky.mid));
  skyGrad.addColorStop(1, rgb(sky.low));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  // stars fade in with the night
  for (const s of STARS) {
    const a = night * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + s.tw * 6.28)));
    if (a < 0.03) continue;
    ctx.fillStyle = `rgba(255,246,221,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }

  // the moon climbs as the night deepens; moonbloom makes it huge
  const moonT = Math.min(1, Math.max(0, (hour - 18) / 8));
  const moonX = lerp(872, 672, moonT);
  const moonY = lerp(215, 96, moonT);
  const moonR = weather === "moonbloom" ? 62 : 42;
  const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.4);
  glow.addColorStop(0, "rgba(255,233,168,0.5)");
  glow.addColorStop(1, "rgba(255,233,168,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - moonR * 4.4, moonY - moonR * 4.4, moonR * 8.8, moonR * 8.8);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(214,190,140,0.55)";
  for (const [dx, dy, r] of [[-0.3, -0.15, 0.16], [0.22, 0.3, 0.12], [0.35, -0.35, 0.09], [-0.12, 0.42, 0.08]]) {
    ctx.beginPath(); ctx.arc(moonX + dx * moonR, moonY + dy * moonR, r * moonR, 0, Math.PI * 2); ctx.fill();
  }

  // parallax ridges + pine shores
  ridge(ctx, HORIZON + 6, 118, rgb(mix(sky.mid, [16, 22, 54], 0.55)), 1.7);
  for (const p of PINES_FAR) pine(ctx, p.x, HORIZON + 8, p.h, "rgba(24,34,72,0.85)");
  ridge(ctx, HORIZON + 22, 58, rgb(mix(sky.top, [8, 14, 38], 0.6)), 4.2);
  for (const p of PINES_NEAR) pine(ctx, p.x, HORIZON + 26, p.h, "rgba(10,18,44,0.95)");

  // water
  const water = ctx.createLinearGradient(0, HORIZON, 0, H);
  water.addColorStop(0, rgb(mix(sky.low, [20, 40, 92], 0.45)));
  water.addColorStop(0.25, rgb(mix(sky.mid, [12, 28, 74], 0.62)));
  water.addColorStop(1, "#081233");
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON + 18, W, H - HORIZON);

  // moonpath: shimmering dashes under the moon
  for (let i = 0; i < 90; i++) {
    const yy = HORIZON + 30 + i * 3.4;
    const spread = 14 + i * 1.5;
    const xx = moonX + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.6 + i) * 6;
    const len = 12 + ((i * 37) % 30) + i * 0.35;
    const a = 0.34 * (1 - i / 110) * (0.6 + 0.4 * Math.sin(t * 2.4 + i * 1.7));
    if (a <= 0.02) continue;
    ctx.fillStyle = `rgba(255,233,168,${a.toFixed(3)})`;
    ctx.fillRect(xx - len / 2, yy, len, 2.2);
  }
  // gentle wave lines
  ctx.strokeStyle = "rgba(160,200,255,0.13)";
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const yy = HORIZON + 52 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = yy + Math.sin(x * 0.02 + t * 1.3 + row * 1.9) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // fish shadows cruising under the surface
  for (const sh of view.shadows) {
    drawFish(ctx, sh.species, sh.x, sh.y, sh.size, sh.dir, t + sh.phase, true);
  }

  // ripples
  for (const r of view.ripples) {
    ctx.strokeStyle = `rgba(190,225,255,${(0.5 * (1 - r.age / r.life)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + r.age * 46, (8 + r.age * 46) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawDock(ctx, view, t);
  drawMarketStall(ctx, view, t);

  // aim ring while deciding where to cast
  if (view.aim) {
    const { x, y, power } = view.aim;
    ctx.strokeStyle = "rgba(255,215,106,0.9)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.ellipse(x, y, 30 + Math.sin(t * 5) * 3, 10 + Math.sin(t * 5) * 1.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    if (power > 0) {
      ctx.fillStyle = "rgba(10,16,44,0.75)";
      ctx.fillRect(x - 46, y - 44, 92, 13);
      const pg = ctx.createLinearGradient(x - 46, 0, x + 46, 0);
      pg.addColorStop(0, "#7fd8ff"); pg.addColorStop(0.7, "#ffd76a"); pg.addColorStop(1, "#ff8a5a");
      ctx.fillStyle = pg;
      ctx.fillRect(x - 44, y - 42, 88 * power, 9);
    }
  }

  // the line, the bobber, the fish on the end of it
  if (view.line) {
    const { fromX, fromY, toX, toY, bend } = view.line;
    ctx.strokeStyle = "rgba(240,246,255,0.92)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    const midX = (fromX + toX) / 2;
    const midY = Math.min(fromY, toY) - 26 + bend * 90;
    ctx.quadraticCurveTo(midX, midY, toX, toY);
    ctx.stroke();
  }
  if (view.bobber) {
    const { x, y, dip } = view.bobber;
    ctx.fillStyle = "#e84a4a";
    ctx.beginPath(); ctx.arc(x, y - dip, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff6dd";
    ctx.beginPath(); ctx.arc(x, y - dip, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#ffd76a";
    ctx.fillRect(x - 1.6, y - dip - 17, 3.2, 10);
    ctx.beginPath(); ctx.arc(x, y - dip - 19, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  if (view.hookedFish) {
    const f = view.hookedFish;
    drawFish(ctx, f.species, f.x, f.y, f.size, f.flip, t * 2.2);
  }
  if (view.biteCue) {
    const { x, y } = view.biteCue;
    const pulse = 1 + Math.sin(t * 16) * 0.14;
    ctx.save();
    ctx.translate(x, y - 58); ctx.scale(pulse, pulse);
    ctx.fillStyle = "#ffd76a";
    ctx.strokeStyle = "#7a4a08"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7a2a08";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("!", 0, 1);
    ctx.restore();
  }

  // particles: splashes, sparkles, fireflies
  for (const p of view.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const fx = (i * 331 + Math.sin(t * 0.4 + i * 2.3) * 42) % W;
    const fy = 420 + ((i * 173) % 190) + Math.cos(t * 0.6 + i * 1.7) * 16;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 2.9));
    ctx.fillStyle = `rgba(255,230,140,${(a * night).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
  }

  // weather veils
  if (weather === "mist") {
    for (let i = 0; i < 5; i++) {
      const yy = 380 + i * 52;
      const grad = ctx.createLinearGradient(0, yy - 26, 0, yy + 26);
      grad.addColorStop(0, "rgba(205,220,245,0)");
      grad.addColorStop(0.5, `rgba(205,220,245,${0.13 + 0.05 * Math.sin(t * 0.5 + i)})`);
      grad.addColorStop(1, "rgba(205,220,245,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, yy - 26, W, 52);
    }
  } else if (weather === "rain") {
    ctx.strokeStyle = "rgba(175,205,255,0.4)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 197 + t * 340) % (W + 80)) - 40;
      const y = (i * 149 + t * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  } else if (weather === "moonbloom") {
    for (let i = 0; i < 40; i++) {
      const x = (i * 271 + Math.sin(t * 0.7 + i) * 30) % W;
      const y = 120 + ((i * 131 + t * 14) % 460);
      ctx.fillStyle = `rgba(255,240,190,${0.3 + 0.4 * Math.abs(Math.sin(t + i * 2))})`;
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(2,4,18,0.42)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawDock(ctx, view, t) {
  // planks reaching from the left shore
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(0, 492, 352, 15);
  ctx.fillStyle = "#4c3823";
  for (let x = 6; x < 348; x += 34) ctx.fillRect(x, 492, 29, 15);
  ctx.fillStyle = "#2c2014";
  for (const x of [38, 150, 262, 336]) ctx.fillRect(x, 505, 13, 74);
  ctx.fillStyle = "rgba(255,190,110,0.16)";
  ctx.fillRect(0, 492, 352, 3);

  // lantern post + glow (brighter with lantern upgrades)
  const lampGlow = 0.5 + view.lanternLevel * 0.35;
  const lg = ctx.createRadialGradient(120, 414, 6, 120, 414, 150 + view.lanternLevel * 40);
  lg.addColorStop(0, `rgba(255,196,96,${0.5 * lampGlow})`);
  lg.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 260, 330, 310);
  ctx.strokeStyle = "#241a10"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(120, 494); ctx.lineTo(120, 418); ctx.lineTo(152, 418); ctx.stroke();
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath(); ctx.ellipse(152, 436, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.ellipse(152, 436, 7.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7a4a08"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(152, 436, 13, 17, 0, 0, Math.PI * 2); ctx.stroke();

  // bucket beside the fisher, fuller as it fills
  ctx.fillStyle = "#5a6a8a";
  ctx.beginPath();
  ctx.moveTo(226, 462); ctx.lineTo(262, 462); ctx.lineTo(256, 494); ctx.lineTo(232, 494);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7fd8ff";
  ctx.fillRect(228, 462, 32, 4);
  if (view.bucketCount > 0) {
    ctx.fillStyle = "#ffd76a";
    ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(String(view.bucketCount), 244, 484);
  }

  drawFisher(ctx, view, t);
}

function drawFisher(ctx, view, t) {
  const x = 306, feetY = 494;
  const lean = view.fisherLean || 0;         // -1..1, fights pull him forward
  const bob = Math.sin(t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feetY + bob);
  ctx.rotate(lean * 0.13);
  // coat body
  ctx.fillStyle = "#27406e";
  ctx.beginPath();
  ctx.moveTo(-17, 0); ctx.quadraticCurveTo(-20, -58, -9, -82);
  ctx.lineTo(11, -82); ctx.quadraticCurveTo(20, -52, 17, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(-2, -80, 4, 76);
  // boots
  ctx.fillStyle = "#1c1410";
  ctx.fillRect(-16, -8, 13, 8); ctx.fillRect(4, -8, 14, 8);
  // head + wide hat
  ctx.fillStyle = "#f0c49a";
  ctx.beginPath(); ctx.arc(2, -94, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c98f3a";
  ctx.beginPath(); ctx.ellipse(2, -103, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -108, 14, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#7a4a08"; ctx.fillRect(-12, -106, 28, 4);
  // scarf
  ctx.fillStyle = "#e86a4a";
  ctx.fillRect(-9, -84, 22, 8);
  ctx.beginPath();
  ctx.moveTo(-9, -78); ctx.quadraticCurveTo(-24 - Math.sin(t * 3) * 4, -62, -18, -48);
  ctx.lineTo(-6, -56); ctx.closePath(); ctx.fill();
  // arms to the rod grip
  const gripX = 34, gripY = -66;
  ctx.strokeStyle = "#27406e"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(8, -74); ctx.quadraticCurveTo(24, -62, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -70); ctx.quadraticCurveTo(18, -52, gripX - 9, gripY + 9); ctx.stroke();
  ctx.fillStyle = "#f0c49a";
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // the rod: a bending curve from grip to tip; tip is where the line starts
  const tip = view.rodTip;
  const grip = { x: x + 34 + lean * 12, y: feetY - 66 + bob };
  ctx.strokeStyle = "#8a5a2e"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 18 - view.rodBend * 30, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,215,106,0.75)"; ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const tt = i / 5;
    const px = lerp(grip.x, tip.x, tt), py = lerp(grip.y, tip.y, tt) - Math.sin(tt * Math.PI) * (10 + view.rodBend * 16);
    ctx.beginPath(); ctx.arc(px, py + 4, 3.4 - tt * 1.4, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawMarketStall(ctx, view, t) {
  // A little night-market stall on the far shore, lanterns swaying.
  const x = 1052, y = 452;
  ctx.fillStyle = "rgba(8,12,34,0.9)";
  ctx.fillRect(x - 78, y - 64, 10, 66);
  ctx.fillRect(x + 68, y - 64, 10, 66);
  ctx.fillRect(x - 84, y - 26, 168, 10);
  // striped awning
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? "#8a3a4a" : "#e8d8b8";
    ctx.beginPath();
    ctx.moveTo(x - 92 + i * 27, y - 64);
    ctx.lineTo(x - 65 + i * 27, y - 64);
    ctx.lineTo(x - 58 + i * 27, y - 88);
    ctx.lineTo(x - 85 + i * 27, y - 88);
    ctx.closePath(); ctx.fill();
  }
  // crates of glowing fish
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = "#4c3823";
    ctx.fillRect(x - 70 + i * 50, y - 24, 44, 22);
    ctx.fillStyle = ["#7fd8ff", "#ffd76a", "#8fe3a8"][i];
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2 + i * 2);
    ctx.beginPath(); ctx.ellipse(x - 48 + i * 50, y - 25, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // string lanterns
  for (let i = 0; i < 5; i++) {
    const lx = x - 76 + i * 38;
    const ly = y - 58 + Math.sin(t * 1.6 + i * 1.3) * 3 + Math.abs(i - 2) * -4;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    g.addColorStop(0, "rgba(255,196,96,0.55)"); g.addColorStop(1, "rgba(255,196,96,0)");
    ctx.fillStyle = g; ctx.fillRect(lx - 34, ly - 34, 68, 68);
    ctx.fillStyle = ["#ffb84d", "#ff8a7a", "#ffd76a", "#8fe3a8", "#7fd8ff"][i];
    ctx.beginPath(); ctx.ellipse(lx, ly, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,233,168,0.92)";
  ctx.font = "italic 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("night market", x, y + 18);
}
