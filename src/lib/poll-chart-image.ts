// Graphiques en image (PNG) de l'export Excel des sondages (décision de Pablo du 15/12/2026 : « Graphiques + onglet
// Instituts »). Le graphique est dessiné en SVG puis converti en PNG côté serveur par @resvg/resvg-js, avec la police
// Inter du site (instances statiques 400 et 700 tirées de src/app/fonts/inter-latin-wght.woff2, licence OFL) et, pour
// la page de garde, Archivo 800 du logo (tirée de archivo-latin-wght.woff2, licence OFL).
// Couleurs : couleur claire de la famille politique (FAMILY_STYLES), gris pour les personnalités non candidates
// (décision 6A) ; le nom en bout de courbe distingue deux sujets de la même famille, comme sur la page.
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { percentAxis } from "@/lib/percent-axis";
import { FAMILY_STYLES } from "@/lib/political-families";
import type { PollSubject } from "@/lib/polls";

const WIDTH = 900;
/** Résolution du PNG : 2 pixels par point du SVG, pour rester net une fois l'image agrandie dans Excel. */
const ZOOM = 2;
const FONT_FILES = ["inter-latin-400.ttf", "inter-latin-700.ttf", "archivo-latin-800.ttf"].map((file) =>
  path.join(process.cwd(), "src/app/fonts", file),
);
const INK = "#1f2430";
const MUTE = "#5b6070";
const GRID = "#e3e5ea";
const PERSON_COLOR = "#a2a7b5";
/** Texte sur une barre : blanc sur les couleurs de famille (contraste ≥ 4,5:1), encre sur le gris clair des personnalités. */
const onBar = (color: string) => (color === PERSON_COLOR ? INK : "#ffffff");
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type ChartImage = { content: Buffer; width: number; height: number };

export function imageColor(subject: PollSubject): string {
  if (subject.kind === "person") return PERSON_COLOR;
  return subject.family ? FAMILY_STYLES[subject.family].light : MUTE;
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const percentLabel = (value: number) =>
  `${value.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const monthLabel = new Intl.DateTimeFormat("fr-FR", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

type TextStyle = {
  size?: number;
  bold?: boolean;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  /** Police des titres du site (logo « Observatoire Électoral »), toujours en 800 */
  display?: boolean;
};

function text(x: number, y: number, content: string, style: TextStyle = {}): string {
  const { size = 12, bold = false, fill = INK, anchor = "start", display = false } = style;
  const font = display
    ? 'font-family="Archivo" font-weight="800"'
    : `font-family="Inter" font-weight="${bold ? 700 : 400}"`;
  return `<text x="${x}" y="${y}" ${font} font-size="${size}" fill="${fill}" text-anchor="${anchor}">${escape(content)}</text>`;
}

/** Coupe un texte en lignes d'au plus `max` caractères, aux espaces. */
function wrap(content: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of content.split(" ")) {
    if (line !== "" && line.length + 1 + word.length > max) {
      lines.push(line);
      line = word;
    } else line = line === "" ? word : `${line} ${word}`;
  }
  return line === "" ? lines : [...lines, line];
}

function frame(height: number, title: string, subtitle: string, body: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">`,
    `<rect width="${WIDTH}" height="${height}" fill="#ffffff"/>`,
    text(16, 26, title, { size: 16, bold: true }),
    text(16, 46, subtitle, { fill: MUTE }),
    body,
    "</svg>",
  ].join("");
}

function toPng(svg: string, height: number): ChartImage {
  const png = new Resvg(svg, {
    fitTo: { mode: "zoom", value: ZOOM },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: "Inter",
    },
  })
    .render()
    .asPng();
  return { content: png, width: WIDTH, height };
}

/** Écarte verticalement les étiquettes trop proches (au moins `gap` points), sans dépasser [top, bottom]. */
function spreadLabels(wanted: number[], gap: number, top: number, bottom: number): number[] {
  const order = wanted.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap);
  if (order.length > 0) order[order.length - 1].y = Math.min(order[order.length - 1].y, bottom);
  for (let k = order.length - 2; k >= 0; k--) order[k].y = Math.min(order[k].y, order[k + 1].y - gap);
  const result: number[] = [];
  for (const o of order) result[o.i] = Math.max(top, o.y);
  return result;
}

export type ImageLine = {
  name: string;
  color: string;
  dashed: boolean;
  points: { time: number; value: number }[];
  /** Sondages du sujet, dessinés en petits points sous la courbe de moyenne (onglet Sondages) */
  dots?: { time: number; value: number }[];
};

/** Courbes de moyenne sur la période [from, to], nom et dernière valeur en bout de courbe. */
export function lineChartImage(
  title: string,
  subtitle: string,
  lines: ImageLine[],
  from: number,
  to: number,
): ChartImage {
  const height = 420;
  const left = 48;
  const right = WIDTH - 210;
  const top = 64;
  const bottom = height - 36;
  const shown = lines
    .map((l) => ({
      ...l,
      points: l.points.filter((p) => p.time >= from && p.time <= to),
      dots: (l.dots ?? []).filter((p) => p.time >= from && p.time <= to),
    }))
    .filter((l) => l.points.length > 0);
  const { yMax, yTicks } = percentAxis(
    Math.max(1, ...shown.flatMap((l) => [...l.points, ...l.dots].map((p) => p.value))),
  );
  const x = (time: number) => left + ((time - from) / Math.max(1, to - from)) * (right - left);
  const y = (value: number) => bottom - (value / yMax) * (bottom - top);

  const parts: string[] = [];
  for (const tick of yTicks) {
    parts.push(`<line x1="${left}" x2="${right}" y1="${y(tick)}" y2="${y(tick)}" stroke="${GRID}"/>`);
    parts.push(text(left - 8, y(tick) + 4, `${tick} %`, { anchor: "end", fill: MUTE, size: 11 }));
  }
  const first = new Date(from);
  // Au-delà d'un an affiché, une graduation par trimestre (janvier, avril, juillet, octobre)
  const monthStep = to - from > 400 * MS_PER_DAY ? 3 : 1;
  for (
    let month = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1);
    month <= to;
    month = Date.UTC(new Date(month).getUTCFullYear(), new Date(month).getUTCMonth() + 1, 1)
  ) {
    if (new Date(month).getUTCMonth() % monthStep !== 0) continue;
    parts.push(`<line x1="${x(month)}" x2="${x(month)}" y1="${bottom}" y2="${bottom + 4}" stroke="${MUTE}"/>`);
    parts.push(
      text(x(month), bottom + 18, monthLabel.format(new Date(month)), { anchor: "middle", fill: MUTE, size: 11 }),
    );
  }
  parts.push(`<line x1="${left}" x2="${right}" y1="${bottom}" y2="${bottom}" stroke="${MUTE}"/>`);
  for (const line of shown) {
    for (const dot of line.dots) {
      parts.push(
        `<circle cx="${x(dot.time).toFixed(1)}" cy="${y(dot.value).toFixed(1)}" r="2.2" fill="${line.color}" fill-opacity="0.35"/>`,
      );
    }
  }
  for (const line of shown) {
    const d = line.points
      .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.time).toFixed(1)},${y(p.value).toFixed(1)}`)
      .join("");
    const dash = line.dashed ? ' stroke-dasharray="6 4"' : "";
    parts.push(`<path d="${d}" fill="none" stroke="${line.color}" stroke-width="2.5" stroke-linejoin="round"${dash}/>`);
  }
  const ends = shown.map((l) => l.points[l.points.length - 1]);
  const labelY = spreadLabels(
    ends.map((p) => y(p.value) + 4),
    14,
    top,
    bottom,
  );
  shown.forEach((line, i) => {
    const end = ends[i];
    parts.push(`<circle cx="${x(end.time)}" cy="${y(end.value)}" r="3" fill="${line.color}"/>`);
    parts.push(
      text(right + 10, labelY[i], `${line.name} ${percentLabel(end.value)}`, { fill: line.color, size: 11.5 }),
    );
  });
  return toPng(frame(height, title, subtitle, parts.join("")), height);
}

export type ImageBar = { name: string; color: string; value: number };

/** Classement en barres horizontales, de la plus haute moyenne à la plus basse. */
export function barChartImage(title: string, subtitle: string, bars: ImageBar[]): ChartImage {
  const row = 26;
  const top = 64;
  const height = top + bars.length * row + 16;
  const left = 230;
  const right = WIDTH - 90;
  const { yMax } = percentAxis(Math.max(1, ...bars.map((b) => b.value)));
  const sorted = [...bars].sort((a, b) => b.value - a.value);
  const parts = sorted.flatMap((bar, i) => {
    const yTop = top + i * row;
    const length = (bar.value / yMax) * (right - left);
    return [
      text(left - 10, yTop + 17, bar.name, { anchor: "end" }),
      `<rect x="${left}" y="${yTop + 4}" width="${length.toFixed(1)}" height="${row - 8}" rx="2" fill="${bar.color}"/>`,
      text(left + length + 8, yTop + 17, percentLabel(bar.value), { bold: true }),
    ];
  });
  return toPng(frame(height, title, subtitle, parts.join("")), height);
}

export type ImageDuel = { a: ImageBar; b: ImageBar };

/** Duels du 2nd tour : une barre partagée par duel, chaque candidat de son côté avec sa moyenne. */
export function duelChartImage(title: string, subtitle: string, duels: ImageDuel[]): ChartImage {
  const row = 30;
  const top = 64;
  const height = top + duels.length * row + 16;
  const left = 250;
  const right = WIDTH - 250;
  const middle = (left + right) / 2;
  const parts = duels.flatMap(({ a, b }, i) => {
    const yTop = top + i * row;
    const split = left + (a.value / (a.value + b.value)) * (right - left);
    return [
      text(left - 10, yTop + 19, a.name, { anchor: "end" }),
      `<rect x="${left}" y="${yTop + 4}" width="${(split - left).toFixed(1)}" height="${row - 8}" fill="${a.color}"/>`,
      `<rect x="${split.toFixed(1)}" y="${yTop + 4}" width="${(right - split).toFixed(1)}" height="${row - 8}" fill="${b.color}"/>`,
      text(left + 6, yTop + 19, percentLabel(a.value), { fill: onBar(a.color), bold: true }),
      text(right - 6, yTop + 19, percentLabel(b.value), { fill: onBar(b.color), bold: true, anchor: "end" }),
      text(right + 10, yTop + 19, b.name),
    ];
  });
  parts.push(
    `<line x1="${middle}" x2="${middle}" y1="${top}" y2="${top + duels.length * row}" stroke="#ffffff" stroke-dasharray="3 3"/>`,
  );
  return toPng(frame(height, title, subtitle, parts.join("")), height);
}

export const CHART_PERIOD_DAYS = 180;
export const chartFrom = (to: number) => to - CHART_PERIOD_DAYS * MS_PER_DAY;

/** Couleurs de l'en-tête du site (globals.css, thème clair) */
const SITE = { ink: "#15171d", red: "#d6202f", blue: "#1f3fbf", line: "#e3e5ea", soft: "#eef0f4" };

export type CoverContent = {
  election: string;
  title: string;
  exportedAt: string;
  facts: { label: string; value: string }[];
  sheets: { name: string; description: string }[];
  footer: string[];
};

/**
 * Page de garde du classeur (demande de Pablo du 15/12/2026) : en-tête du site (drapeau, « Observatoire Électoral » en
 * Archivo, nom de l'élection, filet noir de 3 points), titre, date d'export, périmètre, sommaire des onglets.
 */
export function coverImage(cover: CoverContent): ChartImage {
  const left = 48;
  const right = WIDTH - 48;
  const parts: string[] = [
    `<rect x="${left}" y="34" width="10" height="26" fill="#ffffff" stroke="${SITE.line}"/>`,
    `<rect x="${left}" y="34" width="10" height="8.67" fill="${SITE.blue}"/>`,
    `<rect x="${left}" y="51.33" width="10" height="8.67" fill="${SITE.red}"/>`,
    text(left + 20, 55, "Observatoire Électoral", { size: 22, display: true, fill: SITE.ink }),
    text(right, 54, cover.election, { size: 15, bold: true, anchor: "end", fill: SITE.ink }),
    `<rect x="${left}" y="74" width="${right - left}" height="3" fill="${SITE.ink}"/>`,
    text(left, 128, "EXPORT DE DONNÉES", { size: 13, bold: true, fill: SITE.red }),
    text(left, 176, cover.title, { size: 40, display: true, fill: SITE.ink }),
  ];
  let y = 214;
  parts.push(`<rect x="${left}" y="${y}" width="${right - left}" height="72" rx="6" fill="${SITE.soft}"/>`);
  parts.push(text(left + 20, y + 28, "Exporté le", { size: 12, fill: MUTE }));
  parts.push(text(left + 20, y + 54, cover.exportedAt, { size: 20, bold: true, fill: SITE.ink }));
  y += 108;
  for (const fact of cover.facts) {
    parts.push(text(left, y, fact.label, { size: 12, fill: MUTE }));
    for (const line of wrap(fact.value, 96)) {
      y += 20;
      parts.push(text(left, y, line, { size: 14, fill: SITE.ink }));
    }
    y += 30;
  }
  y += 6;
  parts.push(text(left, y, "Contenu du classeur", { size: 16, bold: true, fill: SITE.ink }));
  y += 10;
  for (const sheet of cover.sheets) {
    y += 26;
    parts.push(`<line x1="${left}" x2="${right}" y1="${y - 18}" y2="${y - 18}" stroke="${SITE.line}"/>`);
    parts.push(text(left, y, sheet.name, { size: 13, bold: true, fill: SITE.ink }));
    parts.push(text(left + 120, y, sheet.description, { size: 13, fill: SITE.ink }));
  }
  y += 44;
  parts.push(`<line x1="${left}" x2="${right}" y1="${y - 22}" y2="${y - 22}" stroke="${SITE.ink}"/>`);
  for (const line of cover.footer.flatMap((paragraph) => wrap(paragraph, 125))) {
    parts.push(text(left, y, line, { size: 11.5, fill: MUTE }));
    y += 18;
  }
  const height = y + 24;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">`,
    `<rect width="${WIDTH}" height="${height}" fill="#ffffff"/>`,
    ...parts,
    "</svg>",
  ].join("");
  return toPng(svg, height);
}

export type ImageStrip = { name: string; color: string; dots: { label: string; value: number }[] };

/**
 * Onglet Instituts : une ligne par sujet, un point par institut placé selon son écart à la moyenne (en points), avec le
 * nom des deux instituts les plus éloignés de part et d'autre.
 */
export function gapStripImage(title: string, subtitle: string, strips: ImageStrip[]): ChartImage {
  const row = 34;
  const top = 104;
  const height = top + strips.length * row + 20;
  const left = 210;
  const right = WIDTH - 40;
  const reach = Math.max(2, Math.ceil(Math.max(...strips.flatMap((s) => s.dots.map((d) => Math.abs(d.value))))));
  const x = (value: number) => left + ((value + reach) / (2 * reach)) * (right - left);
  const parts: string[] = [];
  for (let tick = -reach; tick <= reach; tick++) {
    parts.push(
      `<line x1="${x(tick)}" x2="${x(tick)}" y1="${top - 6}" y2="${height - 20}" stroke="${tick === 0 ? MUTE : GRID}"/>`,
    );
    parts.push(text(x(tick), top - 12, tick > 0 ? `+${tick}` : `${tick}`, { anchor: "middle", fill: MUTE, size: 11 }));
  }
  parts.push(text(left, top - 34, "Mesure plus bas que la moyenne", { fill: MUTE, size: 11 }));
  parts.push(text(right, top - 34, "Mesure plus haut que la moyenne", { fill: MUTE, size: 11, anchor: "end" }));
  strips.forEach((strip, i) => {
    const cy = top + i * row + row / 2;
    parts.push(text(left - 12, cy + 4, strip.name, { anchor: "end" }));
    for (const dot of strip.dots) {
      parts.push(
        `<circle cx="${x(dot.value).toFixed(1)}" cy="${cy}" r="5" fill="${strip.color}" fill-opacity="0.75"/>`,
      );
    }
    const sorted = [...strip.dots].sort((a, b) => a.value - b.value);
    const low = sorted[0];
    const high = sorted[sorted.length - 1];
    if (low && low.value < 0)
      parts.push(text(x(low.value), cy + 16, low.label, { anchor: "middle", fill: MUTE, size: 9.5 }));
    if (high && high.value > 0 && high !== low)
      parts.push(text(x(high.value), cy + 16, high.label, { anchor: "middle", fill: MUTE, size: 9.5 }));
  });
  return toPng(frame(height, title, subtitle, parts.join("")), height);
}
