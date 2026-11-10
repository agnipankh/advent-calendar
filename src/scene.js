/* Paints the night scene around the ornaments. Everything is drawn in code,
   so the page needs no image files. Coordinates are fractions of the 2:3 stage.

   Depth order, back to front:
     main canvas  : sky, stars, moon, mountains, forest, village, ground,
                    far snowfall, star glow, the (opaque) tree, snow resting
                    on its branches, fairy lights
     DOM          : ornaments
     front canvas : near snowfall, which lands on the branches and builds up */
(function (root) {
  "use strict";

  const core = root.AdventCore;
  const TAU = Math.PI * 2;
  const MAX_PIXEL_RATIO = 2;
  const MAX_FRAME_SECONDS = 0.05;
  const BULB_COLOURS = ["#ffe6b0", "#ffe6b0", "#ffd27a", "#ff9a9a", "#b9dcff"];
  const MOON = { x: 0.118, y: 0.17, radius: 0.047, thinnestCrescent: 0.07 };
  const SNOW = { startDepth: 0.006, maxDepth: 0.021, gain: 0.0013, landChance: 0.4, stillDepth: 0.014 };
  const HOUSES = [
    { x: 0.075, y: 0.672, size: 0.085, windows: 2, chimney: true },
    { x: 0.2, y: 0.66, size: 0.06, windows: 1, chimney: false },
    { x: 0.81, y: 0.662, size: 0.06, windows: 1, chimney: true },
    { x: 0.925, y: 0.674, size: 0.09, windows: 2, chimney: true }
  ];
  const GIFTS = [
    { x: 0.325, w: 0.1, h: 0.05, box: "#b3122e", ribbon: "#f2c96b" },
    { x: 0.6, w: 0.095, h: 0.046, box: "#1f5fa8", ribbon: "#f4f1e8" },
    { x: 0.425, w: 0.075, h: 0.036, box: "#f1e9d8", ribbon: "#b3122e" },
    { x: 0.69, w: 0.06, h: 0.03, box: "#c88a12", ribbon: "#7a0d20" }
  ];
  const TOTAL_WINDOWS = HOUSES.reduce((sum, house) => sum + house.windows, 0);

  const times = (count) => Array.from({ length: count }, (_, index) => index);

  const tierGeometry = (tree) =>
    tree.rows.map((row, index) => {
      const rowY = tree.firstRowY + index * tree.rowGap;
      return {
        top: index === 0 ? tree.star.y + 0.004 : rowY - tree.rowGap * 1.2,
        bottom: rowY + 0.058,
        halfWidth: row.halfWidth + 0.085,
        scallops: 5 + index
      };
    });

  /* The drooping branch tips along a tier's lower edge. Snow rests on these. */
  const ledgesOf = (tier) => {
    const left = 0.5 - tier.halfWidth;
    const step = (2 * tier.halfWidth) / tier.scallops;
    const height = tier.bottom - tier.top;
    return times(tier.scallops).map((i) => ({
      x0: left + step * i,
      x1: left + step * (i + 1),
      y: tier.bottom - height * 0.03,
      droop: height * 0.19
    }));
  };

  const buildBulbs = (tree, tiers) => {
    const random = core.seededRandom(1224);
    const bulbs = tiers.flatMap((tier, index) => {
      const count = 5 + index * 2;
      const y = tree.firstRowY + index * tree.rowGap + tree.rowGap * 0.5;
      const reach = tier.halfWidth * 0.8;
      return times(count).map((i) => {
        const along = i / (count - 1);
        return {
          x: 0.5 - reach + 2 * reach * along,
          y: y + Math.sin(along * Math.PI) * 0.014,
          colour: BULB_COLOURS[Math.floor(random() * BULB_COLOURS.length)],
          phase: random() * TAU,
          speed: 0.6 + random() * 1.4
        };
      });
    });
    const order = core.shuffled(bulbs.map((_, i) => i), random);
    return bulbs.map((bulb, i) => ({ ...bulb, rank: order.indexOf(i) }));
  };

  const buildStars = () => {
    const random = core.seededRandom(77);
    return times(150).map(() => ({
      x: random(),
      y: random() * 0.6,
      radius: 0.001 + random() * random() * 0.0034,
      phase: random() * TAU,
      speed: 0.4 + random() * 1.6
    }));
  };

  const buildFarFlakes = (count) => {
    const random = core.seededRandom(404);
    return times(count).map(() => ({
      x: random(),
      y: random(),
      radius: 0.0014 + random() * 0.002,
      fall: 0.014 + random() * 0.02,
      sway: 0.004 + random() * 0.01,
      phase: random() * TAU,
      alpha: 0.3 + random() * 0.35
    }));
  };

  const newNearFlake = (random, y) => ({
    x: random(),
    y,
    radius: 0.0032 + random() * 0.0042,
    fall: 0.045 + random() * 0.06,
    sway: 0.008 + random() * 0.016,
    phase: random() * TAU,
    alpha: 0.75 + random() * 0.25
  });

  const create = ({ canvas, frontCanvas, tree, reducedMotion }) => {
    const ctx = canvas.getContext("2d");
    const front = frontCanvas.getContext("2d");
    const backLayer = document.createElement("canvas");
    const treeLayer = document.createElement("canvas");
    const tiers = tierGeometry(tree);
    const ledges = tiers.map(ledgesOf);
    const bulbs = buildBulbs(tree, tiers);
    const stars = buildStars();
    const farFlakes = buildFarFlakes(reducedMotion ? 40 : 80);
    const seedRandom = core.seededRandom(909);
    /* Simulation state: the only data in this file that changes over time. */
    const snow = {
      near: times(reducedMotion ? 24 : 55).map(() => newNearFlake(seedRandom, seedRandom())),
      depth: ledges.map((row) => row.map(() => (reducedMotion ? SNOW.stillDepth : SNOW.startDepth)))
    };
    const view = {
      width: 0,
      height: 0,
      state: { progress: 0, moon: { phase: 0, illumination: 0, waxing: true }, starLit: false }
    };
    const loop = { frame: 0, running: false, last: 0 };

    const px = (fraction) => fraction * view.width;
    const py = (fraction) => fraction * view.height;

    /* ---------- Back layer ---------- */

    const paintSky = (c) => {
      const sky = c.createLinearGradient(0, 0, 0, py(0.72));
      sky.addColorStop(0, "#030614");
      sky.addColorStop(0.45, "#0a1640");
      sky.addColorStop(0.82, "#272c6e");
      sky.addColorStop(1, "#6b4d8c");
      c.fillStyle = sky;
      c.fillRect(0, 0, view.width, view.height);

      [
        { x: 0.78, y: 0.34, reach: 0.75, colour: "64, 214, 170", strength: 0.13 },
        { x: 0.2, y: 0.46, reach: 0.6, colour: "120, 110, 230", strength: 0.12 }
      ].forEach((veil) => {
        const glow = c.createRadialGradient(px(veil.x), py(veil.y), 0, px(veil.x), py(veil.y), px(veil.reach));
        glow.addColorStop(0, `rgba(${veil.colour}, ${veil.strength})`);
        glow.addColorStop(1, `rgba(${veil.colour}, 0)`);
        c.fillStyle = glow;
        c.fillRect(0, 0, view.width, py(0.75));
      });
    };

    const paintMoon = (c) => {
      const { phase, waxing, illumination } = view.state.moon;
      const cx = px(MOON.x);
      const cy = py(MOON.y);
      const radius = px(MOON.radius);
      const half = waxing ? phase : 1 - phase;
      const angle = Math.max(MOON.thinnestCrescent, half) * TAU;
      const terminator = Math.cos(angle);

      const halo = c.createRadialGradient(cx, cy, radius * 0.5, cx, cy, radius * 3.4);
      halo.addColorStop(0, `rgba(255, 244, 214, ${0.08 + 0.26 * illumination})`);
      halo.addColorStop(1, "rgba(255, 244, 214, 0)");
      c.fillStyle = halo;
      c.fillRect(cx - radius * 3.4, cy - radius * 3.4, radius * 6.8, radius * 6.8);

      c.fillStyle = "rgba(150, 168, 225, 0.13)";
      c.beginPath();
      c.arc(cx, cy, radius, 0, TAU);
      c.fill();

      c.save();
      c.translate(cx, cy);
      c.rotate(-0.35);
      c.scale(waxing ? 1 : -1, 1);
      const lit = c.createRadialGradient(radius * 0.3, -radius * 0.3, 0, 0, 0, radius);
      lit.addColorStop(0, "#fffdf2");
      lit.addColorStop(1, "#f3e2b3");
      c.fillStyle = lit;
      c.beginPath();
      c.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
      c.ellipse(0, 0, Math.abs(terminator) * radius, radius, 0, Math.PI / 2, -Math.PI / 2, terminator > 0);
      c.fill();
      c.restore();
    };

    const ridge = (c, { base, rise, seed, points }) => {
      const random = core.seededRandom(seed);
      c.beginPath();
      c.moveTo(0, view.height);
      c.lineTo(0, py(base - rise * random() * 0.5));
      times(points).forEach((i) => {
        const x = (i + 1) / points;
        c.quadraticCurveTo(px(x - 0.5 / points), py(base - rise * (0.4 + random())), px(x), py(base - rise * random() * 0.5));
      });
      c.lineTo(view.width, view.height);
      c.closePath();
    };

    const paintHill = (c, { base, rise, colours, seed, points }) => {
      const fill = c.createLinearGradient(0, py(base - rise * 1.4), 0, py(base + 0.22));
      fill.addColorStop(0, colours[0]);
      fill.addColorStop(1, colours[1]);
      c.fillStyle = fill;
      ridge(c, { base, rise, seed, points });
      c.fill();
    };

    const paintForest = (c, { y, seed, count, size, colour }) => {
      const random = core.seededRandom(seed);
      c.fillStyle = colour;
      times(count).forEach((i) => {
        const x = px((i + random() * 0.8) / count);
        const height = px(size * (0.6 + random() * 0.8));
        const baseY = py(y + random() * 0.012);
        c.beginPath();
        c.moveTo(x, baseY - height);
        c.lineTo(x + height * 0.34, baseY);
        c.lineTo(x - height * 0.34, baseY);
        c.closePath();
        c.fill();
      });
    };

    const paintHouse = (c, house, litWindows) => {
      const size = px(house.size);
      const x = px(house.x);
      const y = py(house.y);
      if (house.chimney) {
        c.fillStyle = "#141a3d";
        c.fillRect(x + size * 0.2, y - size * 1.05, size * 0.14, size * 0.4);
        c.fillStyle = "#eef3ff";
        c.fillRect(x + size * 0.17, y - size * 1.09, size * 0.2, size * 0.07);
      }
      c.fillStyle = "#1a2048";
      c.fillRect(x - size / 2, y - size * 0.58, size, size * 0.58);
      c.beginPath();
      c.moveTo(x - size * 0.64, y - size * 0.55);
      c.lineTo(x, y - size * 1.1);
      c.lineTo(x + size * 0.64, y - size * 0.55);
      c.closePath();
      c.fillStyle = "#e9f0ff";
      c.fill();
      times(house.windows).forEach((i) => {
        const wx = x + (house.windows === 1 ? 0 : (i - 0.5) * size * 0.46);
        const wy = y - size * 0.29;
        const side = size * 0.2;
        const isLit = i < litWindows;
        if (isLit) {
          const glow = c.createRadialGradient(wx, wy, 0, wx, wy, size * 0.75);
          glow.addColorStop(0, "rgba(255, 196, 96, 0.6)");
          glow.addColorStop(1, "rgba(255, 196, 96, 0)");
          c.fillStyle = glow;
          c.fillRect(wx - size * 0.75, wy - size * 0.75, size * 1.5, size * 1.5);
        }
        c.fillStyle = isLit ? "#ffd27a" : "#0b0f2c";
        c.fillRect(wx - side / 2, wy - side / 2, side, side);
      });
    };

    const paintVillage = (c) => {
      const litTotal = Math.round(TOTAL_WINDOWS * view.state.progress);
      HOUSES.reduce((remaining, house) => {
        paintHouse(c, house, Math.min(house.windows, remaining));
        return Math.max(0, remaining - house.windows);
      }, litTotal);
    };

    const paintBackLayer = () => {
      const c = backLayer.getContext("2d");
      paintSky(c);
      paintMoon(c);
      paintHill(c, { base: 0.63, rise: 0.11, colours: ["#232c66", "#1b2253"], seed: 21, points: 5 });
      paintForest(c, { y: 0.655, seed: 31, count: 34, size: 0.05, colour: "#131a45" });
      paintHill(c, { base: 0.69, rise: 0.045, colours: ["#93a6d8", "#5b70b1"], seed: 5, points: 4 });
      paintVillage(c);
      paintForest(c, { y: 0.705, seed: 47, count: 16, size: 0.075, colour: "#0f2238" });
      paintHill(c, { base: 0.9, rise: 0.035, colours: ["#d3def7", "#8ea3d8"], seed: 8, points: 4 });
    };

    /* ---------- Tree layer (transparent around the tree) ---------- */

    const traceTier = (c, tier) => {
      const top = py(tier.top);
      const bottom = py(tier.bottom);
      const height = bottom - top;
      const left = px(0.5 - tier.halfWidth);
      const right = px(0.5 + tier.halfWidth);
      const mid = px(0.5);
      const step = (right - left) / tier.scallops;
      c.beginPath();
      c.moveTo(mid, top);
      c.bezierCurveTo(mid - (mid - left) * 0.3, top + height * 0.55, mid - (mid - left) * 0.8, bottom - height * 0.25, left, bottom);
      times(tier.scallops).forEach((i) => {
        c.quadraticCurveTo(left + step * (i + 0.5), bottom + height * 0.16, left + step * (i + 1), bottom - height * 0.03);
      });
      c.bezierCurveTo(mid + (right - mid) * 0.8, bottom - height * 0.25, mid + (right - mid) * 0.3, top + height * 0.55, mid, top);
      c.closePath();
    };

    const paintTier = (c, tier, needles) => {
      const body = c.createLinearGradient(0, py(tier.top), 0, py(tier.bottom));
      body.addColorStop(0, "#1c6b47");
      body.addColorStop(0.55, "#0f4a32");
      body.addColorStop(1, "#06281b");
      c.save();
      c.shadowColor = "rgba(0, 0, 0, 0.6)";
      c.shadowBlur = px(0.04);
      c.shadowOffsetY = px(0.014);
      c.fillStyle = body;
      traceTier(c, tier);
      c.fill();
      c.restore();

      c.save();
      traceTier(c, tier);
      c.clip();
      const sheen = c.createRadialGradient(px(0.42), py(tier.top), 0, px(0.42), py(tier.top), px(tier.halfWidth * 1.5));
      sheen.addColorStop(0, "rgba(96, 196, 140, 0.4)");
      sheen.addColorStop(1, "rgba(96, 196, 140, 0)");
      c.fillStyle = sheen;
      c.fillRect(0, py(tier.top), view.width, py(tier.bottom - tier.top) * 1.3);
      c.lineCap = "round";
      times(110).forEach(() => {
        const x = 0.5 + (needles() * 2 - 1) * tier.halfWidth;
        const y = tier.top + needles() * (tier.bottom - tier.top) * 1.1;
        const lean = (x - 0.5) * 0.09 + (needles() * 2 - 1) * 0.008;
        c.strokeStyle = needles() > 0.5 ? "rgba(132, 214, 160, 0.2)" : "rgba(2, 20, 12, 0.3)";
        c.lineWidth = px(0.0035);
        c.beginPath();
        c.moveTo(px(x), py(y));
        c.lineTo(px(x + lean), py(y + 0.017));
        c.stroke();
      });
      c.restore();
    };

    const paintGift = (c, gift) => {
      const w = px(gift.w);
      const h = py(gift.h);
      const x = px(gift.x) - w / 2;
      const y = py(0.985) - h;
      const shade = c.createLinearGradient(x, 0, x + w, 0);
      shade.addColorStop(0, "rgba(255, 255, 255, 0.14)");
      shade.addColorStop(1, "rgba(0, 0, 0, 0.3)");
      c.fillStyle = gift.box;
      c.fillRect(x, y, w, h);
      c.fillStyle = shade;
      c.fillRect(x, y, w, h);
      c.fillStyle = gift.ribbon;
      c.fillRect(x + w * 0.43, y, w * 0.14, h);
      c.fillRect(x, y + h * 0.4, w, h * 0.16);
      c.beginPath();
      c.ellipse(x + w * 0.39, y - h * 0.08, w * 0.11, h * 0.14, -0.5, 0, TAU);
      c.ellipse(x + w * 0.61, y - h * 0.08, w * 0.11, h * 0.14, 0.5, 0, TAU);
      c.fill();
    };

    const paintTreeLayer = () => {
      const c = treeLayer.getContext("2d");
      c.clearRect(0, 0, view.width, view.height);
      const lowest = tiers[tiers.length - 1];

      const shadow = c.createRadialGradient(px(0.5), py(0.972), 0, px(0.5), py(0.972), px(0.5));
      shadow.addColorStop(0, "rgba(20, 30, 80, 0.55)");
      shadow.addColorStop(1, "rgba(20, 30, 80, 0)");
      c.save();
      c.translate(0, py(0.972));
      c.scale(1, 0.16);
      c.translate(0, -py(0.972));
      c.fillStyle = shadow;
      c.fillRect(0, py(0.972) - px(0.5), view.width, px(1));
      c.restore();

      const trunk = c.createLinearGradient(px(0.46), 0, px(0.54), 0);
      trunk.addColorStop(0, "#3b2313");
      trunk.addColorStop(0.5, "#6b4326");
      trunk.addColorStop(1, "#2e1a0d");
      c.fillStyle = trunk;
      c.fillRect(px(0.465), py(lowest.bottom - 0.02), px(0.07), py(0.07));

      GIFTS.forEach((gift) => paintGift(c, gift));

      const needles = core.seededRandom(9);
      [...tiers].reverse().forEach((tier) => paintTier(c, tier, needles));

      c.fillStyle = "rgba(10, 18, 14, 0.85)";
      bulbs.forEach((bulb) => {
        c.beginPath();
        c.arc(px(bulb.x), py(bulb.y), px(0.004), 0, TAU);
        c.fill();
      });

      const drift = c.createLinearGradient(0, py(0.972), 0, view.height);
      drift.addColorStop(0, "#eef3ff");
      drift.addColorStop(1, "#aebfe8");
      c.fillStyle = drift;
      c.beginPath();
      c.moveTo(0, view.height);
      c.lineTo(0, py(0.982));
      c.quadraticCurveTo(px(0.25), py(0.97), px(0.5), py(0.984));
      c.quadraticCurveTo(px(0.75), py(0.997), view.width, py(0.978));
      c.lineTo(view.width, view.height);
      c.closePath();
      c.fill();
    };

    /* ---------- Per-frame painting ---------- */

    const paintStars = (c, time) => {
      stars.forEach((star) => {
        const twinkle = reducedMotion ? 0.75 : 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
        c.fillStyle = `rgba(255, 255, 255, ${twinkle})`;
        c.beginPath();
        c.arc(px(star.x), py(star.y), px(star.radius), 0, TAU);
        c.fill();
      });
    };

    const paintFarSnow = (c, time) => {
      c.fillStyle = "#dfe8ff";
      farFlakes.forEach((flake) => {
        c.globalAlpha = flake.alpha;
        c.beginPath();
        c.arc(
          px(flake.x + Math.sin(time * 0.6 + flake.phase) * flake.sway),
          py((flake.y + time * flake.fall) % 1),
          px(flake.radius),
          0,
          TAU
        );
        c.fill();
      });
      c.globalAlpha = 1;
    };

    const paintStarGlow = (c, time) => {
      const { progress, starLit } = view.state;
      const cx = px(tree.star.x);
      const cy = py(tree.star.y);
      const pulse = reducedMotion ? 1 : 1 + 0.06 * Math.sin(time * 1.3);
      const radius = px(0.1 + 0.16 * progress + (starLit ? 0.1 : 0)) * pulse;
      const glow = c.createRadialGradient(cx, cy, 0, cx, cy, radius);
      glow.addColorStop(0, `rgba(255, 232, 150, ${0.18 + 0.4 * progress + (starLit ? 0.25 : 0)})`);
      glow.addColorStop(1, "rgba(255, 232, 150, 0)");
      c.fillStyle = glow;
      c.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      if (!starLit) return;
      c.save();
      c.translate(cx, cy);
      c.rotate(reducedMotion ? 0 : time * 0.12);
      c.strokeStyle = "rgba(255, 240, 180, 0.35)";
      c.lineWidth = px(0.006);
      c.lineCap = "round";
      times(12)
        .map((i) => (i / 12) * TAU)
        .forEach((angle) => {
          c.beginPath();
          c.moveTo(Math.cos(angle) * px(0.11), Math.sin(angle) * px(0.11));
          c.lineTo(Math.cos(angle) * px(0.19), Math.sin(angle) * px(0.19));
          c.stroke();
        });
      c.restore();
    };

    const strokeLedge = (c, ledge, depth, lift, colour) => {
      const thickness = py(depth);
      const inset = (ledge.x1 - ledge.x0) * 0.13;
      c.strokeStyle = colour;
      c.lineWidth = thickness;
      c.beginPath();
      c.moveTo(px(ledge.x0 + inset), py(ledge.y) - thickness * lift);
      c.quadraticCurveTo(
        px((ledge.x0 + ledge.x1) / 2),
        py(ledge.y + ledge.droop) - thickness * lift,
        px(ledge.x1 - inset),
        py(ledge.y) - thickness * lift
      );
      c.stroke();
    };

    const paintRestingSnow = (c) => {
      c.lineCap = "round";
      ledges.forEach((row, tierIndex) => {
        row.forEach((ledge, i) => strokeLedge(c, ledge, snow.depth[tierIndex][i], 0.22, "#9fb3df"));
        row.forEach((ledge, i) => strokeLedge(c, ledge, snow.depth[tierIndex][i], 0.5, "#f6f9ff"));
      });
    };

    const paintBulbs = (c, time) => {
      const litCount = Math.round(bulbs.length * view.state.progress);
      c.save();
      c.globalCompositeOperation = "lighter";
      bulbs
        .filter((bulb) => bulb.rank < litCount)
        .forEach((bulb) => {
          const twinkle = reducedMotion ? 0.9 : 0.6 + 0.4 * Math.sin(time * bulb.speed + bulb.phase);
          const x = px(bulb.x);
          const y = py(bulb.y);
          const radius = px(0.03);
          const glow = c.createRadialGradient(x, y, 0, x, y, radius);
          glow.addColorStop(0, "#ffffff");
          glow.addColorStop(0.18, bulb.colour);
          glow.addColorStop(1, "rgba(0, 0, 0, 0)");
          c.globalAlpha = twinkle;
          c.fillStyle = glow;
          c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        });
      c.restore();
    };

    const flakeX = (flake, time) => flake.x + Math.sin(time * 0.8 + flake.phase) * flake.sway;

    const landingSpot = (x, fromY, toY) => {
      const hits = ledges.flatMap((row, tierIndex) =>
        row
          .map((ledge, index) => ({ ledge, tierIndex, index }))
          .filter(({ ledge }) => x >= ledge.x0 && x <= ledge.x1 && fromY < ledge.y && toY >= ledge.y)
      );
      return hits.find(({ tierIndex, index }) => snow.depth[tierIndex][index] < SNOW.maxDepth) || null;
    };

    const stepNearSnow = (time, seconds) => {
      snow.near = snow.near.map((flake) => {
        const nextY = flake.y + flake.fall * seconds;
        const spot = landingSpot(flakeX(flake, time), flake.y, nextY);
        if (spot && Math.random() < SNOW.landChance) {
          snow.depth[spot.tierIndex][spot.index] = Math.min(
            SNOW.maxDepth,
            snow.depth[spot.tierIndex][spot.index] + SNOW.gain
          );
          return newNearFlake(Math.random, -0.03);
        }
        return nextY > 1.03 ? newNearFlake(Math.random, -0.03) : { ...flake, y: nextY };
      });
    };

    const paintNearSnow = (time) => {
      front.clearRect(0, 0, view.width, view.height);
      front.fillStyle = "#ffffff";
      snow.near.forEach((flake) => {
        front.globalAlpha = flake.alpha;
        front.beginPath();
        front.arc(px(flakeX(flake, time)), py(flake.y), px(flake.radius), 0, TAU);
        front.fill();
      });
      front.globalAlpha = 1;
    };

    const paintFrame = (time) => {
      if (view.width === 0) return;
      ctx.drawImage(backLayer, 0, 0);
      paintStars(ctx, time);
      paintFarSnow(ctx, time);
      paintStarGlow(ctx, time);
      ctx.drawImage(treeLayer, 0, 0);
      paintRestingSnow(ctx);
      paintBulbs(ctx, time);
      paintNearSnow(time);
    };

    const tick = (timestamp) => {
      const time = timestamp / 1000;
      const seconds = Math.min(MAX_FRAME_SECONDS, loop.last ? time - loop.last : 0);
      loop.last = time;
      stepNearSnow(time, seconds);
      paintFrame(time);
      loop.frame = loop.running ? requestAnimationFrame(tick) : 0;
    };

    const start = () => {
      if (reducedMotion) {
        paintFrame(0);
        return;
      }
      if (loop.running) return;
      loop.running = true;
      loop.last = 0;
      loop.frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      loop.running = false;
      cancelAnimationFrame(loop.frame);
    };

    const refresh = () => {
      if (view.width === 0) return;
      paintBackLayer();
      paintTreeLayer();
      if (reducedMotion || !loop.running) paintFrame(0);
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(root.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      view.width = Math.round(bounds.width * ratio);
      view.height = Math.round(bounds.height * ratio);
      [canvas, frontCanvas, backLayer, treeLayer].forEach((surface) => {
        surface.width = view.width;
        surface.height = view.height;
      });
      refresh();
    };

    const setState = (state) => {
      view.state = state;
      refresh();
    };

    new ResizeObserver(resize).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    resize();
    start();

    return { setState };
  };

  root.AdventScene = { create };
})(window);
