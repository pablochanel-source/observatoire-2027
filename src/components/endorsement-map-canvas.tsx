"use client";

// Carte MapLibre GL JS des parrainages d'un candidat (décisions de Pablo du 11/12/2026) : fond OpenFreeMap (Liberty en thème
// clair, Dark en thème sombre), contours fins des départements sans aplat, département survolé ou sélectionné légèrement teinté, une épingle par
// commune du département sélectionné (couleur de la famille du parti, nombre d'élus). Chargé sans rendu serveur
// (next/dynamic, ssr: false) : la librairie a besoin de window et de WebGL.
import "maplibre-gl/dist/maplibre-gl.css";
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type StyleSpecification,
} from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { DEPARTMENT_CONTOURS } from "@/lib/department-contours";
import type { GroupCommune } from "@/lib/endorsements";
import { NO_NUANCE_LABEL } from "@/lib/endorser-nuances";
import { OPENFREEMAP_SOURCE, type MapTheme } from "@/lib/map-sources";
import { FAMILY_STYLES } from "@/lib/political-families";
import type { PoliticalFamily } from "@/generated/prisma/enums";

// Worker de MapLibre servi par le bundler (méthode documentée pour Next.js 15 et Turbopack).
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

type Bounds = [number, number, number, number];
type DepartmentFeature = {
  type: "Feature";
  properties: { code: string; nom: string };
  geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
};
type DepartmentCollection = { type: "FeatureCollection"; features: DepartmentFeature[] };
type PinFeature = {
  type: "Feature";
  properties: { code: string; count: number; color: string };
  geometry: { type: "Point"; coordinates: [number, number] };
};

/** Zone de recentrage : France métropolitaine ou code d'un DROM ; `key` relance le recentrage sur la même zone. */
export type MapFocus = { zone: string; key: number };

export type EndorsementMapCanvasProps = {
  label: string;
  /** Présentations par groupe (infobulle de survol) */
  counts: Readonly<Record<string, number>>;
  selected: string | null;
  /** Communes du département sélectionné (épingles) */
  communes: readonly GroupCommune[];
  focus: MapFocus;
  onSelect: (group: string) => void;
  /** Sources de la carte hors fond (HTML fixe), après l'attribution OpenFreeMap des tuiles */
  attribution: string;
};

const METRO = "metro";
const numberFr = new Intl.NumberFormat("fr-FR");

/** Couleurs de nos couches selon le thème (teinte = --blue de globals.css, contours et gris = --faint / --mute). */
const OVERLAY = {
  light: { line: "#7c8190", tint: "#1f3fbf", neutral: "#7c8190", pinStroke: "#ffffff", pinText: "#ffffff" },
  dark: { line: "#8a90a0", tint: "#8197ff", neutral: "#a2a7b5", pinStroke: "#121318", pinText: "#121318" },
} as const;

function currentTheme(): MapTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function boundsOf(features: readonly DepartmentFeature[]): Bounds {
  const b: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const feature of features) {
    for (const polygon of feature.geometry.coordinates) {
      for (const [lon, lat] of polygon[0]) {
        b[0] = Math.min(b[0], lon);
        b[1] = Math.min(b[1], lat);
        b[2] = Math.max(b[2], lon);
        b[3] = Math.max(b[3], lat);
      }
    }
  }
  return b;
}

/** Famille commune à tous les élus de la commune ; null si sans nuance, nuance « Divers » ou familles différentes. */
function communeFamily(commune: GroupCommune): PoliticalFamily | null {
  const families = new Set(commune.endorsers.map((e) => e.family));
  const [only] = families;
  return families.size === 1 && only !== undefined ? only : null;
}

function pinCollection(communes: readonly GroupCommune[], theme: MapTheme) {
  const features: PinFeature[] = communes.flatMap((commune) => {
    if (commune.latitude === null || commune.longitude === null) return [];
    const family = communeFamily(commune);
    return [
      {
        type: "Feature",
        properties: {
          code: commune.inseeCode,
          count: commune.endorsers.length,
          color: family === null ? OVERLAY[theme].neutral : FAMILY_STYLES[family][theme],
        },
        geometry: { type: "Point", coordinates: [commune.longitude, commune.latitude] },
      },
    ];
  });
  return { type: "FeatureCollection" as const, features };
}

/** Police des nombres des épingles : celle de map-sources.ts, à condition que le style OpenFreeMap l'emploie (polices servies). */
function labelFont(style: StyleSpecification): string[] {
  const wanted = JSON.stringify(OPENFREEMAP_SOURCE.labelFont);
  const used = style.layers.some((layer) => layer.type === "symbol" && JSON.stringify(layer.layout?.["text-font"]) === wanted);
  if (!used) throw new Error(`Style OpenFreeMap sans la police ${OPENFREEMAP_SOURCE.labelFont.join(", ")}.`);
  return [...OPENFREEMAP_SOURCE.labelFont];
}

/** Sélection, survol et épingles de l'état courant appliqués au style chargé. */
function applyState(
  map: MapLibreMap,
  state: { selected: string | null; hover: string | null; communes: readonly GroupCommune[]; theme: MapTheme },
): void {
  const filterOn = (code: string | null) => ["==", ["get", "code"], code ?? ""] as ["==", ["get", string], string];
  map.setFilter("dep-selected", filterOn(state.selected));
  map.setFilter("dep-selected-line", filterOn(state.selected));
  map.setFilter("dep-hover", filterOn(state.hover));
  map.getSource<GeoJSONSource>("communes")?.setData(pinCollection(state.communes, state.theme));
}

function communeContent(commune: GroupCommune): HTMLElement {
  const root = document.createElement("div");
  root.className = "map-popup";
  const title = document.createElement("p");
  title.className = "map-popup-title";
  title.textContent = `${commune.name} · ${numberFr.format(commune.endorsers.length)} parrain${commune.endorsers.length > 1 ? "s" : ""}`;
  const list = document.createElement("ul");
  for (const endorser of commune.endorsers) {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = endorser.name;
    item.append(name, ` · ${endorser.role} · ${endorser.party ?? NO_NUANCE_LABEL}`);
    list.append(item);
  }
  root.append(title, list);
  return root;
}

export default function EndorsementMapCanvas({
  label,
  counts,
  selected,
  communes,
  focus,
  onSelect,
  attribution,
}: EndorsementMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const boundsRef = useRef<Map<string, Bounds>>(new Map());
  // Lu une fois à la création de la carte : texte fixe des sources.
  const attributionRef = useRef(attribution);
  // État lu par les gestionnaires d'événements et par la construction du style (changement de thème).
  // styleReady : faux entre un setStyle (chargement, changement de thème) et l'événement « style.load ».
  const live = useRef({
    counts,
    selected,
    communes,
    onSelect,
    hover: null as string | null,
    theme: "light" as MapTheme,
    styleReady: false,
  });
  live.current.counts = counts;
  live.current.selected = selected;
  live.current.communes = communes;
  live.current.onSelect = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let removeThemeListener = () => {};
    const state = live.current;

    const start = async () => {
      const response = await fetch(DEPARTMENT_CONTOURS.file);
      if (!response.ok) throw new Error(`Contours des départements : HTTP ${response.status}`);
      const departments = (await response.json()) as DepartmentCollection;
      if (disposed) return;
      for (const feature of departments.features) boundsRef.current.set(feature.properties.code, boundsOf([feature]));
      boundsRef.current.set(METRO, boundsOf(departments.features.filter((f) => !f.properties.code.startsWith("97"))));
      const names = new Map(departments.features.map((f) => [f.properties.code, f.properties.nom]));

      const media = window.matchMedia("(prefers-color-scheme: dark)");
      state.theme = currentTheme();

      const filterOn = (code: string | null) => ["==", ["get", "code"], code ?? ""] as ["==", ["get", string], string];
      const buildStyle = (next: StyleSpecification): StyleSpecification => {
        const theme = state.theme;
        const colors = OVERLAY[theme];
        return {
          ...next,
          sources: {
            ...next.sources,
            departements: { type: "geojson", data: departments },
            communes: { type: "geojson", data: pinCollection(state.communes, theme) },
          },
          layers: [
            ...next.layers,
            { id: "dep-hit", type: "fill", source: "departements", paint: { "fill-color": colors.tint, "fill-opacity": 0 } },
            {
              id: "dep-hover",
              type: "fill",
              source: "departements",
              filter: filterOn(state.hover),
              paint: { "fill-color": colors.tint, "fill-opacity": theme === "light" ? 0.06 : 0.1 },
            },
            {
              id: "dep-selected",
              type: "fill",
              source: "departements",
              filter: filterOn(state.selected),
              paint: { "fill-color": colors.tint, "fill-opacity": theme === "light" ? 0.09 : 0.14 },
            },
            {
              id: "dep-line",
              type: "line",
              source: "departements",
              paint: {
                "line-color": colors.line,
                "line-opacity": 0.75,
                "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.5, 9, 1.2],
              },
            },
            {
              id: "dep-selected-line",
              type: "line",
              source: "departements",
              filter: filterOn(state.selected),
              paint: { "line-color": colors.tint, "line-width": 1.5 },
            },
            {
              id: "pins",
              type: "circle",
              source: "communes",
              paint: {
                "circle-color": ["get", "color"],
                "circle-radius": ["interpolate", ["linear"], ["get", "count"], 1, 6, 2, 8, 10, 12],
                "circle-stroke-color": colors.pinStroke,
                "circle-stroke-width": 1.5,
              },
            },
            {
              id: "pin-count",
              type: "symbol",
              source: "communes",
              filter: [">", ["get", "count"], 1],
              layout: {
                "text-field": ["to-string", ["get", "count"]],
                "text-font": labelFont(next),
                "text-size": 11,
                "text-allow-overlap": true,
                "text-ignore-placement": true,
              },
              paint: { "text-color": colors.pinText },
            },
          ],
        };
      };

      const map = new MapLibreMap({
        container,
        style: OPENFREEMAP_SOURCE.styleUrls[state.theme],
        transformStyle: (_previous, next) => buildStyle(next),
        bounds: boundsRef.current.get(METRO) as LngLatBoundsLike,
        fitBoundsOptions: { padding: 16 },
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      });
      mapRef.current = map;
      // Style prêt : on réapplique l'état courant, qui a pu changer depuis la construction du style.
      map.on("style.load", () => {
        state.styleReady = true;
        applyState(map, state);
      });
      map.touchZoomRotate.disableRotation();
      map.keyboard.disableRotation();
      map.addControl(new NavigationControl({ showCompass: false }), "top-right");
      // Attribution compacte (bouton « i ») : OpenFreeMap / OpenMapTiles / OpenStreetMap, lue par MapLibre dans la description
      // des tuiles (map-sources.ts), puis sources IGN. Ouverte au chargement, repliée par MapLibre au premier déplacement de la
      // carte : cas admis par les règles d'attribution d'OpenStreetMap (OSMF, « Attribution Guidelines », cartes interactives).
      map.addControl(new AttributionControl({ compact: true, customAttribution: attributionRef.current }), "bottom-right");

      const tooltip = new Popup({ closeButton: false, closeOnClick: false, className: "map-tooltip", offset: 12 });
      const details = new Popup({ closeButton: true, closeOnClick: true, maxWidth: "320px", offset: 10 });

      map.on("mousemove", "dep-hit", (event) => {
        const code = event.features?.[0]?.properties.code;
        if (typeof code !== "string") return;
        if (state.hover !== code) {
          state.hover = code;
          // Pendant le rechargement du style (changement de thème), le filtre est repris de state.hover par buildStyle.
          if (state.styleReady) map.setFilter("dep-hover", filterOn(code));
        }
        const count = state.counts[code] ?? 0;
        tooltip
          .setLngLat(event.lngLat)
          .setText(`${names.get(code) ?? code} : ${numberFr.format(count)} présentation${count > 1 ? "s" : ""}`)
          .addTo(map);
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "dep-hit", () => {
        state.hover = null;
        if (state.styleReady) map.setFilter("dep-hover", filterOn(null));
        tooltip.remove();
        map.getCanvas().style.cursor = "";
      });
      map.on("click", (event) => {
        const pin = map.queryRenderedFeatures(event.point, { layers: ["pins"] })[0];
        const pinCode = pin?.properties.code;
        if (typeof pinCode === "string") {
          const commune = state.communes.find((c) => c.inseeCode === pinCode);
          if (commune && commune.latitude !== null && commune.longitude !== null) {
            details.setLngLat([commune.longitude, commune.latitude]).setDOMContent(communeContent(commune)).addTo(map);
          }
          return;
        }
        const code = map.queryRenderedFeatures(event.point, { layers: ["dep-hit"] })[0]?.properties.code;
        if (typeof code === "string") state.onSelect(code);
      });

      const onThemeChange = () => {
        state.theme = currentTheme();
        state.styleReady = false;
        map.setStyle(OPENFREEMAP_SOURCE.styleUrls[state.theme], { transformStyle: (_previous, next) => buildStyle(next), diff: false });
      };
      media.addEventListener("change", onThemeChange);
      removeThemeListener = () => media.removeEventListener("change", onThemeChange);
    };
    start().catch((error: unknown) => {
      console.error(error);
      if (!disposed) setFailure(error instanceof Error ? error.message : String(error));
    });

    return () => {
      disposed = true;
      removeThemeListener();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Département sélectionné : teinte, contour et zoom.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = selected === null ? undefined : boundsRef.current.get(selected);
    if (bounds) map.fitBounds(bounds, { padding: 32, maxZoom: 10 });
    if (live.current.styleReady) applyState(map, live.current);
  }, [selected]);

  // Épingles du département sélectionné.
  useEffect(() => {
    const map = mapRef.current;
    if (map && live.current.styleReady) applyState(map, live.current);
  }, [communes]);

  // Recentrage par les boutons (France métropolitaine, DROM).
  useEffect(() => {
    const bounds = boundsRef.current.get(focus.zone);
    if (mapRef.current && bounds) mapRef.current.fitBounds(bounds, { padding: 16 });
  }, [focus]);

  return failure === null ? (
    <div ref={containerRef} role="region" aria-label={label} className="h-full w-full" />
  ) : (
    <p role="alert" className="p-4 text-sm text-mute">
      La carte n&apos;a pas pu être chargée ({failure}). Les départements restent accessibles par la liste.
    </p>
  );
}
