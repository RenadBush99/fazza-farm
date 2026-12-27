/** The brush set every illustration is painted with. Plain SVG strings, seeded so that each run paints the same picture. */
const TAU = Math.PI * 2;

export function seeded(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, range: (lo, hi) => lo + (hi - lo) * next(), pick: (list) => list[Math.floor(next() * list.length)] };
}

const f = (n) => Math.round(n * 10) / 10;
export const P = (x, y) => `${f(x)} ${f(y)}`;

export const palettes = {
  olive: { base: "#35452d", dark: ["#3b4d31", "#445838"], mid: ["#5d7147", "#6c8052", "#768a5d"], light: ["#97a878", "#a9b78a", "#bcc79d"] },
  citrus: { base: "#23391f", dark: ["#284222", "#2f4d28"], mid: ["#3f6431", "#4c7437", "#58803c"], light: ["#7b9c46", "#92ad50", "#a9bf62"] },
  warm: { base: "#33401f", dark: ["#3a4a23", "#455729"], mid: ["#5f7331", "#728438", "#85923f"], light: ["#a5a94a", "#bfb757", "#d6c469"] },
  palm: { dark: "#3c4f2a", mid: "#5e7436", light: "#8f9d4c" },
  farPalm: { dark: "#8a7f4d", mid: "#9d9059", light: "#b3a268" },
};

export function leaf(x, y, len, wide, angle, fill, rib) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (u, v) => P(x + u * c - v * s, y + u * s + v * c);
  let out = `<path d="M${at(0, 0)}C${at(len * 0.25, -wide)} ${at(len * 0.7, -wide * 0.8)} ${at(len, 0)}C${at(len * 0.7, wide * 0.8)} ${at(len * 0.25, wide)} ${at(0, 0)}Z" fill="${fill}"/>`;
  if (rib) out += `<path d="M${at(len * 0.05, 0)}Q${at(len * 0.5, wide * 0.12)} ${at(len * 0.9, 0)}" stroke="${rib}" stroke-width="${f(Math.max(0.8, wide * 0.13))}" fill="none" stroke-linecap="round"/>`;
  return out;
}

const bezier = ([a, b, c, d], t) => {
  const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0], w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1]];
};
export const along = bezier;

/** A limb that tapers from w0 to w1, lit from the upper left */
export function limb(curve, w0, w1, { fill = "#7b5337", lit = "#a87951", shade = "#573626", bark = 0, r } = {}) {
  const steps = 22, L = [], R = [], litEdge = [], shadeEdge = [], mids = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [x, y] = bezier(curve, t), [x2, y2] = bezier(curve, Math.min(1, t + 0.01)), [x1, y1] = bezier(curve, Math.max(0, t - 0.01));
    const m = Math.hypot(x2 - x1, y2 - y1) || 1, w = (w0 + (w1 - w0) * Math.pow(t, 0.8)) / 2;
    let nx = -(y2 - y1) / m, ny = (x2 - x1) / m;
    if (nx + ny * 0.4 > 0) { nx = -nx; ny = -ny; }
    L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
    litEdge.push([x + nx * w * 0.35, y + ny * w * 0.35]); shadeEdge.push([x - nx * w * 0.3, y - ny * w * 0.3]);
    mids.push({ x, y, nx, ny, w });
  }
  const poly = (a, b) => `M${a.map((p) => P(...p)).join("L")}L${[...b].reverse().map((p) => P(...p)).join("L")}Z`;
  let out = `<path d="${poly(L, R)}" fill="${fill}" stroke="${fill}" stroke-linejoin="round"/><path d="${poly(L, litEdge)}" fill="${lit}" opacity=".7"/><path d="${poly(shadeEdge, R)}" fill="${shade}" opacity=".75"/>`;
  for (let i = 0; i < bark; i++) {
    const at = Math.floor(r.range(0, steps - 5)), off = r.range(-0.8, 0.8), span = Math.floor(r.range(2, 6));
    out += `<path d="M${mids.slice(at, at + span).map((m) => P(m.x + m.nx * m.w * off, m.y + m.ny * m.w * off)).join("L")}" stroke="${r.pick([shade, shade, lit])}" stroke-width="${f(r.range(1, 3))}" opacity=".6" fill="none" stroke-linecap="round"/>`;
  }
  return out;
}

/** A mass of leaves: a dark heart, a middle, and light where the sun reaches */
export function foliage(r, cx, cy, rx, ry, count, size, tones, { slim = 0.3, under = true, droop = 0.35 } = {}) {
  let out = "";
  if (under) {
    const pts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, k = r.range(0.74, 0.9); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
    out += `<path d="${smooth(pts)}" fill="${tones.base}"/>`;
  }
  const pass = (n, spread, dx, dy, colours, scale, rib) => {
    for (let i = 0; i < n; i++) {
      const a = r.next() * TAU, d = Math.sqrt(r.next()) * spread, x = cx + dx * rx + Math.cos(a) * d * rx, y = cy + dy * ry + Math.sin(a) * d * ry;
      const turn = Math.atan2(Math.sin(a) + droop, Math.cos(a)) + r.range(-0.8, 0.8), len = size * scale * r.range(0.75, 1.2);
      out += leaf(x, y, len, len * slim, turn, r.pick(colours), rib && r.next() < 0.6 ? rib : null);
    }
  };
  pass(Math.round(count * 0.4), 1, 0, 0.04, tones.dark, 1.1);
  pass(Math.round(count * 0.38), 0.93, -0.06, -0.08, tones.mid, 1, tones.dark[0] + "88");
  pass(Math.round(count * 0.22), 0.66, -0.24, -0.32, tones.light, 0.92, tones.mid[0] + "aa");
  return out;
}

export function smooth(pts, closed = true) {
  const n = pts.length, at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${P(...pts[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${P(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${P(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${P(...c)}`;
  }
  return closed ? `${d}Z` : d;
}

/** A ridge running the full width; returns a closed shape down to `floor` */
export function ridge(r, width, y, height, bumps, floor, fill, extra = "") {
  const pts = Array.from({ length: bumps + 1 }, (_, i) => [(-0.05 + (i / bumps) * 1.1) * width, y - r.next() * height]);
  return `<path d="${smooth(pts, false)}L${P(width * 1.05, floor)}L${P(-width * 0.05, floor)}Z" fill="${fill}" ${extra}/>`;
}

export function palm(r, x, y, h, { lean = 0, tones = palettes.palm, fronds = 17, reach = 0.5, dates = true, trunk = {}, detail = 1 } = {}) {
  const top = [x + lean * h, y - h], w = h * 0.075;
  const curve = [[x, y], [x + lean * h * 0.05, y - h * 0.35], [x + lean * h * 0.5, y - h * 0.7], top];
  let out = limb(curve, w * 1.25, w * 0.8, trunk);
  if (detail) for (let i = 1; i < 24; i++) {
    const [px, py] = bezier(curve, i / 24.5), k = w * (0.6 - i * 0.008);
    out += `<path d="M${P(px - k, py - k * 0.55)}L${P(px, py + k * 0.25)}L${P(px + k, py - k * 0.55)}" stroke="${trunk.shade ?? "#573626"}" stroke-width="${f(Math.max(1, w * 0.09))}" fill="none" opacity=".65" stroke-linejoin="round"/>`;
  }
  const frond = (angle, len, colour, sag) => {
    const c = [top, [top[0] + Math.cos(angle) * len * 0.4, top[1] + Math.sin(angle) * len * 0.45 - len * 0.1], [top[0] + Math.cos(angle) * len * 0.85, top[1] + Math.sin(angle) * len * 0.75], [top[0] + Math.cos(angle) * len, top[1] + Math.sin(angle) * len * 0.8 + len * sag]];
    const n = detail ? 24 : 13;
    let blades = "", spine = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, [a, b] = bezier(c, t), [a2, b2] = bezier(c, Math.min(1, t + 0.02)), dir = i === n ? angle + 0.7 * Math.sign(Math.cos(angle)) : Math.atan2(b2 - b, a2 - a);
      spine.push([a, b]);
      if (t < 0.1) continue;
      const l = len * 0.21 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.74)) + len * 0.02;
      for (const side of [-1, 1]) {
        const turn = dir + side * (0.72 - t * 0.3);
        blades += `M${P(a, b)}Q${P(a + Math.cos(turn) * l * 0.55, b + Math.sin(turn) * l * 0.55)} ${P(a + Math.cos(turn) * l, b + Math.sin(turn) * l + l * 0.22)}`;
      }
    }
    return `<path d="${blades}" stroke="${colour}" stroke-width="${f(Math.max(0.9, len * 0.0165))}" fill="none" stroke-linecap="round"/><path d="${smooth(spine, false)}" stroke="${tones.light}" stroke-width="${f(Math.max(0.8, len * 0.012))}" fill="none" opacity=".8"/>`;
  };
  const len = h * reach;
  for (let i = 0; i < fronds; i++) {
    const back = i < fronds * 0.4, mid = i < fronds * 0.72, k = (i * 0.618034) % 1;
    const angle = back ? (k < 0.5 ? 0.05 + k * 1.7 : Math.PI - 0.05 - (k - 0.5) * 1.7) : -Math.PI - 0.1 + k * (Math.PI + 0.2);
    out += frond(angle + r.range(-0.08, 0.08), len * r.range(0.82, 1.08), back ? tones.dark : mid ? tones.mid : r.pick([tones.mid, tones.light]), back ? 0.32 : 0.34);
    if (dates && i === Math.floor(fronds * 0.4)) for (const s of [-1, 1, 0.2]) out += dateBunch(r, top[0] + s * w * 1.3, top[1] + w * 0.5, h * 0.12);
  }
  return out;
}

export function dateBunch(r, x, y, h) {
  let out = "";
  for (let i = 0; i < 34; i++) {
    const t = r.next(), a = x + r.range(-1, 1) * h * 0.34 * (0.4 + Math.sin(t * Math.PI) * 0.7), b = y + t * h;
    out += `<ellipse cx="${f(a)}" cy="${f(b)}" rx="${f(h * 0.06)}" ry="${f(h * 0.09)}" fill="${r.pick(["#8f3d1c", "#b3541f", "#cf7428", "#a4461d"])}"/>`;
  }
  return out;
}

export const glow = (id, x, y, r, colour, strength = 0.9) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${strength}"/><stop offset=".45" stop-color="${colour}" stop-opacity="${strength * 0.35}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;

const sheen = (x, y, s, o = 0.55) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s)}" ry="${f(s * 0.6)}" transform="rotate(-38 ${f(x)} ${f(y)})" fill="#fff6dc" opacity="${o}"/>`;
const ball = (id, light, mid, dark) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;

/** Fruit hang from (x, y), which is where the stalk meets them */
export const fruit = {
  orange(x, y, s) {
    const id = `o${f(x)}${f(y)}`.replace(/\W/g, "_");
    let pores = "";
    for (let i = 0; i < 16; i++) pores += `<circle cx="${f(x + Math.cos(i * 2.4) * s * 0.045 * i ** 0.75)}" cy="${f(y + s * 0.5 + Math.sin(i * 2.4) * s * 0.045 * i ** 0.75)}" r="${f(s * 0.012)}" fill="#a9480f" opacity=".45"/>`;
    return `${ball(id, "#ffc561", "#ee8a26", "#b9500f")}<circle cx="${x}" cy="${y + s * 0.5}" r="${s * 0.5}" fill="url(#${id})"/>${pores}${sheen(x - s * 0.17, y + s * 0.26, s * 0.1)}<path d="M${P(x - s * 0.09, y + s * 0.03)}L${P(x, y - s * 0.05)}L${P(x + s * 0.09, y + s * 0.03)}L${P(x, y + s * 0.09)}Z" fill="#46602b"/>`;
  },
  lemon(x, y, s) {
    const id = `l${f(x)}${f(y)}`.replace(/\W/g, "_");
    return `${ball(id, "#fff0a0", "#f3c93d", "#c18a16")}<path d="M${P(x, y - s * 0.02)}C${P(x + s * 0.14, y + s * 0.1)} ${P(x + s * 0.46, y + s * 0.14)} ${P(x + s * 0.44, y + s * 0.54)}C${P(x + s * 0.42, y + s * 0.88)} ${P(x + s * 0.14, y + s * 0.94)} ${P(x + s * 0.05, y + s * 1.1)}Q${P(x, y + s * 1.14)} ${P(x - s * 0.05, y + s * 1.1)}C${P(x - s * 0.14, y + s * 0.94)} ${P(x - s * 0.42, y + s * 0.88)} ${P(x - s * 0.44, y + s * 0.54)}C${P(x - s * 0.46, y + s * 0.14)} ${P(x - s * 0.14, y + s * 0.1)} ${P(x, y - s * 0.02)}Z" fill="url(#${id})"/>${sheen(x - s * 0.18, y + s * 0.34, s * 0.1, 0.7)}<path d="M${P(x - s * 0.08, y + s * 0.05)}L${P(x, y - s * 0.06)}L${P(x + s * 0.08, y + s * 0.05)}Z" fill="#5b7431"/>`;
  },
  fig(x, y, s) {
    const id = `g${f(x)}${f(y)}`.replace(/\W/g, "_");
    let ribs = "";
    for (const k of [-0.28, -0.13, 0.03, 0.19, 0.32]) ribs += `<path d="M${P(x + k * s * 0.15, y + s * 0.1)}Q${P(x + k * s * 1.35, y + s * 0.6)} ${P(x + k * s * 0.55, y + s * 1.02)}" stroke="#d3a1b4" stroke-width="${f(s * 0.014)}" opacity=".38" fill="none"/>`;
    return `${ball(id, "#a86a8b", "#6d3458", "#3a1734")}<path d="M${P(x - s * 0.06, y - s * 0.06)}C${P(x - s * 0.08, y + s * 0.24)} ${P(x - s * 0.46, y + s * 0.34)} ${P(x - s * 0.45, y + s * 0.7)}C${P(x - s * 0.44, y + s * 1.0)} ${P(x - s * 0.18, y + s * 1.06)} ${P(x, y + s * 1.06)}C${P(x + s * 0.18, y + s * 1.06)} ${P(x + s * 0.44, y + s * 1.0)} ${P(x + s * 0.45, y + s * 0.7)}C${P(x + s * 0.46, y + s * 0.34)} ${P(x + s * 0.08, y + s * 0.24)} ${P(x + s * 0.06, y - s * 0.06)}Z" fill="url(#${id})"/>${ribs}${sheen(x - s * 0.2, y + s * 0.55, s * 0.1, 0.4)}<rect x="${f(x - s * 0.06)}" y="${f(y - s * 0.09)}" width="${f(s * 0.12)}" height="${f(s * 0.12)}" rx="${f(s * 0.04)}" fill="#7c8a45"/>`;
  },
  pomegranate(x, y, s) {
    const id = `p${f(x)}${f(y)}`.replace(/\W/g, "_"), b = y + s * 0.92;
    return `<path d="M${P(x - s * 0.1, b - s * 0.04)}L${P(x - s * 0.19, b + s * 0.17)}L${P(x - s * 0.07, b + s * 0.1)}L${P(x, b + s * 0.21)}L${P(x + s * 0.07, b + s * 0.1)}L${P(x + s * 0.19, b + s * 0.17)}L${P(x + s * 0.1, b - s * 0.04)}Z" fill="#a8362a"/>${ball(id, "#f08a5d", "#bf2f37", "#741627")}<path d="M${P(x, y)}C${P(x + s * 0.3, y - s * 0.02)} ${P(x + s * 0.53, y + s * 0.18)} ${P(x + s * 0.51, y + s * 0.5)}C${P(x + s * 0.49, y + s * 0.8)} ${P(x + s * 0.24, y + s * 0.95)} ${P(x, y + s * 0.95)}C${P(x - s * 0.24, y + s * 0.95)} ${P(x - s * 0.49, y + s * 0.8)} ${P(x - s * 0.51, y + s * 0.5)}C${P(x - s * 0.53, y + s * 0.18)} ${P(x - s * 0.3, y - s * 0.02)} ${P(x, y)}Z" fill="url(#${id})"/>${sheen(x - s * 0.2, y + s * 0.27, s * 0.11)}`;
  },
};

export function grass(r, x0, x1, y, h, n, colours) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), b = y + r.range(-h * 0.2, h * 0.3), l = h * r.range(0.5, 1.1), sway = l * r.range(-0.4, 0.4);
    out += `<path d="M${P(x - 1.6, b)}Q${P(x + sway * 0.2, b - l * 0.6)} ${P(x + sway, b - l)}Q${P(x + sway * 0.4, b - l * 0.5)} ${P(x + 2.2, b)}Z" fill="${r.pick(colours)}"/>`;
  }
  return out;
}

export function flowers(r, x0, x1, y0, y1, n, size, colours) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), y = r.range(y0, y1), s = size * r.range(0.7, 1.2), c = r.pick(colours), a = r.next() * 2;
    out += `<path d="M${P(x, y)}q${P(r.range(-4, 4), s * 2)} ${P(r.range(-3, 3), s * 4.2)}" stroke="#5c6d33" stroke-width="${f(s * 0.25)}" fill="none"/>`;
    for (let k = 0; k < 5; k++) out += `<ellipse cx="${f(x + Math.cos(a + (k * TAU) / 5) * s * 0.62)}" cy="${f(y + Math.sin(a + (k * TAU) / 5) * s * 0.5)}" rx="${f(s * 0.5)}" ry="${f(s * 0.42)}" fill="${c}"/>`;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.28)}" fill="#f2c14a"/>`;
  }
  return out;
}

export function cloud(r, x, y, w, fill, opacity) {
  let out = "";
  for (let i = 0; i < 6; i++) out += `<ellipse cx="${f(x + (i - 2.5) * w * 0.15)}" cy="${f(y + r.range(-0.03, 0.03) * w)}" rx="${f(w * r.range(0.16, 0.3))}" ry="${f(w * r.range(0.022, 0.05))}"/>`;
  return `<g fill="${fill}" opacity="${opacity}">${out}</g>`;
}

/** Slightly uneven edges and a little tooth, so nothing looks machine cut */
export const finish = (w, h, body, { paper = true, rough = 2.6 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<filter id="hand" x="-10" y="-10" width="${w + 20}" height="${h + 20}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${rough}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="tooth" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .1  0 0 0 1.1 -.47"/></filter>
<filter id="wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .011" numOctaves="4" seed="12"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .93  0 0 0 0 .78  0 0 0 1.5 -.66"/></filter>
<g filter="url(#hand)" transform="translate(${-w * 0.004} ${-h * 0.004}) scale(1.008)">${body}</g>${paper ? `<rect width="${w}" height="${h}" filter="url(#wash)" opacity=".42" style="mix-blend-mode:soft-light"/><rect width="${w}" height="${h}" filter="url(#tooth)" opacity=".34" style="mix-blend-mode:multiply"/>` : ""}</svg>`;
