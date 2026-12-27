/** One picture per opportunity. Each borrows something from the farm that says what the giving does. */
import { along, cloud, finish, flowers, foliage, fruit, glow, grass, leaf, limb, palettes, palm, P, ridge, seeded, smooth } from "./brush.mjs";

const W = 800, H = 880;
const skies = {
  apricot: { top: "#fbe6c6", low: "#f6ad72", hills: ["#e09a7b", "#cb7f67", "#b3705a"], land: ["#b9a953", "#8b9645", "#6d803b"] },
  honey: { top: "#fdf0cf", low: "#f5c56a", hills: ["#dfb06c", "#cb975a", "#b7854f"], land: ["#c2b256", "#97a04a", "#74863e"] },
  rose: { top: "#fbe3d6", low: "#eb9c8a", hills: ["#d78a80", "#bb6d6c", "#9d5a5c"], land: ["#a99d55", "#7f8b45", "#64763a"] },
  sage: { top: "#f8efd6", low: "#cfd3a0", hills: ["#b6bd8b", "#99a774", "#829463"], land: ["#aeb35e", "#87994b", "#687e3d"] },
  teal: { top: "#fbeed3", low: "#b5d0bc", hills: ["#a3bfa8", "#86a792", "#6e937f"], land: ["#b3b263", "#8a9b4e", "#6b813f"] },
  plum: { top: "#f7ddd0", low: "#c98d99", hills: ["#b27a8c", "#93607a", "#774c67"], land: ["#94914f", "#737f42", "#5b6b38"] },
};
const blooms = ["#c8404a", "#ee8a3a", "#fff3dc", "#e3718a"];
const greens = ["#4d6230", "#5d7237", "#73863f", "#93a04c"];

function scene(r, tone, { horizon = 560, sun = [400, 300], sunSize = 120, grove = true } = {}) {
  const c = skies[tone];
  let b = `<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset="1" stop-color="${c.low}"/></linearGradient><rect width="${W}" height="${horizon + 60}" fill="url(#sky)"/>${glow("sun", sun[0], sun[1], sunSize * 3.4, "#fff6d6", 0.9)}<circle cx="${sun[0]}" cy="${sun[1]}" r="${sunSize}" fill="#fff8e2" opacity=".85"/>`;
  b += cloud(r, 180, 250, 380, "#fffaf0", 0.5) + cloud(r, 650, 370, 340, "#fffaf0", 0.45);
  b += ridge(r, W, horizon - 60, 80, 6, H, c.hills[0]) + ridge(r, W, horizon - 26, 70, 7, H, c.hills[1]) + ridge(r, W, horizon, 34, 6, H, c.hills[2]);
  if (grove) for (let i = 0; i < 9; i++) b += palm(r, 20 + i * 95 + r.range(-24, 24), horizon + 26, r.range(70, 104), { lean: r.range(-0.1, 0.1), tones: { dark: c.hills[2], mid: c.hills[2], light: c.hills[1] }, fronds: 10, dates: false, detail: 0, trunk: { fill: c.hills[2], lit: c.hills[1], shade: c.hills[2] } });
  b += ridge(r, W, horizon + 34, 18, 5, H, c.land[0]) + ridge(r, W, horizon + 96, 24, 4, H, c.land[1]) + ridge(r, W, horizon + 190, 20, 4, H, c.land[2]);
  return b;
}
const meadow = (r) => grass(r, -10, W + 10, H - 4, 70, 280, greens) + flowers(r, 20, W - 20, H - 92, H - 40, 18, 9.5, blooms);
const shadow = (x, y, rx, ry = rx * 0.13) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#3c4a22" opacity=".38"/>`;
const grad = (id, stops, dir = 'x2="1" y2="0"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const clay = grad("clay", [[0, "#e6a272"], [0.4, "#c9764a"], [1, "#87432a"]]);
const brass = grad("brass", [[0, "#f8dc8f"], [0.35, "#dca640"], [0.75, "#b0762a"], [1, "#7e4f1d"]]);

/** Leaves set alternately along a branch */
function sprig(r, curve, n, size, tones, { from = 0.12, slim = 0.3 } = {}) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const t = from + (1 - from) * (i / (n - 1)), [x, y] = along(curve, t), [x2, y2] = along(curve, Math.min(1, t + 0.02)), dir = i === n - 1 ? 0 : Math.atan2(y2 - y, x2 - x), side = i % 2 ? 1 : -1, l = size * r.range(0.8, 1.15);
    out += leaf(x, y, l, l * slim, dir + side * r.range(0.6, 1.05), r.pick([...tones.mid, tones.light[0], tones.light[1], tones.dark[1]]), tones.dark[0] + "aa");
  }
  return out;
}

function bird(x, y, s, flip, [body, wing, belly], open) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
  <path d="M-52 10L-122 46L-112 60L-44 34Z" fill="${wing}"/><path d="M-58 14L-128 30L-122 42L-46 30Z" fill="${body}"/>
  <path d="M46 -34C40 -62 4 -66 -8 -40C-20 -16 -62 -10 -62 18C-62 44 -26 56 4 50C38 44 56 10 46 -34Z" fill="${body}"/>
  <path d="M46 -30C54 8 36 42 4 50C-10 53 -26 51 -38 46C-6 42 22 18 26 -16Z" fill="${belly}"/>
  <path d="M-2 -14C-28 -16 -62 4 -92 36C-54 42 -14 32 4 6C8 -2 6 -12 -2 -14Z" fill="${wing}"/><path d="M-10 -2C-34 2 -54 14 -72 30M-6 8C-24 14 -38 22 -50 32" stroke="${body}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  ${open ? `<path d="M44 -46L70 -52L46 -37Z" fill="#8a4a1f"/><path d="M45 -38L66 -30L43 -31Z" fill="#a85c27"/>` : `<path d="M44 -46L70 -37L44 -31Z" fill="#8a4a1f"/>`}
  <circle cx="27" cy="-42" r="5.6" fill="#2f1b14"/><circle cx="29" cy="-44" r="1.8" fill="#fff"/><path d="M-8 50L-10 68M10 48L10 68" stroke="#7a4a2a" stroke-width="4" stroke-linecap="round"/></g>`;
}

const jar = (x, y, s, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
  <path d="M-62 -196C-120 -186 -122 -104 -84 -92M62 -196C120 -186 122 -104 84 -92" stroke="#a85c39" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M-46 -236C-40 -206 -44 -186 -66 -160C-112 -108 -118 -40 -52 0H52C118 -40 112 -108 66 -160C44 -186 40 -206 46 -236Z" fill="url(#clay)"/>
  <path d="M-99 -92C-60 -78 60 -78 99 -92L102 -70C60 -56 -60 -56 -102 -70Z" fill="#f3d5a4" opacity=".9"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${-84 + i * 21} ${-79 + Math.abs(i - 4) * -1.6}l8 -9l8 9l-8 9Z" fill="#8d3f2a"/>`).join("")}
  <path d="M-52 -150C-84 -112 -88 -72 -72 -40" stroke="#fbd3a4" stroke-width="10" opacity=".5" fill="none" stroke-linecap="round"/>
  <ellipse cx="0" cy="-236" rx="54" ry="13" fill="#d68b5c"/><ellipse cx="0" cy="-236" rx="40" ry="8" fill="#5e2c1c"/></g>`;

const pomFlower = (x, y, s, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-12 0C-20 20 -18 40 0 44C18 40 20 20 12 0Z" fill="#c33a2c"/><path d="M-16 40C-34 52 -36 70 -26 80C-14 74 -10 66 0 78C10 66 14 74 26 80C36 70 34 52 16 40Z" fill="#f0643c"/></g>`;

export const cards = {
  /* Two olive stems grown into one tree: the parents */
  parents() {
    const r = seeded(11), wood = { fill: "#8a6a4f", lit: "#bb9a76", shade: "#5d4433", r };
    let b = scene(r, "apricot", { sun: [400, 330], sunSize: 150 }) + shadow(410, 798, 270);
    for (const x of [-150, -70, 90, 170]) b += limb([[400 + x * 0.15, 730], [400 + x * 0.4, 775], [400 + x * 0.7, 790], [400 + x, 800]], 46, 6, wood);
    b += foliage(r, 400, 330, 270, 170, 420, 40, { base: "#4a593b", dark: ["#4c5c3d", "#5a6a48"], mid: ["#6a7a55", "#73835c"], light: ["#8b9a70", "#97a57c"] }, { slim: 0.2 });
    b += limb([[340, 795], [300, 660], [500, 600], [330, 380]], 92, 26, { ...wood, bark: 20 }) + limb([[460, 795], [510, 650], [300, 590], [480, 370]], 86, 26, { ...wood, bark: 20 });
    b += limb([[470, 480], [500, 420], [560, 400], [610, 340]], 26, 8, wood) + limb([[345, 470], [310, 420], [250, 400], [195, 350]], 26, 8, wood);
    for (const [x, y, a, c, n] of [[400, 210, 190, 96, 330], [230, 320, 130, 92, 260], [575, 315, 135, 92, 260], [320, 285, 130, 84, 240], [490, 290, 130, 84, 240], [400, 372, 120, 58, 170]]) b += foliage(r, x, y, a, c, n, 36, palettes.olive, { slim: 0.19 });
    for (let i = 0; i < 34; i++) { const x = r.range(150, 650), y = r.range(190, 410); b += `<ellipse cx="${x}" cy="${y}" rx="7" ry="10" fill="${r.pick(["#4d2f45", "#6b4a3a", "#7d8a3c"])}"/><ellipse cx="${x - 2}" cy="${y - 3}" rx="2" ry="3" fill="#fff" opacity=".5"/>`; }
    return finish(W, H, b + meadow(r));
  },

  /* The pomegranate keeps its jewels inside */
  hidden() {
    const r = seeded(23);
    let b = scene(r, "rose", { sun: [400, 420], sunSize: 230, grove: false });
    const top = [[-20, 190], [200, 130], [420, 190], [830, 140]];
    b += limb(top, 34, 16, { bark: 10, r }) + limb([[430, 180], [420, 230], [404, 250], [402, 300]], 15, 9);
    b += limb([[640, 160], [660, 210], [655, 240], [652, 276]], 11, 7) + limb([[170, 158], [150, 200], [150, 220], [152, 250]], 11, 7);
    b += sprig(r, top, 34, 118, palettes.citrus, { from: 0.02, slim: 0.2 });
    b += fruit.pomegranate(652, 270, 150) + pomFlower(150, 246, 1.15, 8);
    // The opened fruit
    const seeds = [];
    for (let i = 0; i < 170; i++) { const a = i * 2.39996, d = Math.sqrt(i / 170) * 146; seeds.push([400 + Math.cos(a) * d * 0.98, 500 + Math.sin(a) * d * 1.02]); }
    b += `<path d="M352 676L322 754L372 728L402 778L432 728L484 752L450 676Z" fill="#a8362a"/>`;
    b += `<radialGradient id="rind" cx=".34" cy=".26" r=".85"><stop offset="0" stop-color="#f2895c"/><stop offset=".5" stop-color="#bf2f37"/><stop offset="1" stop-color="#6d1426"/></radialGradient><path d="M400 292C520 280 612 370 608 500C604 626 510 700 400 700C290 700 196 626 192 500C188 370 280 280 400 292Z" fill="url(#rind)"/>`;
    b += `<path d="${smooth([[396, 336], [470, 352], [530, 398], [560, 470], [552, 552], [508, 618], [440, 656], [366, 656], [298, 624], [250, 560], [240, 478], [270, 402], [324, 352]])}" fill="#f8dcae"/><path d="${smooth([[398, 350], [464, 366], [516, 408], [544, 474], [536, 546], [496, 606], [434, 640], [370, 640], [306, 610], [264, 550], [256, 480], [284, 412], [332, 366]])}" fill="#8e1a2c"/>`;
    for (const [x, y] of seeds) b += `<ellipse cx="${x}" cy="${y}" rx="12.5" ry="15" transform="rotate(${(Math.atan2(y - 500, x - 400) * 180) / Math.PI + 90} ${x} ${y})" fill="${r.pick(["#d02b40", "#e2475a", "#b91f36", "#ee6a72"])}"/><ellipse cx="${x - 3}" cy="${y - 5}" rx="3.4" ry="4.6" fill="#ffe3dc" opacity=".85"/>`;
    for (const a of [-1.45, -0.15, 1.0, 2.2, 3.5]) b += `<path d="M400 500Q${P(400 + Math.cos(a + 0.2) * 80, 500 + Math.sin(a + 0.2) * 80)} ${P(400 + Math.cos(a) * 158, 500 + Math.sin(a) * 158)}" stroke="#f8dcae" stroke-width="11" fill="none" stroke-linecap="round"/>`;
    b += `<path d="M246 400C262 360 292 332 322 318" stroke="#ffd9b8" stroke-width="13" opacity=".65" fill="none" stroke-linecap="round"/>`;
    for (const [x, y] of [[250, 806], [286, 822], [560, 812], [528, 828], [590, 830]]) b += `<ellipse cx="${x}" cy="${y}" rx="12" ry="14" fill="#d02b40"/><ellipse cx="${x - 3}" cy="${y - 5}" rx="3" ry="4" fill="#ffe3dc"/>`;
    return finish(W, H, b);
  },

  /* A sheaf of seven ears */
  general() {
    const r = seeded(37), gold = ["#e9b949", "#d99c2f", "#f4d274", "#c5832a"];
    let b = scene(r, "honey", { sun: [400, 340], sunSize: 170 });
    const ear = (x, y, a, s) => {
      let o = "";
      for (let i = 0; i < 11; i++) for (const k of [-1, 1]) { const d = i * 15 * s, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; o += leaf(px, py, 66 * s, 1.2, a + k * 0.24, "#c5832a") + leaf(px, py, 34 * s, 10.5 * s, a + k * 0.55, gold[(i + (k > 0 ? 1 : 0)) % 4], "#a86a1f88"); }
      return o + leaf(x + Math.cos(a) * 160 * s, y + Math.sin(a) * 160 * s, 36 * s, 9 * s, a, gold[2]);
    };
    for (let i = 0; i < 90; i++) { const x = r.range(-10, 810), y = r.range(610, 800), s = 0.3 + (y - 610) / 520; b += `<path d="M${P(x, y + 80)}Q${P(x + 4, y + 30)} ${P(x + r.range(-10, 10), y)}" stroke="#c3913a" stroke-width="${3 * s + 1}" fill="none"/>` + ear(x, y, -Math.PI / 2 + r.range(-0.3, 0.3), s * 0.6); }
    b += shadow(400, 836, 150);
    const heads = [[-0.88, 330], [0.88, 330], [-0.58, 372], [0.58, 372], [-0.29, 402], [0.29, 402], [0, 418]];
    for (const [a, l] of heads) { const x = 400 + Math.sin(a) * l, y = 640 - Math.cos(a) * l * 0.82; b += `<path d="M${P(400 - Math.sin(a) * 120, 836)}Q${P(400 - Math.sin(a) * 8, 660)} ${P(x, y)}" stroke="#d2a03e" stroke-width="9" fill="none"/><path d="M${P(400 - Math.sin(a) * 120 - 2, 836)}Q${P(398 - Math.sin(a) * 8, 660)} ${P(x - 2, y)}" stroke="#f1cf77" stroke-width="3" fill="none"/>` + ear(x, y, -Math.PI / 2 + a * 1.05, 0.92); }
    for (const [x, a] of [[372, -2.5], [430, -0.6], [384, -2.0], [418, -1.1]]) b += leaf(x, 690, 190, 13, a, "#b9a648", "#8e8436");
    b += `<path d="M352 668Q400 690 450 666L454 706Q400 730 348 708Z" fill="#a8323a"/><path d="M352 680Q400 702 452 678" stroke="#e07a6e" stroke-width="5" fill="none"/><path d="M396 706C350 740 330 786 338 818L366 804L380 826C384 780 396 740 412 712ZM410 706C450 736 474 776 472 808L444 800L434 822C426 780 412 744 398 714Z" fill="#c14147"/><circle cx="403" cy="704" r="19" fill="#8c2530"/>`;
    return finish(W, H, b + grass(r, -10, 810, H - 4, 46, 150, ["#a88c3a", "#c3a044", "#8b8a3e"]));
  },

  /* Cool water poured for whoever passes */
  water() {
    const r = seeded(41);
    let b = clay + scene(r, "teal", { sun: [560, 270], sunSize: 100 });
    b += palm(r, 640, 720, 440, { lean: 0.07 });
    b += `<path d="M-20 800Q400 730 820 800V900H-20Z" fill="#d3a672"/><path d="M-20 800Q400 730 820 800V814Q400 746 -20 816Z" fill="#efcb97"/>` + shadow(470, 806, 190, 24);
    b += `<path d="M448 398C520 420 540 520 534 700L500 704C504 560 494 470 430 440Z" fill="#7fb6b2"/><path d="M452 412C508 436 524 530 520 700" stroke="#e9f6ea" stroke-width="9" fill="none" opacity=".9"/><path d="M438 426C488 450 508 560 508 700" stroke="#b9dcd4" stroke-width="5" fill="none"/>`;
    b += `<path d="M-20 664H262V830H-20Z" fill="#c98f62"/><path d="M-20 652H276V680H-20Z" fill="#e7bd8c"/>${[[10, 696, 104], [126, 696, 118], [-30, 732, 90], [72, 732, 110], [194, 732, 62], [10, 768, 120], [142, 768, 104]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="27" rx="7" fill="#b57a53" opacity=".7"/>`).join("")}`;
    b += jar(206, 582, 1.36, 62);
    b += `<path d="M366 690Q516 740 672 690C668 780 612 818 518 818C424 818 372 780 366 690Z" fill="url(#clay)"/><ellipse cx="519" cy="690" rx="153" ry="33" fill="#d68b5c"/><ellipse cx="519" cy="692" rx="136" ry="25" fill="#5f9a98"/><ellipse cx="516" cy="698" rx="66" ry="11" fill="none" stroke="#dff0e4" stroke-width="4"/><ellipse cx="516" cy="697" rx="104" ry="18" fill="none" stroke="#a8d0c6" stroke-width="3"/><path d="M392 748Q518 796 648 748" stroke="#f3d5a4" stroke-width="9" fill="none"/>`;
    for (const [x, y, s] of [[474, 662, 7], [560, 655, 6], [586, 640, 5], [452, 640, 5], [546, 628, 4]]) b += `<path d="M${x} ${y - s * 2}q${s * 1.4} ${s * 2} 0 ${s * 3}q${-s * 1.4} ${-s} 0 ${-s * 3}Z" fill="#8fc4bf"/>`;
    const mint = { dark: ["#38602f", "#416e35"], mid: ["#55853f", "#639448"], light: ["#8bb45c", "#a4c671"] };
    for (const [x, h] of [[700, 150], [742, 190], [780, 140]]) for (let i = 0; i < 7; i++) for (const k of [-1, 1]) b += leaf(x, 826 - (i / 7) * h, 46 - i * 3.5, 14, -Math.PI / 2 + k * (1.25 - i * 0.1), r.pick([...mint.mid, ...mint.light]), mint.dark[0] + "99");
    return finish(W, H, b + grass(r, 0, 800, H, 40, 120, greens));
  },

  /* Birds of different feathers in one conversation */
  language() {
    const r = seeded(53);
    let b = scene(r, "teal", { sun: [420, 380], sunSize: 175 });
    const low = [[-20, 640], [220, 560], [520, 640], [830, 560]], high = [[830, 330], [650, 300], [480, 372], [300, 330]];
    b += limb(high, 26, 8, { bark: 6, r }) + sprig(r, high, 15, 92, palettes.citrus, { slim: 0.34 });
    b += limb(low, 32, 20, { bark: 12, r });
    for (const [t, len, a] of [[0.12, 120, 1.0], [0.48, 130, 1.2], [0.9, 120, 1.9]]) { const [x, y] = along(low, t), twig = [[x, y], [x + Math.cos(a) * len * 0.3, y + len * 0.3], [x + Math.cos(a) * len * 0.6, y + len * 0.7], [x + Math.cos(a) * len, y + len]]; b += limb(twig, 9, 4) + sprig(r, twig, 9, 88, palettes.citrus, { slim: 0.34 }); }
    b += bird(210, 520, 1.36, false, ["#e58a3c", "#b9562a", "#f8d6a0"], true) + bird(420, 520, 1.2, true, ["#4f8f8c", "#2f6468", "#d8e6cc"], false) + bird(628, 530, 1.4, true, ["#b63a45", "#7c2234", "#f3b9a0"], true) + bird(498, 268, 1.02, true, ["#eec34f", "#c18a2b", "#fff0bd"], true);
    for (const [x, y] of [[330, 400], [560, 408], [390, 250]]) for (const k of [0, 1, 2]) b += `<circle cx="${x + k * 21}" cy="${y - (k % 2) * 7}" r="6.5" fill="#fff8e6"/>`;
    b += fruit.orange(110, 640, 84) + fruit.orange(700, 640, 92);
    return finish(W, H, b + meadow(r));
  },

  /* A lantern where the path turns */
  guide() {
    const r = seeded(61);
    let b = brass + scene(r, "plum", { sun: [250, 380], sunSize: 80, horizon: 590 });
    b += `<path d="M300 616C420 640 540 660 420 710C300 760 150 780 190 900H640C620 800 640 760 560 706C500 664 420 630 330 612Z" fill="#e7bf8c"/><path d="M300 616C420 640 540 660 420 710C300 760 150 780 190 900H226C200 790 340 770 446 716C556 660 430 636 312 614Z" fill="#c99466"/>`;
    for (let i = 0; i < 22; i++) { const t = r.next(), y = 720 + t * 150; b += `<ellipse cx="${r.range(330 - t * 110, 560 + t * 40)}" cy="${y}" rx="${14 + t * 18}" ry="${5 + t * 6}" fill="${r.pick(["#d3a374", "#f3d5a8", "#c08d62"])}" opacity=".8"/>`; }
    b += palm(r, 96, 760, 470, { lean: 0.02 }) + palm(r, 262, 660, 210, { lean: 0.06 });
    const arm = [[830, 200], [700, 130], [600, 170], [470, 178]];
    b += limb(arm, 34, 12, { bark: 8, r }) + sprig(r, arm, 17, 92, palettes.citrus, { slim: 0.32 });
    b += glow("lamp", 530, 440, 330, "#ffd36b", 0.85) + `<path d="M530 172V262" stroke="#7e4f1d" stroke-width="6" stroke-dasharray="11 5"/>`;
    b += `<circle cx="530" cy="270" r="17" fill="none" stroke="#c18a35" stroke-width="8"/><path d="M530 284C566 300 590 322 598 350H462C470 322 494 300 530 284Z" fill="url(#brass)"/><rect x="450" y="348" width="160" height="17" rx="5" fill="#b0762a"/><path d="M462 365H598L620 520H440Z" fill="#ffe29a"/><path d="M530 392C556 432 562 470 530 498C498 470 506 432 530 392Z" fill="#f58f2c"/><path d="M530 430C544 454 546 476 530 492C515 476 518 454 530 430Z" fill="#fff6d2"/>`;
    b += `<path d="M462 365L440 520M598 365L620 520M508 365L500 520M552 365L560 520" stroke="#96611f" stroke-width="9"/><path d="M452 440H608" stroke="#96611f" stroke-width="7"/>${[474, 530, 586].map((x) => `<path d="M${x - 19} 440Q${x - 19} 396 ${x} 380Q${x + 19} 396 ${x + 19} 440" fill="none" stroke="#96611f" stroke-width="6"/>`).join("")}<path d="M430 520H630L608 552H452Z" fill="url(#brass)"/><path d="M500 552H560L530 592Z" fill="#b0762a"/>`;
    return finish(W, H, b + grass(r, -10, 200, H, 80, 110, greens) + grass(r, 610, 810, H, 80, 110, greens) + flowers(r, 640, 790, 780, 840, 8, 10, blooms) + flowers(r, 10, 170, 790, 840, 6, 10, blooms));
  },

  /* Coffee, dates and shade */
  hospitality() {
    const r = seeded(71);
    let b = brass + clay + scene(r, "apricot", { sun: [250, 300], sunSize: 110 });
    b += palm(r, 690, 700, 480, { lean: -0.06 }) + palm(r, 90, 670, 300, { lean: 0.05 });
    b += `<path d="M-20 730H820V900H-20Z" fill="#a8323a"/><path d="M-20 730H820V752H-20Z" fill="#f3d5a4"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 40 - 12} 770l20 20l-20 20l-20 -20Z" fill="${i % 2 ? "#f0b04a" : "#f3d5a4"}"/>`).join("")}<path d="M-20 828H820V842H-20Z" fill="#31402a"/><path d="M-20 852H820V860H-20Z" fill="#f0b04a"/>`;
    b += shadow(300, 742, 150, 17) + `<path d="M196 470C120 440 96 560 196 640" stroke="#7e4f1d" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M196 470C120 440 96 560 196 640" stroke="#dca640" stroke-width="13" fill="none" stroke-linecap="round"/>`;
    b += `<path d="M346 470C420 452 456 402 522 390C500 416 492 486 384 580Z" fill="url(#brass)"/><path d="M228 420C240 500 176 560 176 650C176 710 216 742 296 742C376 742 416 710 416 650C416 560 352 500 364 420Z" fill="url(#brass)"/><path d="M196 610C240 632 352 632 396 610L404 634C352 658 240 658 188 634Z" fill="#8a5620" opacity=".8"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${213 + i * 24}" cy="${636 + Math.sin((i / 7) * 3.14) * 6}" r="5" fill="#f8dc8f"/>`).join("")}<path d="M220 420H372L354 392H238Z" fill="#b0762a"/><path d="M236 392C240 340 278 330 288 296H304C314 330 352 340 356 392Z" fill="url(#brass)"/><circle cx="296" cy="286" r="14" fill="#dca640"/><path d="M296 276L304 250L296 234L288 250Z" fill="#dca640"/><path d="M244 470C246 540 204 580 204 650" stroke="#fff3c9" stroke-width="12" opacity=".7" fill="none" stroke-linecap="round"/>`;
    b += shadow(596, 744, 140, 15);
    for (let i = 0; i < 40; i++) { const row = Math.floor(Math.sqrt(i * 1.9)), x = 596 + r.range(-1, 1) * (30 + row * 10), y = 610 + row * 9 + r.range(-6, 6), a = r.range(-50, 50); b += `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="24" ry="13" fill="${r.pick(["#6b2c17", "#8b3e1c", "#a9541f", "#7a3318"])}"/><ellipse cx="${x - 6}" cy="${y - 5}" rx="9" ry="2.6" fill="#f0b27a" opacity=".6"/></g>`; }
    b += `<path d="M470 672Q596 706 722 672C716 716 680 744 596 744C512 744 476 716 470 672Z" fill="url(#clay)"/><path d="M484 700Q596 732 708 700" stroke="#f3d5a4" stroke-width="7" fill="none"/>`;
    b += shadow(432, 792, 56, 9) + `<path d="M384 706H478C476 762 462 790 431 790C400 790 386 762 384 706Z" fill="#fff6e4"/><ellipse cx="431" cy="706" rx="47" ry="12" fill="#f0dcbb"/><ellipse cx="431" cy="708" rx="39" ry="8.5" fill="#b9772f"/><path d="M388 738Q431 754 474 738" stroke="#a8323a" stroke-width="6" fill="none"/><path d="M462 716C474 742 466 770 450 784" stroke="#e3cba6" stroke-width="7" fill="none"/>`;
    for (const x of [418, 442]) b += `<path d="M${x} 686C${x - 16} 660 ${x + 16} 640 ${x} 612" stroke="#fff8e6" stroke-width="7" fill="none" opacity=".75" stroke-linecap="round"/>`;
    return finish(W, H, b);
  },

  /* A sapling somebody waters */
  sponsor() {
    const r = seeded(83);
    let b = brass + scene(r, "sage", { sun: [300, 340], sunSize: 130 });
    b += shadow(330, 800, 210) + `<path d="M120 806Q210 722 330 728Q460 722 540 806Z" fill="#8a5636"/><path d="M160 790Q230 734 330 738Q400 736 450 758" stroke="#b67a50" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    b += `<path d="M398 770L390 300" stroke="#6d4428" stroke-width="21" stroke-linecap="round"/><path d="M394 766L386 302" stroke="#b98a5d" stroke-width="7" stroke-linecap="round"/>`;
    b += limb([[326, 748], [310, 620], [350, 520], [326, 330]], 25, 10, { r, bark: 4 }) + limb([[332, 500], [290, 450], [250, 430], [214, 400]], 11, 5) + limb([[336, 440], [372, 400], [420, 380], [452, 340]], 11, 5);
    b += `<path d="M314 556Q360 530 404 552L404 576Q360 556 316 582Z" fill="#c14147"/><path d="M314 566Q300 590 292 618L312 612L320 630Q324 600 326 574Z" fill="#a8323a"/>`;
    for (const [x, y, s, n] of [[326, 280, 104, 210], [206, 384, 70, 130], [456, 326, 74, 140], [330, 400, 74, 110]]) b += foliage(r, x, y, s, s * 0.8, n, 46, palettes.citrus, { slim: 0.38 });
    for (const [x, y] of [[270, 300], [380, 250], [196, 370], [470, 320], [340, 340]]) { for (let k = 0; k < 5; k++) b += `<circle cx="${x + Math.cos(k * 1.257) * 9}" cy="${y + Math.sin(k * 1.257) * 9}" r="7" fill="#fff7ea"/>`; b += `<circle cx="${x}" cy="${y}" r="5" fill="#f0b941"/>`; }
    b += `<g transform="translate(648 610) rotate(-22)"><path d="M70 -52C150 -84 158 66 74 58" stroke="#7e4f1d" stroke-width="17" fill="none"/><path d="M70 -52C150 -84 158 66 74 58" stroke="#dca640" stroke-width="9" fill="none"/><path d="M-70 40L-190 -46L-176 -64L-66 -14Z" fill="url(#brass)"/><path d="M-206 -32L-170 -84L-160 -78L-196 -24Z" fill="#b0762a"/><path d="M-76 -66H76L88 84H-88Z" fill="url(#brass)"/><ellipse cx="0" cy="-66" rx="76" ry="15" fill="#8a5620"/><path d="M-82 14H82L84 34H-84Z" fill="#8a5620" opacity=".55"/><path d="M-50 -40L-58 70" stroke="#fff3c9" stroke-width="11" opacity=".65" stroke-linecap="round"/></g>`;
    for (let i = 0; i < 9; i++) b += `<path d="M${448 - i * 3} ${646 + i * 4}Q${430 - i * 5} ${690} ${436 - i * 7} ${752 + (i % 3) * 8}" stroke="${i % 2 ? "#8fc4bf" : "#d8efe6"}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-dasharray="26 9"/>`;
    return finish(W, H, b + meadow(r));
  },

  /* A vine and the trellis that holds it */
  support() {
    const r = seeded(97), post = { fill: "#8a6040", lit: "#c2946a", shade: "#5c3b26", r };
    let b = scene(r, "honey", { sun: [400, 420], sunSize: 160 });
    b += shadow(180, 800, 80) + shadow(630, 800, 80);
    for (const x of [170, 630]) b += limb([[x, 804], [x + 2, 640], [x - 3, 420], [x, 210]], 38, 34, { ...post, bark: 12 });
    b += limb([[70, 250], [280, 238], [520, 244], [735, 232]], 34, 32, { ...post, bark: 10 });
    for (const x of [270, 400, 530]) b += limb([[x, 214], [x + 3, 228], [x + 4, 260], [x + 6, 282]], 18, 18, post);
    b += limb([[250, 806], [120, 640], [250, 480], [186, 280]], 34, 18, { fill: "#6f4a33", lit: "#9d7352", shade: "#4a2e1f", bark: 9, r }) + limb([[190, 290], [330, 190], [520, 260], [690, 200]], 17, 6, { fill: "#6f4a33", lit: "#9d7352", shade: "#4a2e1f" });
    const vine = (x, y, s, a, c, d) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C-22 -26 -58 -26 -70 2C-56 6 -58 16 -72 30C-60 46 -44 42 -40 52C-34 72 -16 82 0 104C16 82 34 72 40 52C44 42 60 46 72 30C58 16 56 6 70 2C58 -26 22 -26 0 0Z" fill="${c}"/><path d="M0 2V90M0 14L-52 8M0 14L52 8M0 30L-44 40M0 30L44 40" stroke="${d}" stroke-width="3.6" fill="none"/></g>`;
    const bunch = (x, y, s, tones) => { let o = `<path d="M${x} ${y - 34 * s}V${y}" stroke="#6b7a35" stroke-width="${6 * s}"/>`; for (let row = 0; row < 8; row++) { const n = [4, 5, 5, 4, 4, 3, 2, 1][row]; for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * 27 * s + r.range(-4, 4), c = y + row * 21 * s; o += `<circle cx="${a}" cy="${c}" r="${16.5 * s}" fill="${r.pick(tones)}"/><circle cx="${a - 5 * s}" cy="${c - 6 * s}" r="${4 * s}" fill="#fff" opacity=".45"/>`; } } return o; };
    const g = ["#5f7a33", "#6f8b3a", "#84a045", "#9db455", "#b6c766"], purple = ["#5b2a4b", "#6f355b", "#8a4a70", "#4a2040"], white = ["#c6cf6a", "#d9dc85", "#aebb55"];
    for (let i = 0; i < 26; i++) b += vine(r.range(110, 710), r.range(170, 270), r.range(0.6, 0.95), r.range(-50, 50), g[i % 3], "#4a6029");
    b += bunch(312, 340, 1.12, purple) + bunch(486, 330, 1.0, white) + bunch(586, 350, 0.86, purple) + bunch(404, 360, 0.72, white);
    for (let i = 0; i < 20; i++) b += vine(r.range(120, 700), r.range(180, 300), r.range(0.55, 0.9), r.range(-60, 60), r.pick(g.slice(2)), "#5b7431");
    for (const [x, y, a] of [[196, 420, 40], [228, 520, -30], [176, 610, 30], [226, 690, -40]]) b += vine(x, y, 0.62, a, r.pick(g.slice(1)), "#4a6029");
    return finish(W, H, b + meadow(r));
  },

  /* The young palm keeps the old one company */
  companions() {
    const r = seeded(103);
    let b = scene(r, "rose", { sun: [560, 330], sunSize: 125 });
    b += `<path d="M330 640C420 690 330 740 280 900H560C520 780 520 700 372 640Z" fill="#ecc596"/>` + shadow(250, 806, 170) + shadow(560, 812, 130);
    b += palm(r, 200, 806, 600, { lean: 0.2, reach: 0.43, trunk: { fill: "#7d5b45", lit: "#ab8768", shade: "#543a2c" }, tones: { dark: "#4a5530", mid: "#6d7840", light: "#a39b58" } });
    b += palm(r, 590, 812, 390, { lean: -0.05, reach: 0.56, fronds: 15, dates: false, tones: { dark: "#3d5c2c", mid: "#5f8538", light: "#a3ba58" } });
    return finish(W, H, b + meadow(r));
  },

  /* An idea, at the size ideas start */
  innovation() {
    const r = seeded(113), g = 520;
    let b = scene(r, "honey", { horizon: 420, sun: [400, 300], sunSize: 150, grove: false });
    b += `<path d="M-20 ${g}Q200 ${g - 26} 400 ${g}T820 ${g}V900H-20Z" fill="#7c4a30"/><path d="M-20 ${g + 130}Q200 ${g + 100} 420 ${g + 140}T820 ${g + 120}V900H-20Z" fill="#64382a"/><path d="M-20 ${g + 262}Q260 ${g + 230} 460 ${g + 268}T820 ${g + 250}V900H-20Z" fill="#4d2922"/>`;
    for (let i = 0; i < 60; i++) { const x = r.range(0, 800), y = r.range(g + 40, 870); if (Math.hypot(x - 400, y - 660) > 130) b += `<ellipse cx="${x}" cy="${y}" rx="${r.range(4, 19)}" ry="${r.range(3, 11)}" fill="${r.pick(["#a5704c", "#8f5b3c", "#c08d62", "#3f211b"])}" opacity=".75"/>`; }
    b += glow("spark", 400, 668, 270, "#ffc85a", 0.95);
    for (const [x, y, w] of [[250, 850, 9], [330, 880, 11], [400, 890, 13], [480, 880, 11], [560, 846, 9]]) b += limb([[400, 700], [400 + (x - 400) * 0.3, 760], [400 + (x - 400) * 0.7, 770], [x, y]], w, 2, { fill: "#f1d9a6", lit: "#fff1cf", shade: "#cfa468" });
    for (let i = 0; i < 20; i++) { const x = r.range(290, 510), y = r.range(760, 850); b += `<path d="M${x} ${y}q${r.range(-24, 24)} 10 ${r.range(-36, 36)} 26" stroke="#f1d9a6" stroke-width="2.6" fill="none"/>`; }
    b += limb([[400, 660], [360, 590], [440, 500], [400, 330]], 21, 11, { fill: "#7f9c46", lit: "#b6cc70", shade: "#587331" });
    b += `<path d="M400 604C462 604 480 650 462 696C446 730 420 738 400 738C380 738 354 730 338 696C320 650 338 604 400 604Z" fill="#b9693a"/><path d="M400 604C424 640 424 700 400 738C376 700 376 640 400 604Z" fill="#fff0bd"/><path d="M352 652C356 632 368 622 382 618" stroke="#f3bd8a" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    b += leaf(400, 340, 212, 62, -0.42, "#7d9f43", "#4d6a2c") + leaf(400, 340, 206, 60, Math.PI + 0.46, "#97b650", "#5b7a34") + leaf(400, 344, 128, 32, -1.45, "#b9cf6d", "#7d9f43");
    for (let i = 0; i < 12; i++) { const a = -Math.PI * 0.86 + (i / 11) * Math.PI * 0.72, x = 400 + Math.cos(a) * 262, y = 372 + Math.sin(a) * 250; b += `<path d="M${P(x, y)}L${P(x + Math.cos(a) * 32, y + Math.sin(a) * 32)}" stroke="#fff6d8" stroke-width="9" stroke-linecap="round"/>`; }
    return finish(W, H, b + grass(r, -10, 350, g + 8, 46, 90, greens) + grass(r, 450, 810, g + 8, 46, 90, greens));
  },

  /* Each step a little taller */
  empower() {
    const r = seeded(127);
    let b = scene(r, "apricot", { sun: [590, 270], sunSize: 120, horizon: 540 });
    const step = (x, y, c, d) => `<path d="M${x} ${y}H820V900H${x}Z" fill="${c}"/><path d="M${x} ${y}H820V${y + 20}H${x}Z" fill="${d}"/>` + Array.from({ length: 26 }, (_, i) => { const a = x + 14 + (i % 7) * 92 + (Math.floor(i / 7) % 2) * 44, e = y + 38 + Math.floor(i / 7) * 40; return a < 800 ? `<rect x="${a}" y="${e}" width="74" height="27" rx="9" fill="${r.pick(["#c08860", "#b57a53", "#d09c72"])}" opacity=".85"/>` : ""; }).join("");
    b += step(516, 610, "#a86d49", "#8b9645") + step(268, 706, "#a86d49", "#8b9645") + step(-20, 800, "#a86d49", "#7f8f40");
    const young = (x, y, h, s, n) => shadow(x + 12, y + 6, s * 0.9, 9) + limb([[x, y + 4], [x - 6, y - h * 0.3], [x + 8, y - h * 0.6], [x, y - h]], 8 + h * 0.055, 5 + h * 0.02, { r, bark: 3 }) + foliage(r, x, y - h, s, s * 0.86, n, 30 + s * 0.1, palettes.citrus, { slim: 0.36 });
    b += `<path d="M130 804Q126 762 132 728" stroke="#6f8b3a" stroke-width="9" fill="none"/>` + leaf(131, 740, 66, 19, -0.5, "#97b650", "#5b7a34") + leaf(131, 740, 62, 18, Math.PI + 0.55, "#7d9f43", "#4d6a2c") + leaf(132, 732, 46, 12, -1.6, "#b9cf6d", "#7d9f43");
    b += young(390, 706, 150, 80, 190) + young(648, 610, 236, 142, 470);
    for (const [x, y] of [[560, 380], [620, 330], [712, 352], [600, 440], [690, 430], [745, 410], [650, 390]]) b += fruit.orange(x, y, 38);
    b += bird(250, 330, 0.56, false, ["#fff3dc", "#e6c79c", "#ffffff"], false).replace(/<path d="M-8 50L-10 68M10 48L10 68"[^>]*>/, "");
    for (const [a, c, y] of [[0, 268, 802], [270, 516, 708], [520, 800, 612]]) b += grass(r, a, c, y, 26, 60, greens) + flowers(r, a + 20, c - 10, y - 14, y - 4, 4, 7, blooms);
    return finish(W, H, b + grass(r, -10, 810, H, 34, 120, greens));
  },

  /* The pilgrim's phone, and a leaf that marks the way */
  tech() {
    const r = seeded(139);
    let b = scene(r, "sage", { sun: [400, 380], sunSize: 220 });
    const left = [[-10, 760], [40, 560], [90, 400], [250, 250]], right = [[812, 720], [770, 540], [730, 380], [570, 240]];
    for (const c of [left, right]) b += limb(c, 26, 8, { bark: 6, r }) + sprig(r, c, 20, 118, palettes.citrus, { slim: 0.34 });
    b += shadow(404, 814, 190, 22) + `<g transform="rotate(-5 400 540)"><rect x="262" y="262" width="292" height="552" rx="44" fill="#2e1a18"/><rect x="254" y="258" width="292" height="552" rx="44" fill="#4a2c27"/><rect x="270" y="274" width="260" height="520" rx="31" fill="#fbeed3"/>`;
    b += `<clipPath id="screen"><rect x="270" y="274" width="260" height="520" rx="31"/></clipPath><g clip-path="url(#screen)"><path d="M270 274H530V480Q400 440 270 500Z" fill="#cfe0c8"/><path d="M270 640Q380 600 530 660V800H270Z" fill="#e9c795"/><path d="M270 560Q340 520 400 560T530 540V600Q450 610 400 616T270 640Z" fill="#8fbdb6"/><path d="M322 760C320 690 470 700 460 630C450 570 372 600 384 520" stroke="#fff" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M322 760C320 690 470 700 460 630C450 570 372 600 384 520" stroke="#c14147" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="3 21"/><circle cx="322" cy="760" r="15" fill="#c14147"/>${foliage(r, 306, 420, 36, 32, 50, 17, palettes.citrus)}${foliage(r, 500, 720, 34, 30, 50, 17, palettes.citrus)}</g>`;
    b += `<rect x="362" y="288" width="76" height="17" rx="8.5" fill="#4a2c27"/><ellipse cx="386" cy="522" rx="34" ry="9" fill="#2e1a18" opacity=".3"/><path d="M386 520C346 460 312 430 312 384C312 342 344 314 386 314C428 314 460 342 460 384C460 430 426 460 386 520Z" fill="#c14147"/><path d="M330 372C334 346 352 332 372 328" stroke="#f3a08c" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="386" cy="386" r="43" fill="#fff6e4"/>${leaf(362, 412, 72, 19, -0.82, "#6f8b3a", "#46602b")}<path d="M286 330V700" stroke="#fff" stroke-width="7" opacity=".5" stroke-linecap="round"/></g>`;
    b += fruit.orange(96, 430, 96) + fruit.orange(716, 440, 104) + fruit.orange(56, 600, 80) + fruit.orange(742, 610, 74);
    return finish(W, H, b + meadow(r));
  },
};
