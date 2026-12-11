// Couleurs du fond Plan IGN (style « standard » de la Géoplateforme) adaptées à la carte des parrainages : atténuées en
// thème clair, transposées en thème sombre (l'IGN ne publie pas de style sombre). Décisions de Pablo du 11/12/2026.
// Seules les couleurs changent : couches, tuiles, polices et symboles restent ceux de l'IGN.
import type { StyleSpecification } from "maplibre-gl";

export type MapTheme = "light" | "dark";

type Rgba = { r: number; g: number; b: number; a: number };

function parseColor(value: string): Rgba | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value);
  if (rgb) return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: rgb[4] === undefined ? 1 : Number(rgb[4]) };
  return null;
}

function toHsl({ r, g, b }: Rgba): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number, a: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to255 = (v: number) => Math.round((v + m) * 255);
  return `rgba(${to255(r)}, ${to255(g)}, ${to255(b)}, ${Math.round(a * 1000) / 1000})`;
}

/** Surfaces, lignes et halos : clair = désaturé et éclairci ; sombre = luminosité inversée et resserrée, désaturé. */
function surface(color: Rgba, theme: MapTheme): string {
  const [h, s, l] = toHsl(color);
  return theme === "light" ? fromHsl(h, s * 0.45, l + (1 - l) * 0.35, color.a) : fromHsl(h, s * 0.35, 0.12 + (1 - l) * 0.5, color.a);
}

/** Textes : clair = désaturé, luminosité gardée ; sombre = textes foncés rendus clairs. */
function text(color: Rgba, theme: MapTheme): string {
  const [h, s, l] = toHsl(color);
  return theme === "light" ? fromHsl(h, s * 0.45, l, color.a) : fromHsl(h, s * 0.35, 0.92 - l * 0.55, color.a);
}

/** Toute chaîne de couleur d'une valeur de style (expressions comprises) passe par `convert`. */
function mapColors(value: unknown, convert: (color: Rgba) => string): unknown {
  if (typeof value === "string") {
    const color = parseColor(value);
    return color ? convert(color) : value;
  }
  if (Array.isArray(value)) return value.map((item) => mapColors(item, convert));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapColors(item, convert)]));
  }
  return value;
}

/** Couleur de fond (sous les tuiles) pour un thème. */
export function backgroundColor(theme: MapTheme): string {
  return surface({ r: 245, g: 245, b: 242, a: 1 }, theme);
}

/** Style Plan IGN aux couleurs du thème, avec une couche de fond en dessous des couches de l'IGN. */
export function themePlanIgnStyle(style: StyleSpecification, theme: MapTheme): StyleSpecification {
  const layers = style.layers.map((layer) => {
    if (!("paint" in layer) || layer.paint === undefined) return layer;
    const paint = Object.fromEntries(
      Object.entries(layer.paint).map(([property, value]) => {
        const isText = property.startsWith("text-") && property !== "text-halo-color";
        return [property, mapColors(value, (color) => (isText ? text(color, theme) : surface(color, theme)))];
      }),
    );
    return { ...layer, paint } as typeof layer;
  });
  return {
    ...style,
    layers: [{ id: "fond-theme", type: "background", paint: { "background-color": backgroundColor(theme) } }, ...layers],
  };
}
