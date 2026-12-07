import { Map } from "react-map-gl/maplibre";
import DeckGL, { GeoJsonLayer, ScatterplotLayer, type MapViewState } from "deck.gl";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type FetchHousesFilters, type House } from "@/client/api";
import { useAsync } from "react-use";
import { ofetch } from "ofetch";
import type { Feature, Geometry, MultiPolygon, Polygon } from "geojson";
import { LuMapPinCheckInside, LuMapPinXInside } from "react-icons/lu";
import { booleanPointInPolygon, point } from "@turf/turf";
import maplibregl from "maplibre-gl";
import { BiCollapse, BiExpand } from "react-icons/bi";

const mapStyle = "https://map.divar.ir/back/style/prod/style-dark-view-port-v1.0.0-5be472d4.json";

export type HousesMapConfig = {
  colors: 'totalPrice' | 'unitPrice'
}

// eslint-disable-next-line react-refresh/only-export-components
export const gradientStops: { t: number; color: [number, number, number]; title: string }[] = [
  { t: 0.0, color: [255, 255, 255], title: "۰ تا ۱۵٪ (خیلی ارزان)" },
  { t: 0.15, color: [200, 255, 200], title: "۱۵ تا ۲۰٪" },
  { t: 0.2, color: [120, 220, 120], title: "۲۰ تا ۳۵٪" },
  { t: 0.35, color: [0, 180, 0], title: "۳۵ تا ۵۰٪" },
  { t: 0.5, color: [255, 255, 100], title: "۵۰ تا ۶۵٪" },
  { t: 0.65, color: [255, 180, 0], title: "۶۵ تا ۷۵٪" },
  { t: 0.75, color: [255, 90, 0], title: "۷۵ تا ۸۸٪" },
  { t: 0.88, color: [255, 0, 0], title: "۸۸ تا ۱۰۰٪ (خیلی گران)" },
  { t: 1.0, color: [110, 0, 0], title: "بالاترین ۱ تا ۲٪ (بسیار لوکس)" },
];

const faNumber = new Intl.NumberFormat("fa-IR");

const getPrice = (d: House, c?: HousesMapConfig['colors']) => c === 'totalPrice' ? (d.price ?? 0) * (d.size ?? 0) : (d.price ?? 0);

/** Interpolates the price gradient. Runs once per house instead of once per frame. */
const colorAt = (t: number): [number, number, number] => {
  if (!Number.isFinite(t)) return gradientStops[gradientStops.length - 1].color;
  for (let i = 0; i < gradientStops.length - 1; i++) {
    const curr = gradientStops[i];
    const next = gradientStops[i + 1];
    if (t >= curr.t && t <= next.t) {
      const localT = (t - curr.t) / (next.t - curr.t);
      return [
        Math.round(curr.color[0] + (next.color[0] - curr.color[0]) * localT),
        Math.round(curr.color[1] + (next.color[1] - curr.color[1]) * localT),
        Math.round(curr.color[2] + (next.color[2] - curr.color[2]) * localT),
      ];
    }
  }
  return gradientStops[gradientStops.length - 1].color;
};

type Bounds = { minLng: number; minLat: number; maxLng: number; maxLat: number };
type District = { feature: Feature<Polygon | MultiPolygon> } & Bounds;

/** Cheap bounding box of a (multi)polygon, used to skip turf's point-in-polygon for most districts. */
const boundsOf = (coordinates: unknown): Bounds => {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const walk = (coords: unknown) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number") {
      const [lng, lat] = coords as [number, number];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      return;
    }
    for (const child of coords) walk(child);
  };

  walk(coordinates);
  return { minLng, minLat, maxLng, maxLat };
};

const POINT_RADIUS = 4.5;
const POINT_RADIUS_DIMMED = 2.5;

export function HousesMap({
  houses,
  children,
  polygon,
  onHighlightChange,
  locked = false,
  config,
}: {
  houses: House[];
  children?: ReactNode;
  polygon?: FetchHousesFilters["polygon"];
  onHighlightChange?: (geometry: FetchHousesFilters["polygon"] | undefined) => void;
  locked?: boolean;
  config?: HousesMapConfig,
}) {
  const [hovered, setHovered] = useState<House | null>(null);
  const [dimmHovered, setDimmHovered] = useState<boolean>(false);
  const [dimmed, setDimmed] = useState(false);

  const geoData = useAsync(() =>
    ofetch<GeoJSON.FeatureCollection>("/geoBoundaries-IRN-ADM4_simplified.geojson", {
      responseType: "json",
    })
  );

  // Prices, colours and the centroid are computed once per data/config change.
  const { data, colors, latitude, longitude } = useMemo(() => {
    const data = houses.filter(
      (x) =>
        typeof x.price === "number" &&
        x.location !== null &&
        typeof x.location.lat === "number" &&
        typeof x.location.lng === "number"
    );

    const prices = new Float64Array(data.length);
    let latSum = 0;
    let lngSum = 0;

    for (let i = 0; i < data.length; i++) {
      const house = data[i];
      prices[i] = getPrice(house, config?.colors);
      latSum += house.location!.lat;
      lngSum += house.location!.lng;
    }

    const sorted = prices.slice().sort();
    const min = data.length ? sorted[Math.floor((sorted.length - 1) * gradientStops[1].t)] : 0;
    const max = data.length ? sorted[Math.floor((sorted.length - 1) * gradientStops[gradientStops.length - 2].t)] : 0;
    const span = max - min || 1;

    const colors = new Array<[number, number, number]>(data.length);
    for (let i = 0; i < data.length; i++) {
      const t = (Math.max(min, Math.min(prices[i], max)) - min) / span;
      colors[i] = colorAt(t);
    }

    return {
      data,
      colors,
      latitude: data.length ? latSum / data.length : undefined,
      longitude: data.length ? lngSum / data.length : undefined,
    };
  }, [config?.colors, houses]);

  const [viewState, setViewState] = useState<MapViewState>({
    latitude: 35.7129,
    longitude: 51.3847,
    zoom: 10,
  });

  // Re-centre only on the first batch of results: re-centring on every crawl
  // progress tick made the map jump around (and fought with user panning).
  const hasCentered = useRef(false);
  useEffect(() => {
    if (!data.length) {
      hasCentered.current = false;
      return;
    }
    if (hasCentered.current) return;
    hasCentered.current = true;
    if (latitude && longitude && !isNaN(latitude) && !isNaN(longitude)) {
      setViewState((p) => ({ ...p, latitude, longitude }));
    }
  }, [data.length, latitude, longitude]);

  // Districts with pre-computed bounds: a point-in-polygon test only runs for the
  // (usually one) district whose bounding box contains the map centre.
  const districts = useMemo<District[]>(() => {
    if (!geoData.value) return [];
    const output: District[] = [];
    for (const feature of geoData.value.features) {
      const geometry = feature.geometry as Geometry | null;
      if (!geometry || (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")) continue;
      output.push({
        feature: feature as Feature<Polygon | MultiPolygon>,
        ...boundsOf(geometry.coordinates),
      });
    }
    return output;
  }, [geoData.value]);

  const [highlightedPolygon, setHighlightedPolygon] = useState<Feature<Geometry> | undefined>();

  const { latitude: viewLatitude, longitude: viewLongitude } = viewState;

  useEffect(() => {
    if (locked || polygon || !districts.length) return;

    const timer = setTimeout(() => {
      const lat = viewLatitude;
      const lng = viewLongitude;
      const centerPoint = point([lng, lat]);
      const match = districts.find(
        (d) =>
          lng >= d.minLng &&
          lng <= d.maxLng &&
          lat >= d.minLat &&
          lat <= d.maxLat &&
          booleanPointInPolygon(centerPoint, d.feature)
      );

      setHighlightedPolygon((prev) => (prev === match?.feature ? prev : match?.feature));
      onHighlightChange?.(match ? (match.feature.geometry as never) : undefined);
    }, 120);

    return () => clearTimeout(timer);
  }, [districts, locked, onHighlightChange, polygon, viewLatitude, viewLongitude]);

  const handleHover = useCallback(({ object }: { object?: unknown }) => {
    const next = (object as House) ?? null;
    setHovered((prev) => (prev === next ? prev : next));
  }, []);

  const handleClick = useCallback(
    ({ object }: { object?: unknown }) => {
      if (dimmHovered || !object) return;
      window.open(`https://divar.ir/v/${(object as House).token}`, "_blank");
    },
    [dimmHovered]
  );

  const handleViewStateChange = useCallback(({ viewState }: { viewState: unknown }) => {
    setViewState(viewState as MapViewState);
  }, []);

  // One point per listing: constant pixel size, so every house reads as a dot
  // instead of a fuzzy heat bubble. Layers are memoised, so hovering / panning
  // never rebuilds the GPU attributes.
  const housesLayer = useMemo(
    () =>
      new ScatterplotLayer<House>({
        id: "house-points",
        data,
        getPosition: (d: House) => [d.location?.lng ?? 0, d.location?.lat ?? 0],
        getRadius: dimmed ? POINT_RADIUS_DIMMED : POINT_RADIUS,
        radiusUnits: "pixels",
        radiusMinPixels: 1,
        getFillColor: (_: House, { index }: { index: number }) => colors[index] as [number, number, number],
        getLineColor: [8, 8, 8, 200],
        getLineWidth: 1,
        lineWidthUnits: "pixels",
        lineWidthMinPixels: 0.5,
        stroked: true,
        opacity: dimmed ? 0.25 : 1,
        pickable: !dimmHovered,
        onHover: handleHover,
        onClick: handleClick,
        updateTriggers: {
          getFillColor: colors,
          getRadius: dimmed,
        },
      }),
    [colors, data, dimmed, dimmHovered, handleClick, handleHover]
  );

  const hoverLayer = useMemo(
    () =>
      new GeoJsonLayer({
        id: "highlighted-feature",
        data: !polygon && !locked ? highlightedPolygon : undefined,
        stroked: false,
        filled: true,
        getFillColor: [96, 93, 255, 90],
        pickable: false,
      }),
    [highlightedPolygon, locked, polygon]
  );

  return (
    <DeckGL
      viewState={viewState}
      controller={true}
      onViewStateChange={handleViewStateChange}
      layers={[housesLayer, hoverLayer]}
    >
      <Map
        mapStyle={mapStyle}
        attributionControl={false}
        mapLib={maplibregl}
        localIdeographFontFamily="'Vazirmatn', 'Tahoma', 'Arial', sans-serif"
        RTLTextPlugin="https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js"
        onLoad={() => {
          // Enable RTL text plugin
          if (!maplibregl.getRTLTextPluginStatus()) {
            maplibregl.setRTLTextPlugin(
              'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js',
              true,
            );
          }
        }}
      />
      {!locked && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-10">
          { highlightedPolygon ? <LuMapPinCheckInside className="size-10 fill-primary" /> : <LuMapPinXInside className="size-10 fill-primary" /> }
        </div>
      )}
      {hovered && (
        <div
          dir="rtl"
          className="absolute top-2 left-2 z-10 pointer-events-none rounded-xl border border-white/10 bg-black/45 px-3 py-2 shadow-lg backdrop-blur-md"
        >
          <div className="flex items-baseline gap-1 text-white">
            <span className="text-base font-bold">{ faNumber.format(Math.ceil(hovered.price * hovered.size)) }</span>
            <span className="text-[11px] opacity-70">تومان</span>
          </div>
          <div className="mt-0.5 text-[11px] text-white/60">
            هر متر { faNumber.format(hovered.price) } تومان • { faNumber.format(hovered.size) } متر
          </div>
        </div>
      )}
      {data.length > 0 && (
        <button
          onClick={() => {
            setDimmed((p) => !p);
            setHovered(null);
          }}
          onPointerEnter={() => setDimmHovered(true)}
          onPointerLeave={() => setDimmHovered(false)}
          title={dimmed ? "نمایش املاک" : "پنهان کردن املاک"}
          className="absolute top-2 right-2 z-20 btn btn-md btn-square btn-soft backdrop-blur-sm"
        >
          {dimmed ? <BiExpand className="size-5" /> : <BiCollapse className="size-5" />}
        </button>
      )}
      {children}
    </DeckGL>
  );
}
