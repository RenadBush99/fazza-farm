/** The farm itself: the valley behind the hero, the tree in front of it, its fruit, and the closing grove */
import { cloud, finish, flowers, foliage, fruit, glow, grass, limb, palettes, palm, ridge, seeded, P } from "./brush.mjs";

const mud = { wall: "#d9a878", lit: "#ecc79a", shade: "#b27a52", dark: "#6d4030" };

function farmhouse(r, x, y, s) {
  const box = (a, w, h, c = mud.wall) => `<rect x="${x + a * s}" y="${y - h * s}" width="${w * s}" height="${h * s}" fill="${c}"/>`;
  const teeth = (a, w, h, c = mud.wall) => Array.from({ length: Math.floor(w / 13) }, (_, i) => `<path d="M${P(x + (a + i * 13) * s, y - h * s + 1)}l${P(5 * s, -10 * s)}l${P(5 * s, 10 * s)}Z" fill="${c}"/>`).join("");
  const arch = (a, h0, w, h) => `<path d="M${P(x + a * s, y - h0 * s)}v${-h * 0.55 * s}Q${P(x + a * s, y - (h0 + h * 0.86) * s)} ${P(x + (a + w / 2) * s, y - (h0 + h) * s)}Q${P(x + (a + w) * s, y - (h0 + h * 0.86) * s)} ${P(x + (a + w) * s, y - (h0 + h * 0.55) * s)}v${h * 0.55 * s}Z" fill="${mud.dark}"/>`;
  let out = box(120, 74, 150, "#cf9b6c") + teeth(120, 74, 150, "#cf9b6c") + box(120, 16, 150, mud.lit);
  out += box(0, 130, 92) + teeth(0, 130, 92) + box(0, 130, 5, mud.shade) + box(190, 120, 66, "#d2a071") + teeth(190, 120, 66, "#d2a071");
  out += arch(14, 0, 28, 56) + arch(52, 0, 28, 56) + arch(90, 0, 28, 56) + arch(148, 0, 24, 50) + arch(150, 92, 9, 24) + arch(166, 92, 9, 24) + arch(214, 0, 22, 40) + arch(252, 0, 22, 40);
  for (let i = 0; i < 9; i++) out += `<circle cx="${x + (12 + i * 13) * s}" cy="${y - 76 * s}" r="${1.8 * s}" fill="${mud.dark}"/>`;
  return out + foliage(r, x + 128 * s, y - 60 * s, 14 * s, 34 * s, 90, 9 * s, { base: "#8f3148", dark: ["#6e7a3c", "#a03a58"], mid: ["#c34d6b", "#d9647c"], light: ["#ee8f96", "#f3a9a3"] });
}

function field(r, w, y0, y1, tones, rows, vanish) {
  let out = "";
  for (let i = 0; i < rows; i++) {
    const a = (i / rows) * 2.6 - 0.8, b = ((i + 0.5) / rows) * 2.6 - 0.8;
    out += `<path d="M${P(vanish, y0)}L${P(a * w, y1)}L${P(b * w, y1)}Z" fill="${tones[i % tones.length]}" opacity=".5"/>`;
  }
  return out;
}

export function valley({ w, h, horizon, houseAt, houseSize, sun, palms, stream }) {
  const r = seeded(77), H = horizon;
  let b = `<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#f6dfc3"/><stop offset=".38" stop-color="#fbe3bd"/><stop offset=".72" stop-color="#fbc98d"/><stop offset="1" stop-color="#f2a56d"/></linearGradient><rect width="${w}" height="${H + 60}" fill="url(#sky)"/>`;
  b += glow("sun", sun[0], sun[1], w * 0.42, "#fff1c4", 0.95) + `<circle cx="${sun[0]}" cy="${sun[1]}" r="${Math.max(46, w * 0.03)}" fill="#fff7dc"/>`;
  for (const [x, y, s, o] of [[0.16, 0.2, 0.3, 0.6], [0.82, 0.13, 0.36, 0.55], [0.55, 0.36, 0.26, 0.6], [0.95, 0.42, 0.24, 0.5]]) b += cloud(r, x * w, y * H, s * Math.max(w, 1100), "#fff4df", o);
  b += ridge(r, w, H - 100, 130, 8, H + 60, "#e3a585") + ridge(r, w, H - 62, 120, 10, H + 60, "#cf8a70") + ridge(r, w, H - 26, 76, 9, H + 60, "#b97260") + ridge(r, w, H - 6, 30, 8, H + 80, "#c39a63");
  b += `<linearGradient id="haze" x2="0" y2="1"><stop offset="0" stop-color="#fbd6a0" stop-opacity="0"/><stop offset="1" stop-color="#fbd6a0" stop-opacity=".75"/></linearGradient><rect y="${H - 110}" width="${w}" height="130" fill="url(#haze)"/>`;
  const far = Math.round(w / 48);
  for (let i = 0; i < far; i++) b += palm(r, (i + r.range(0.1, 0.9)) * (w / far), H + r.range(2, 16), r.range(62, 104), { lean: r.range(-0.1, 0.1), tones: palettes.farPalm, fronds: 11, dates: false, detail: 0, trunk: { fill: "#a5774f", lit: "#b98b5f", shade: "#8f6442" } });
  b += `<linearGradient id="land" x2="0" y2="1"><stop offset="0" stop-color="#c9b468"/><stop offset=".3" stop-color="#a6a24f"/><stop offset="1" stop-color="#65793a"/></linearGradient><path d="M0 ${H + 14}Q${P(w * 0.3, H - 6)} ${P(w * 0.6, H + 12)}T${P(w, H + 4)}V${h}H0Z" fill="url(#land)"/>`;
  b += `<g>${field(r, w, H + 10, h, ["#8b9444", "#b9a757", "#75863d"], 26, w * 0.5)}</g>`;
  b += ridge(r, w, H + (h - H) * 0.3, 26, 6, h, "#8f9a48", 'opacity=".9"') + ridge(r, w, H + (h - H) * 0.52, 30, 5, h, "#77883f");
  // Rows of young citrus either side of the house
  const bushes = [];
  for (let i = 0; i < w / 40; i++) { const t = r.next(), x = r.range(-0.02, 1.02) * w; if (Math.abs(x - houseAt[0] - 160 * houseSize) > 250 * houseSize) bushes.push([x, H + 34 + t * (h - H) * 0.2, 15 + t * 17]); }
  for (const [x, y, s] of bushes.sort((p, q) => p[1] - q[1])) {
    b += `<ellipse cx="${x + s * 0.4}" cy="${y + s * 0.75}" rx="${s * 1.2}" ry="${s * 0.22}" fill="#4a5a2a" opacity=".3"/>` + foliage(r, x, y, s, s * 0.86, 70, s * 0.42, palettes.citrus, { slim: 0.36 });
    for (let k = 0; k < 7; k++) b += `<circle cx="${x + r.range(-0.7, 0.7) * s}" cy="${y + r.range(-0.55, 0.6) * s}" r="${s * 0.1}" fill="${r.pick(["#ee8a26", "#f7ab45"])}"/>`;
  }
  b += farmhouse(r, houseAt[0], houseAt[1], houseSize);
  for (let i = 0; i < w / 14; i++) { const t = r.next(), y = H + (h - H) * (0.34 + t * 0.5), x = r.next() * w, s = 9 + t * 17; b += grass(r, x - s, x + s, y, s, 7, ["#5d7237", "#6d8039", "#a0a856"]) + (i % 4 ? "" : flowers(r, x - s, x + s, y - s * 1.2, y - s * 0.6, 2, 2.6 + t * 3.4, ["#c8404a", "#ee8a3a", "#fff3dc", "#e3718a"])); }
  // The water channel, wide in front and narrow where it leaves the well
  const [sx, sy] = stream.from, [ex, ey] = stream.to, k = stream.width;
  const bank = (g) => `M${P(sx - 5 - g * 0.2, sy)}C${P(sx + stream.bend - g * 0.5, sy + (ey - sy) * 0.35)} ${P(ex - stream.bend - k * 0.4 - g, sy + (ey - sy) * 0.55)} ${P(ex - k / 2 - g, ey)}L${P(ex + k / 2 + g, ey)}C${P(ex - stream.bend + k * 0.35 + g, sy + (ey - sy) * 0.55)} ${P(sx + stream.bend + 16 + g * 0.5, sy + (ey - sy) * 0.35)} ${P(sx + 5 + g * 0.2, sy)}Z`;
  b += `<linearGradient id="water" x2="0" y2="1"><stop offset="0" stop-color="#fbdcae"/><stop offset=".4" stop-color="#a9c6b4"/><stop offset="1" stop-color="#5f9a98"/></linearGradient><path d="${bank(22)}" fill="#c99a68"/><path d="${bank(12)}" fill="#a87549"/><path d="${bank(0)}" fill="url(#water)"/>`;
  const bez = (p0, p1, p2, p3, t) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
  for (let i = 0; i < 26; i++) {
    const t = r.range(0.35, 0.97), y = bez(sy, sy + (ey - sy) * 0.35, sy + (ey - sy) * 0.55, ey, t);
    const left = bez(sx - 5, sx + stream.bend, ex - stream.bend - k * 0.4, ex - k / 2, t), right = bez(sx + 5, sx + stream.bend + 16, ex - stream.bend + k * 0.35, ex + k / 2, t), l = (right - left) * r.range(0.12, 0.3), x = r.range(left + 6, right - l - 6);
    b += `<path d="M${P(x, y)}q${P(l / 2, -l * 0.13)} ${P(l, 0)}" stroke="#f9f0d8" stroke-width="${1 + t * 1.8}" fill="none" opacity=".62" stroke-linecap="round"/>`;
  }
  for (const [x, y, s, l] of palms) b += `<ellipse cx="${x + s * 0.2}" cy="${y + 4}" rx="${s * 0.34}" ry="${s * 0.035}" fill="#4a5a2a" opacity=".35"/>` + palm(r, x, y, s, { lean: l });
  b += grass(r, 0, w, h - 6, 62, w / 3, ["#4d6230", "#5d7237", "#73863f", "#93a04c"]);
  b += flowers(r, 0, w, h - 92, h - 34, w / 34, 8.5, ["#c8404a", "#ee8a3a", "#fff3dc", "#e3718a"]);
  return finish(w, h, b);
}

/** Where fruit hang, as fractions of the tree picture. The page reads the same numbers. */
export function tree() {
  const w = 1300, h = 1240, r = seeded(2024), cx = 650, base = 1190;
  const wood = { fill: "#80553a", lit: "#b98a5d", shade: "#54331f", r };
  let b = `<ellipse cx="${cx}" cy="${base - 6}" rx="330" ry="34" fill="#3f4d23" opacity=".4"/>`;
  for (const [x, y, w0] of [[-215, 14, 44], [-110, 26, 46], [120, 26, 48], [235, 12, 42]]) b += limb([[cx + x * 0.12, base - 120], [cx + x * 0.3, base - 40], [cx + x * 0.7, base - 14], [cx + x, base + y - 18]], w0 * 1.4, 6, wood);
  // An old tree: several stems that grew into one trunk
  const stems = [
    [[cx - 46, base], [cx - 92, 1000], [cx + 14, 830], [cx - 210, 640], 112, 34],
    [[cx + 48, base], [cx + 62, 1010], [cx + 4, 840], [cx + 220, 640], 108, 34],
    [[cx + 2, base + 4], [cx - 44, 1030], [cx + 46, 880], [cx - 20, 560], 116, 44],
  ];
  const boughs = [
    [[cx - 200, 650], [cx - 260, 600], [cx - 330, 560], [cx - 420, 500], 36],
    [[cx + 210, 650], [cx + 270, 600], [cx + 340, 570], [cx + 420, 510], 36],
    [[cx - 150, 700], [cx - 280, 670], [cx - 420, 740], [cx - 500, 690], 34],
    [[cx + 160, 700], [cx + 280, 690], [cx + 410, 740], [cx + 500, 700], 34],
    [[cx - 26, 640], [cx - 60, 520], [cx - 130, 420], [cx - 170, 270], 40],
    [[cx - 10, 640], [cx + 60, 520], [cx + 130, 420], [cx + 190, 280], 40],
  ];
  const mass = [];
  const put = (x, y, rx, ry, n, s, tones = palettes.warm) => mass.push(foliage(r, x, y, rx, ry, n, s, tones));
  // Back of the crown, darker
  const deep = { base: "#2c391c", dark: ["#334221", "#3c4c25"], mid: ["#4a5d2a", "#56692e"], light: ["#6f7f38", "#7d8a3e"] };
  for (const [x, y, rx, ry] of [[650, 330, 420, 250], [330, 520, 250, 190], [970, 530, 250, 190], [650, 560, 300, 150]]) b += foliage(r, x, y, rx, ry, 620, 44, deep);
  b += limb([[cx, base], [cx - 10, 1080], [cx + 4, 1010], [cx, 930]], 190, 70, { fill: wood.shade, lit: wood.shade, shade: wood.shade });
  for (const [p0, p1, p2, p3, a, z] of stems) b += limb([p0, p1, p2, p3], a, z, { ...wood, bark: 26 });
  for (const [a, c, d, e, s] of boughs) b += limb([a, c, d, e], s, 12, { ...wood, bark: 9 });
  for (const [x, y, rx, ry, n] of [[650, 178, 210, 130, 420], [420, 262, 200, 132, 420], [880, 268, 200, 130, 420], [244, 430, 180, 126, 380], [1052, 440, 180, 126, 380], [610, 372, 190, 112, 380], [850, 470, 165, 98, 310], [410, 490, 170, 98, 320], [196, 622, 140, 88, 260], [1100, 634, 140, 88, 260], [330, 660, 135, 74, 220], [968, 664, 135, 74, 220], [640, 548, 130, 68, 200]]) put(x, y, rx, ry, n, 40);
  b += mass.join("");
  for (let i = 0; i < 46; i++) { const a = r.next() * 6.28, x = 650 + Math.cos(a) * r.range(100, 520), y = 400 + Math.sin(a) * r.range(60, 270); for (let k = 0; k < 5; k++) b += `<circle cx="${x + Math.cos(k * 1.257) * 6}" cy="${y + Math.sin(k * 1.257) * 6}" r="4.6" fill="#fff4e2"/>`; b += `<circle cx="${x}" cy="${y}" r="3.2" fill="#f0b941"/>`; }
  b += grass(r, cx - 340, cx + 340, base + 14, 58, 190, ["#4d6230", "#5d7237", "#73863f", "#93a04c"]) + flowers(r, cx - 320, cx + 330, base - 40, base - 8, 22, 8, ["#c8404a", "#ee8a3a", "#fff3dc"]);
  return finish(w, h, b, { paper: false });
}

export function singleFruit(kind) {
  const r = seeded(kind.length * 13), t = palettes.citrus;
  return finish(240, 300, `<path d="M120 6Q126 36 120 66" stroke="#6b4a2c" stroke-width="7" fill="none" stroke-linecap="round"/>${leaf2(118, 44, -0.35, t.mid[2], t.dark[0])}${leaf2(122, 40, Math.PI + 0.5, t.light[0], t.mid[0])}${fruit[kind](120, 64, 176)}`, { paper: false, rough: 1.5 });
}
const leaf2 = (x, y, a, fill, rib) => { const at = (u, v) => P(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)); return `<path d="M${at(0, 0)}C${at(24, -30)} ${at(66, -24)} ${at(96, 0)}C${at(66, 22)} ${at(24, 24)} ${at(0, 0)}Z" fill="${fill}"/><path d="M${at(4, 0)}Q${at(48, 3)} ${at(88, 0)}" stroke="${rib}" stroke-width="3" fill="none"/>`; };
