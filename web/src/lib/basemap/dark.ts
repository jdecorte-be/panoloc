import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

import basicStyle from "@/lib/basemap/basic-style.json";

/**
 * MapTiler Basic in the dark: the same layers, filters and widths, only the colors
 * changed, layer by layer. The roads stay lighter than the ground, as in the light
 * design; the markers (white discs) and the green of the selection stand out on it.
 */

const GROUND = "#1c1d20";
const BLOCK = "#212226";
const GREEN = "#1f2621";
const WATER = "#151c24";
const BUILDING = "#2a2b30";
const MINOR = "#303237";
const MAJOR = "#3d4046";
const MOTORWAY = "#4a4e55";
const RAIL = "#36383d";
const BORDER = "#55585f";

// layer id -> its fill, line or background color
const COLORS: Record<string, string> = {
  background: GROUND,
  "landuse-residential": BLOCK,
  landcover_grass: GREEN,
  landcover_wood: GREEN,
  water: WATER,
  water_intermittent: WATER,
  "landcover-ice-shelf": GROUND,
  "landcover-glacier": BLOCK,
  landcover_sand: "#26251f",
  landuse: BLOCK,
  landuse_overlay_national_park: GREEN,
  "waterway-tunnel": WATER,
  waterway: WATER,
  waterway_intermittent: WATER,
  tunnel_railway_transit: RAIL,
  building: BUILDING,
  road_area_pier: GROUND,
  road_pier: GROUND,
  road_bridge_area: GROUND,
  road_path: MINOR,
  road_minor: MINOR,
  tunnel_minor: MINOR,
  tunnel_major: MAJOR,
  "aeroway-area": BUILDING,
  "aeroway-taxiway": MAJOR,
  "aeroway-runway": MAJOR,
  road_trunk_primary: MOTORWAY,
  road_secondary_tertiary: MAJOR,
  road_major_motorway: MOTORWAY,
  "railway-transit": RAIL,
  railway: RAIL,
  "waterway-bridge-case": GROUND,
  "waterway-bridge": WATER,
  "bridge_minor case": GROUND,
  "bridge_major case": GROUND,
  bridge_minor: MINOR,
  bridge_major: MOTORWAY,
  admin_sub: BORDER,
  admin_country_z0: BORDER,
  "admin_country_z0-4": BORDER,
  "admin_country_z5-": BORDER,
};

// layer id -> its text color; the halo is the ground
const TEXT: Record<string, string> = {
  housenumber: "#5c5f66",
  poi_label: "#8b8e95",
  "airport-label": "#8b8e95",
  road_major_label: "#b4b7bd",
  place_label_other: "#b4b7bd",
  place_label_city: "#e4e5e8",
  "country_label-other": "#c9cbd0",
  country_label: "#c9cbd0",
};

function darken(layer: LayerSpecification): LayerSpecification {
  if (!("paint" in layer) || !layer.paint) return layer;
  const paint: Record<string, unknown> = { ...layer.paint };
  const color = COLORS[layer.id];
  for (const key of Object.keys(paint)) {
    if (key === "text-color") paint[key] = TEXT[layer.id] ?? "#8b8e95";
    else if (key === "text-halo-color") paint[key] = GROUND;
    else if (key === "fill-outline-color") paint[key] = color ?? BUILDING;
    else if (key.endsWith("-color") && color) paint[key] = color;
  }
  return { ...layer, paint } as LayerSpecification;
}

const basic = basicStyle as StyleSpecification;

export const DARK_BASEMAP: StyleSpecification = {
  ...basic,
  layers: basic.layers.map(darken),
};
