/* Paints the night scene around the ornaments. Everything is drawn in code,
   so the page needs no image files. Coordinates are fractions of the 2:3 stage.

   Depth order, back to front:
     main canvas  : the background painting if one loads, with its chimney
                    smoke moving and its street lamps wavering, otherwise a
                    code-drawn sky, moon,
                    hills, village and tree; then far
                    snowfall (hidden where the tree stands, so it passes
                    behind it), star glow and fairy lights
     DOM          : ornaments
     front canvas : near snowfall. A near flake that touches an ornament or
                    the star stops there and adds to the snow resting on it;
                    the pile it must reach grows as the snow builds up */
(function (root) {
  "use strict";

  const core = root.AdventCore;
  const TAU = Math.PI * 2;
  const MAX_PIXEL_RATIO = 2;
  const MAX_FRAME_SECONDS = 0.05;
  /* Resting snow depth runs from 0 (bare) to 1 (a full cap). */
  const RESTING = { startMin: 0.12, startRange: 0.2, still: 0.7, gainPerRadius: 5.5, settleSeconds: 1.4, puff: 5 };
  /* The band of painted snow under the tree where missed flakes come to
     rest, and how long one takes to melt into it. */
  const GROUND = { settleSeconds: 2.6, edge: 0.035, farFade: 0.1 };
  /* Each flake comes to rest at its own `ground` height: far flakes on the
     snow behind the tree, near flakes on the snow in front of it.

     Outline of the tree in the background painting, as half-widths at
     heights down the stage. Far snow is hidden inside it. */
  const PAINTED_TREE = [
    { y: 0.2, half: 0.004 },
    { y: 0.25, half: 0.05 },
    { y: 0.3, half: 0.09 },
    { y: 0.4, half: 0.16 },
    { y: 0.5, half: 0.23 },
    { y: 0.6, half: 0.3 },
    { y: 0.7, half: 0.37 },
    { y: 0.8, half: 0.44 },
    { y: 0.87, half: 0.465 },
    { y: 0.915, half: 0.2 }
  ];
  /* Chimney smoke in the background painting: each plume is traced from the
     chimney's mouth to its top, as points along its middle with the smoke's
     half-width at each. x and y are fractions of the stage; radius is a
     fraction of its width. Only the painting inside these shapes moves. */
  const PAINTED_SMOKE = [
    {
      phase: 0,
      spine: [
        { x: 0.0762, y: 0.3887, radius: 0.0088 },
        { x: 0.0859, y: 0.3763, radius: 0.0215 },
        { x: 0.0977, y: 0.3659, radius: 0.0312 },
        { x: 0.1152, y: 0.3516, radius: 0.0312 },
        { x: 0.1270, y: 0.3372, radius: 0.0312 },
        { x: 0.1445, y: 0.3229, radius: 0.0293 },
        { x: 0.1611, y: 0.3086, radius: 0.0273 },
        { x: 0.1709, y: 0.2943, radius: 0.0215 },
        { x: 0.1758, y: 0.2839, radius: 0.0137 }
      ]
    },
    {
      phase: 0.37,
      spine: [
        { x: 0.9326, y: 0.4440, radius: 0.0078 },
        { x: 0.9346, y: 0.4349, radius: 0.0137 },
        { x: 0.9355, y: 0.4232, radius: 0.0195 },
        { x: 0.9453, y: 0.4115, radius: 0.0234 },
        { x: 0.9590, y: 0.4004, radius: 0.0254 },
        { x: 0.9717, y: 0.3893, radius: 0.0254 },
        { x: 0.9844, y: 0.3776, radius: 0.0234 },
        { x: 0.9941, y: 0.3659, radius: 0.0195 }
      ]
    }
  ];
  /* How far painted smoke strays from where it was painted: sway as a
     fraction of the stage width, lift as a fraction of its height. The
     smoke is redrawn in slices `slice` canvas pixels tall. */
  const SMOKE_REACH = { sway: 0.006, lift: 0.014, slice: 2 };
  /* The two street lamps in the background painting: the middle of each
     lantern, the reach of its glass and of the warm light around it. x and y
     are fractions of the stage; glass and halo are fractions of its width. */
  const PAINTED_LAMPS = [
    { x: 0.0684, y: 0.5111, glass: 0.05, halo: 0.13, phase: 0 },
    { x: 0.9668, y: 0.5371, glass: 0.046, halo: 0.12, phase: 0.41 }
  ];
  /* How much a lamp at its brightest adds: `glass` is the share of the
     painted lantern's own light added back onto it, `halo` the strength of
     the warm light around it. */
  const LAMP_REACH = { glass: 0.3, halo: 0.12 };
  const BULB_COLOURS = ["#ffe6b0", "#ffe6b0", "#ffd27a", "#ff9a9a", "#b9dcff"];
  const MOON = { x: 0.118, y: 0.17, radius: 0.047, thinnestCrescent: 0.07 };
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

  const buildFlakes = ({ count, seed, radius, fall, sway, alpha, ground }) => {
    const random = core.seededRandom(seed);
    const between = ([low, high]) => low + random() * (high - low);
    return times(count).map(() => ({
      x: random(),
      y: random(),
      radius: between(radius),
      fall: between(fall),
      sway: between(sway),
      phase: random() * TAU,
      alpha: between(alpha),
      ground: between(ground)
    }));
  };

  const FAR_SNOW = { seed: 404, radius: [0.0014, 0.0034], fall: [0.014, 0.034], sway: [0.004, 0.014], alpha: [0.3, 0.65], ground: [0.74, 0.86] };
  const NEAR_SNOW = { seed: 909, radius: [0.0032, 0.0074], fall: [0.045, 0.105], sway: [0.008, 0.024], alpha: [0.75, 1], ground: [0.895, 0.97] };

  /* Reports the image once it has loaded, or null if there is none to load
     or it fails. */
  const loadImage = (src, onSettled) => {
    if (!src) {
      onSettled(null);
      return;
    }
    const image = new Image();
    image.onload = () => onSettled(image);
    image.onerror = () => onSettled(null);
    image.src = src;
  };

  const create = ({ canvas, frontCanvas, tree, perches, reducedMotion, backgroundSrc, onBackgroundSettled = () => {} }) => {
    const ctx = canvas.getContext("2d");
    const front = frontCanvas.getContext("2d");
    const backLayer = document.createElement("canvas");
    const treeLayer = document.createElement("canvas");
    const tiers = tierGeometry(tree);
    const bulbs = buildBulbs(tree, tiers);
    const stars = buildStars();
    const farFlakes = buildFlakes({ ...FAR_SNOW, count: reducedMotion ? 40 : 80 });
    const depthSeed = core.seededRandom(606);
    /* Simulation state: the falling near flakes and how much snow rests on
       each ornament. This is the only data here that changes over time. */
    const snow = {
      flakes: buildFlakes({ ...NEAR_SNOW, count: reducedMotion ? 24 : 55 }),
      settling: [],
      depth: new Map(
        perches.map((perch) => [
          perch.day,
          reducedMotion ? RESTING.still : RESTING.startMin + depthSeed() * RESTING.startRange
        ])
      )
    };
    /* Set once the painting has loaded. Until then, and if it never loads,
       the code-drawn scene is shown. */
    const art = { image: null };
    /* The moving copies of the painted chimney smoke, rebuilt for each
       canvas size. */
    const smoke = { plumes: [] };
    /* The glowing copies of the painted street lamps, rebuilt whenever the
       background is repainted. */
    const lamps = { lit: [] };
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

    const paintPainting = (c) => {
      const scale = Math.max(view.width / art.image.width, view.height / art.image.height);
      const width = art.image.width * scale;
      const height = art.image.height * scale;
      c.drawImage(art.image, (view.width - width) / 2, (view.height - height) / 2, width, height);
    };

    const paintBackLayer = () => {
      const c = backLayer.getContext("2d");
      if (art.image) {
        paintPainting(c);
        paintMoon(c);
        return;
      }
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
      if (art.image) return;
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

    /* ---------- Chimney smoke ---------- */

    /* The smoke is animated by moving the painting itself, so the brushwork
       stays exactly as painted. Each plume is cut into thin horizontal
       slices of the background. A slice is redrawn a little to one side
       (sway) and from a little lower down its plume (lift), by amounts that
       calendar-core.js gives for its height and the time. A soft mask in
       the shape of the plume fades the moving copy into the still painting
       around it. */
    const softStamp = (c, x, y, radius) => {
      const glow = c.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.4)");
      glow.addColorStop(0.55, "rgba(255, 255, 255, 0.22)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      c.fillStyle = glow;
      c.beginPath();
      c.arc(x, y, radius, 0, TAU);
      c.fill();
    };

    const buildPlume = ({ phase, spine }) => {
      const mouth = spine[0];
      const tip = spine[spine.length - 1];
      const left = Math.floor(Math.min(...spine.map((point) => px(point.x - point.radius))));
      const right = Math.ceil(Math.max(...spine.map((point) => px(point.x + point.radius))));
      const top = Math.floor(Math.min(...spine.map((point) => py(point.y) - px(point.radius))));
      const bottom = Math.ceil(py(mouth.y));
      const width = Math.max(1, right - left);
      const height = Math.max(1, bottom - top);
      const layer = document.createElement("canvas");
      const mask = document.createElement("canvas");
      [layer, mask].forEach((surface) => {
        surface.width = width;
        surface.height = height;
      });
      const m = mask.getContext("2d");
      const STAMPS = 8;
      m.globalCompositeOperation = "lighter";
      spine.slice(1).forEach((to, index) => {
        const from = spine[index];
        times(STAMPS).forEach((step) => {
          const along = step / STAMPS;
          softStamp(
            m,
            px(from.x + (to.x - from.x) * along) - left,
            py(from.y + (to.y - from.y) * along) - top,
            px(from.radius + (to.radius - from.radius) * along)
          );
        });
      });
      const slices = times(Math.ceil(height / SMOKE_REACH.slice)).map((index) => {
        const y = index * SMOKE_REACH.slice;
        const rise = Math.max(0, Math.min(1, (bottom - y - top) / (bottom - py(tip.y))));
        return { y, rise, freedom: core.smokeFreedom(rise) };
      });
      return {
        phase,
        left,
        top,
        width,
        layer,
        mask,
        slices,
        /* The lowest row a slice may be copied from: just above the chimney. */
        floor: bottom - SMOKE_REACH.slice,
        /* Canvas pixels the plume leans sideways for each pixel it rises. */
        lean: (px(tip.x) - px(mouth.x)) / (py(mouth.y) - py(tip.y))
      };
    };

    const paintPlume = (c, plume, time) => {
      const g = plume.layer.getContext("2d");
      const swayReach = px(SMOKE_REACH.sway);
      const liftReach = py(SMOKE_REACH.lift);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, plume.width, plume.layer.height);
      core.smokeLayers({ seconds: time, phase: plume.phase }).forEach((copy, index) => {
        /* The second copy is laid over the first at its own strength, which
           leaves the first showing at the remainder. */
        g.globalAlpha = index === 0 ? 1 : copy.weight;
        plume.slices.forEach((slice) => {
          const lift = (copy.shift - 0.5) * liftReach * slice.freedom;
          const sway = core.smokeSway({ rise: slice.rise, seconds: time, phase: plume.phase }) * swayReach;
          g.drawImage(
            backLayer,
            plume.left - sway - lift * plume.lean,
            Math.min(plume.top + slice.y + lift, plume.floor),
            plume.width,
            SMOKE_REACH.slice,
            0,
            slice.y,
            plume.width,
            SMOKE_REACH.slice
          );
        });
      });
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-in";
      g.drawImage(plume.mask, 0, 0);
      c.drawImage(plume.layer, plume.left, plume.top);
    };

    const paintSmoke = (c, time) => smoke.plumes.forEach((plume) => paintPlume(c, plume, time));

    /* ---------- Street lamps ---------- */

    /* A lamp wavers by adding light to the painting. `glass` is a copy of
       the painted lantern, faded out towards its edge; added back onto
       itself it brightens the lit panes and leaves the dark frame alone, so
       the brushwork shows through. `halo` is a soft warm glow around it. */
    const fadedDisc = (size, paint) => {
      const disc = document.createElement("canvas");
      disc.width = size;
      disc.height = size;
      const c = disc.getContext("2d");
      paint(c);
      const fade = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      fade.addColorStop(0, "rgba(0, 0, 0, 1)");
      fade.addColorStop(0.5, "rgba(0, 0, 0, 0.85)");
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.globalCompositeOperation = "destination-in";
      c.fillStyle = fade;
      c.fillRect(0, 0, size, size);
      return disc;
    };

    const buildLamp = ({ x, y, glass, halo, phase }) => {
      const glassSize = Math.max(2, Math.round(px(glass) * 2));
      const haloSize = Math.max(2, Math.round(px(halo) * 2));
      return {
        phase,
        glass: fadedDisc(glassSize, (c) =>
          c.drawImage(backLayer, px(x) - glassSize / 2, py(y) - glassSize / 2, glassSize, glassSize, 0, 0, glassSize, glassSize)
        ),
        glassX: px(x) - glassSize / 2,
        glassY: py(y) - glassSize / 2,
        halo: fadedDisc(haloSize, (c) => {
          c.fillStyle = "#ffb45a";
          c.fillRect(0, 0, haloSize, haloSize);
        }),
        haloX: px(x) - haloSize / 2,
        haloY: py(y) - haloSize / 2
      };
    };

    const paintLamps = (c, time) => {
      c.save();
      c.globalCompositeOperation = "lighter";
      lamps.lit.forEach((lamp) => {
        const glow = core.lampGlow({ seconds: time, phase: lamp.phase });
        c.globalAlpha = LAMP_REACH.halo * glow;
        c.drawImage(lamp.halo, lamp.haloX, lamp.haloY);
        c.globalAlpha = LAMP_REACH.glass * glow;
        c.drawImage(lamp.glass, lamp.glassX, lamp.glassY);
      });
      c.restore();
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

    /* Far flakes loop from the top of the stage down to their own ground
       height, fading out as they reach it. */
    const paintSnow = (c, flakes, time) => {
      c.fillStyle = "#ffffff";
      flakes.forEach((flake) => {
        const fallen = (flake.y + time * flake.fall) % 1;
        c.globalAlpha = flake.alpha * Math.min(1, (1 - fallen) / GROUND.farFade);
        c.beginPath();
        c.arc(
          px(flake.x + Math.sin(time * 0.7 + flake.phase) * flake.sway),
          py(fallen * flake.ground),
          px(flake.radius),
          0,
          TAU
        );
        c.fill();
      });
      c.globalAlpha = 1;
    };

    /* ---------- Snow that lands on the ornaments ---------- */

    const flakeX = (flake, time) => flake.x + Math.sin(time * 0.7 + flake.phase) * flake.sway;

    const freshFlake = (overrides) => ({
      ...buildFlakes({ ...NEAR_SNOW, count: 1, seed: Math.floor(Math.random() * 1e9) })[0],
      x: GROUND.edge + Math.random() * (1 - 2 * GROUND.edge),
      y: -0.03,
      ...overrides
    });

    /* A ball's snow cap, described once and used both to draw it and to
       decide where a falling flake comes to rest. `turn` is the angle from
       the top of the ball; the result is the distance from the ball's centre
       to the top of the snow in that direction, in pixels. */
    const capOf = (perch) => {
      const depth = snow.depth.get(perch.day);
      const radius = px(perch.radius) * 0.97;
      const spread = 0.5 + 0.5 * depth;
      const thickness = px(perch.radius) * (0.04 + 0.48 * depth);
      const reach = (turn) => {
        const along = (turn + spread) / (2 * spread);
        if (along <= 0 || along >= 1) return radius;
        const lump = 1 + 0.14 * Math.sin(along * 9 + perch.day * 1.7);
        return radius + thickness * Math.sin(Math.PI * along) ** 0.55 * lump;
      };
      return { radius, spread, thickness, reach, catchTurn: spread + 0.12 };
    };

    /* The star's snow: a mound on each side arm and a small one on the tip. */
    const moundsOf = (perch) => {
      const depth = snow.depth.get(perch.day);
      const cx = px(perch.x);
      const cy = py(perch.y);
      const radius = px(perch.radius);
      const height = radius * (0.04 + 0.26 * depth);
      const arm = cy - radius * 0.3;
      return [
        { left: cx - radius * 0.9, right: cx - radius * 0.24, base: arm, height },
        { left: cx + radius * 0.24, right: cx + radius * 0.9, base: arm, height },
        { left: cx - radius * 0.13, right: cx + radius * 0.13, base: cy - radius * 0.86, height: height * 0.7 }
      ];
    };

    const moundTop = (mound, x) => {
      const along = (x - mound.left) / (mound.right - mound.left);
      return mound.base - mound.height * Math.sin(Math.PI * along) ** 0.7;
    };

    /* Height in pixels of the snow surface straight below a flake at pixel
       column x, or null where this ornament has nowhere for snow to rest. */
    const surfaceBelow = (perch, x) => {
      if (perch.kind !== "ornament") {
        const mound = moundsOf(perch).find((candidate) => x > candidate.left && x < candidate.right);
        return mound ? moundTop(mound, x) : null;
      }
      const cap = capOf(perch);
      const offset = x - px(perch.x);
      if (Math.abs(offset) >= cap.radius) return null;
      const firstGuess = Math.asin(offset / cap.radius);
      const turn = Math.asin(Math.max(-1, Math.min(1, offset / cap.reach(firstGuess))));
      if (Math.abs(turn) > cap.catchTurn) return null;
      return py(perch.y) - cap.reach(turn) * Math.cos(turn);
    };

    const restingPlace = (x, fromY, toY) =>
      perches
        .filter((perch) => snow.depth.get(perch.day) < 1)
        .map((perch) => ({ perch, surface: surfaceBelow(perch, x) }))
        .find(({ surface }) => surface !== null && fromY < surface && toY >= surface) || null;

    const stepSnow = (time, seconds) => {
      const landed = [];
      snow.flakes = snow.flakes.map((flake) => {
        const nextY = flake.y + flake.fall * seconds;
        const x = px(flakeX(flake, time));
        const reach = px(flake.radius);
        const hit = restingPlace(x, py(flake.y) + reach, py(nextY) + reach);
        if (hit) {
          const gain = flake.radius * RESTING.gainPerRadius;
          snow.depth.set(hit.perch.day, Math.min(1, snow.depth.get(hit.perch.day) + gain));
          landed.push({ x, y: hit.surface - reach, radius: reach, alpha: flake.alpha, since: time, lasts: RESTING.settleSeconds });
          return freshFlake({});
        }
        if (nextY >= flake.ground) {
          landed.push({ x, y: py(flake.ground), radius: reach, alpha: flake.alpha, since: time, lasts: GROUND.settleSeconds });
          return freshFlake({});
        }
        return { ...flake, y: nextY };
      });
      snow.settling = [...snow.settling, ...landed].filter((flake) => time - flake.since < flake.lasts);
    };

    const snowFill = (c, top, bottom) => {
      const fill = c.createLinearGradient(0, top, 0, bottom);
      fill.addColorStop(0, "#ffffff");
      fill.addColorStop(0.55, "#f3f1ea");
      fill.addColorStop(1, "#c3cfe6");
      return fill;
    };

    const paintBallCap = (c, perch) => {
      const cap = capOf(perch);
      const cx = px(perch.x);
      const cy = py(perch.y);
      const steps = 18;
      c.beginPath();
      c.arc(cx, cy, cap.radius, -Math.PI / 2 - cap.spread, -Math.PI / 2 + cap.spread);
      times(steps + 1).forEach((i) => {
        const turn = cap.spread - (2 * cap.spread * i) / steps;
        const reach = cap.reach(turn);
        c.lineTo(cx + Math.sin(turn) * reach, cy - Math.cos(turn) * reach);
      });
      c.closePath();
      c.fillStyle = snowFill(c, cy - cap.radius - cap.thickness, cy - cap.radius * 0.55);
      c.fill();
    };

    const paintMounds = (c, perch) => {
      const steps = 12;
      moundsOf(perch).forEach((mound) => {
        c.beginPath();
        c.moveTo(mound.left, mound.base);
        times(steps + 1).forEach((i) => {
          const x = mound.left + ((mound.right - mound.left) * i) / steps;
          c.lineTo(x, moundTop(mound, x));
        });
        c.closePath();
        c.fillStyle = snowFill(c, mound.base - mound.height, mound.base);
        c.fill();
      });
    };

    const paintRestingSnow = (c) => {
      perches
        .filter((perch) => snow.depth.get(perch.day) > 0)
        .forEach((perch) => (perch.kind === "ornament" ? paintBallCap : paintMounds)(c, perch));
    };

    const paintNearFlakes = (c, time) => {
      c.fillStyle = "#ffffff";
      snow.settling.forEach((flake) => {
        c.globalAlpha = flake.alpha * (1 - (time - flake.since) / flake.lasts);
        c.beginPath();
        c.arc(flake.x, flake.y, flake.radius, 0, TAU);
        c.fill();
      });
      snow.flakes.forEach((flake) => {
        c.globalAlpha = flake.alpha;
        c.beginPath();
        c.arc(px(flakeX(flake, time)), py(flake.y), px(flake.radius), 0, TAU);
        c.fill();
      });
      c.globalAlpha = 1;
    };

    /* Far snow falls behind the painted tree: it is drawn everywhere except
       inside the tree's outline. The code-drawn fallback tree is painted
       over the far snow instead, so it needs no outline. */
    const paintFarSnow = (c, time) => {
      if (!art.image) {
        paintSnow(c, farFlakes, time);
        return;
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, view.width, view.height);
      PAINTED_TREE.forEach((point, i) => c[i === 0 ? "moveTo" : "lineTo"](px(0.5 - point.half), py(point.y)));
      [...PAINTED_TREE].reverse().forEach((point) => c.lineTo(px(0.5 + point.half), py(point.y)));
      c.closePath();
      c.clip("evenodd");
      paintSnow(c, farFlakes, time);
      c.restore();
    };

    const paintFrame = (time) => {
      if (view.width === 0) return;
      ctx.drawImage(backLayer, 0, 0);
      if (art.image && !reducedMotion) paintSmoke(ctx, time);
      if (art.image && !reducedMotion) paintLamps(ctx, time);
      if (!art.image) paintStars(ctx, time);
      paintFarSnow(ctx, time);
      paintStarGlow(ctx, time);
      ctx.drawImage(treeLayer, 0, 0);
      paintBulbs(ctx, time);
      front.clearRect(0, 0, view.width, view.height);
      paintRestingSnow(front);
      paintNearFlakes(front, time);
    };

    const tick = (timestamp) => {
      const time = timestamp / 1000;
      const seconds = Math.min(MAX_FRAME_SECONDS, loop.last ? time - loop.last : 0);
      loop.last = time;
      stepSnow(time, seconds);
      paintFrame(time);
      loop.frame = loop.running ? requestAnimationFrame(tick) : 0;
    };

    /* Knocks the snow off one ornament; it falls away as a few flakes. */
    const shake = (day) => {
      const perch = perches.find((candidate) => candidate.day === day);
      if (!perch || reducedMotion || snow.depth.get(day) <= 0) return;
      snow.depth.set(day, 0);
      const aspect = view.width / view.height;
      const puff = times(RESTING.puff).map(() =>
        freshFlake({
          x: perch.x + (Math.random() * 2 - 1) * perch.radius,
          y: perch.y - perch.radius * aspect * (0.2 + Math.random() * 0.8)
        })
      );
      snow.flakes = [...snow.flakes.slice(RESTING.puff), ...puff];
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
      lamps.lit = art.image ? PAINTED_LAMPS.map(buildLamp) : [];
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
      smoke.plumes = view.width === 0 ? [] : PAINTED_SMOKE.map(buildPlume);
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

    /* The caller hears that the background has settled only after the
       painting, if there is one, is on the canvas. */
    loadImage(backgroundSrc, (image) => {
      art.image = image;
      refresh();
      paintFrame(loop.last);
      onBackgroundSettled();
    });

    return { setState, shake };
  };

  root.AdventScene = { create };
})(window);
