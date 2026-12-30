import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { Crosshair, Minus, Newspaper, Plus, RotateCcw, Search, Swords, X } from 'lucide-react';
import type { CountryState, GameState, IdeologyId, MapFxEvent, MapMode } from '../types/game';
import { formatMoney, formatPopulation, getRelationLabel } from '../utils/format';
import { getSatelliteMapTextures } from '../utils/satelliteMapTexture';

interface WorldMapProps {
  state: GameState;
  mapMode: MapMode;
  onChangeMapMode: (mode: MapMode) => void;
  selectedCountryId: string | null;
  onSelectCountry: (id: string) => void;
  onWarOperation?: (enemyId: string, op: 'offensive' | 'airstrike' | 'nuke' | 'peace') => void;
  fxEvents: MapFxEvent[];
}

interface CountryFeature {
  key: string;
  path: string;
  centroid: [number, number];
  area: number;
}

const VIEW_W = 1000;
const VIEW_H = 520;

const IDEOLOGY_COLORS: Record<IdeologyId, string> = {
  democracy: '#2563EB',
  liberalism: '#0EA5E9',
  conservatism: '#7C3AED',
  social_democracy: '#10B981',
  authoritarian: '#B91C1C',
  nationalism: '#D97706',
};

const REGION_CENTERS: { id: string; label: string; cx: number; cy: number; scale: number }[] = [
  { id: 'world', label: 'Świat', cx: 500, cy: 260, scale: 1 },
  { id: 'europe', label: 'Europa', cx: 525, cy: 132, scale: 3.1 },
  { id: 'americas', label: 'Ameryki', cx: 255, cy: 245, scale: 1.85 },
  { id: 'asia', label: 'Azja', cx: 745, cy: 195, scale: 2.2 },
  { id: 'mena', label: 'Bliski Wschód', cx: 590, cy: 215, scale: 3.2 },
  { id: 'africa', label: 'Afryka', cx: 540, cy: 310, scale: 2.35 },
];

const SEA_LABELS: { label: string; lon: number; lat: number; rotate?: number; minScale?: number; maxScale?: number; size?: number }[] = [
  { label: 'OCEAN ATLANTYCKI', lon: -36, lat: 34, rotate: -18, maxScale: 4.5, size: 11 },
  { label: 'OCEAN SPOKOJNY', lon: -146, lat: 12, rotate: -8, maxScale: 4.0, size: 12 },
  { label: 'OCEAN INDYJSKI', lon: 78, lat: -16, rotate: 0, maxScale: 4.5, size: 11 },
  { label: 'MORZE NORWESKIE', lon: 2, lat: 67.5, rotate: -26, minScale: 1.6, size: 5.2 },
  { label: 'MORZE PÓŁNOCNE', lon: 3.6, lat: 56.5, rotate: 24, minScale: 1.8, size: 4.1 },
  { label: 'MORZE BAŁTYCKIE', lon: 19.6, lat: 57.5, rotate: -62, minScale: 2.1, size: 2.9 },
  { label: 'MORZE CELTYCKIE', lon: -11.8, lat: 50.2, rotate: 0, minScale: 2.0, size: 3.8 },
  { label: 'MORZE ŚRÓDZIEMNE', lon: 18.5, lat: 35.6, rotate: -2, minScale: 1.4, size: 4.6 },
  { label: 'MORZE CZARNE', lon: 34.4, lat: 43.3, rotate: 0, minScale: 1.9, size: 3.1 },
  { label: 'MORZE KASPIJSKIE', lon: 50.6, lat: 42.2, rotate: 68, minScale: 2.1, size: 2.6 },
  { label: 'MORZE CZERWONE', lon: 38.6, lat: 20.5, rotate: 62, minScale: 1.7, size: 3.5 },
  { label: 'ZATOKA MEKSYKAŃSKA', lon: -90.5, lat: 25.0, rotate: 0, minScale: 1.3, size: 4.4 },
];

export const WorldMap: React.FC<WorldMapProps> = ({
  state,
  mapMode,
  onChangeMapMode,
  selectedCountryId,
  onSelectCountry,
  onWarOperation,
  fxEvents,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const animRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ cx: number; cy: number; tx: number; ty: number; moved: boolean }>({
    cx: 0,
    cy: 0,
    tx: 0,
    ty: 0,
    moved: false,
  });
  const [hovered, setHovered] = useState<{ id: string; x: number; y: number } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [headlinesOpen, setHeadlinesOpen] = useState(false);

  // Build projected country SVG paths, ocean sphere, graticule, sea labels & satellite textures once
  const { features, allLandPath, graticulePath, spherePath, projectedSeas, textures } = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const geo = feature(topo, topo.objects.countries);

    const projection = geoNaturalEarth1().fitExtent(
      [
        [18, 16],
        [VIEW_W - 18, VIEW_H - 16],
      ],
      {
        type: 'FeatureCollection',
        features: geo.features.filter((f) => String(f.id) !== '010'),
      }
    );

    const pathGen = geoPath(projection);
    const list: CountryFeature[] = [];

    for (const f of geo.features) {
      if (String(f.id) === '010') continue;
      const key = f.id ? String(f.id) : f.properties?.name || '';
      const d = pathGen(f);
      if (!d || !key) continue;
      const c = pathGen.centroid(f);
      const area = pathGen.area(f);
      list.push({
        key,
        path: d,
        centroid: [Number.isFinite(c[0]) ? c[0] : 0, Number.isFinite(c[1]) ? c[1] : 0],
        area: Number.isFinite(area) ? area : 0,
      });
    }

    const landPath = list.map((item) => item.path).join(' ');
    const sPath = pathGen({ type: 'Sphere' }) || '';

    const seas = SEA_LABELS.map((s) => {
      const pt = projection([s.lon, s.lat]);
      if (!pt) return null;
      return { ...s, x: pt[0], y: pt[1] };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    const baked =
      typeof document !== 'undefined'
        ? getSatelliteMapTextures({
            width: VIEW_W,
            height: VIEW_H,
            projection,
            landPath,
            spherePath: sPath,
          })
        : { oceanUrl: '', landUrl: '' };

    return {
      features: list,
      allLandPath: landPath,
      graticulePath: pathGen(geoGraticule10()) || '',
      spherePath: sPath,
      projectedSeas: seas,
      textures: baked,
    };
  }, []);

  const centroidById = useMemo(() => {
    const map: Record<string, [number, number]> = {};
    for (const f of features) map[f.key] = f.centroid;
    return map;
  }, [features]);

  const player = state.countries[state.playerCountryId];
  const playerCentroid = centroidById[state.playerCountryId];
  const didAutoFocusRef = useRef(false);

  // Start zoomed cleanly into the player's region (like WN2 opening on Europe!)
  useEffect(() => {
    if (didAutoFocusRef.current || !playerCentroid) return;
    didAutoFocusRef.current = true;
    const isEurope = player?.region === 'Europa';
    const startScale = isEurope ? 2.85 : 1.9;
    const tx = VIEW_W / 2 - playerCentroid[0] * startScale;
    const ty = VIEW_H / 2 - playerCentroid[1] * startScale;
    const minX = VIEW_W - VIEW_W * startScale;
    const minY = VIEW_H - VIEW_H * startScale;
    setTransform({
      x: Math.min(0, Math.max(minX, tx)),
      y: Math.min(0, Math.max(minY, ty)),
      scale: startScale,
    });
  }, [playerCentroid, player?.region]);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; midX: number; midY: number; scale: number; tx: number; ty: number } | null>(null);
  const wasPinchingRef = useRef(false);

  const MAX_ZOOM = 9.5;

  const clampTransform = (x: number, y: number, scale: number) => {
    const s = Math.max(1, Math.min(MAX_ZOOM, scale));
    const minX = VIEW_W - VIEW_W * s;
    const minY = VIEW_H - VIEW_H * s;
    return {
      x: Math.min(0, Math.max(minX, x)),
      y: Math.min(0, Math.max(minY, y)),
      scale: s,
    };
  };

  // Smooth cubic-out camera animation helper
  const animateTo = (targetX: number, targetY: number, targetScale: number, duration = 420) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const start = transformRef.current;
    const end = clampTransform(targetX, targetY, targetScale);
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      setTransform({
        x: start.x + (end.x - start.x) * ease,
        y: start.y + (end.y - start.y) * ease,
        scale: start.scale + (end.scale - start.scale) * ease,
      });
      if (p < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        animRef.current = null;
      }
    };
    animRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 40);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const focusPoint = (cx: number, cy: number, scale: number) => {
    if (scale === 1) {
      animateTo(0, 0, 1);
      return;
    }
    const tx = VIEW_W / 2 - cx * scale;
    const ty = VIEW_H / 2 - cy * scale;
    animateTo(tx, ty, scale);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(state.countries)
      .filter((c) => c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q))
      .sort((a, b) => b.gdp - a.gdp)
      .slice(0, 6);
  }, [searchQuery, state.countries]);

  const jumpToCountry = (id: string) => {
    const c = centroidById[id];
    if (c) focusPoint(c[0], c[1], 3.4);
    onSelectCountry(id);
    setSearchOpen(false);
    setSearchQuery('');
  };

  const getFillColor = (c: CountryState | undefined): { fill: string; opacity: number } => {
    if (!c) return { fill: 'transparent', opacity: 0 };

    const owner = state.countries[c.ownerId] ?? c;
    const isPlayerOwned = c.ownerId === state.playerCountryId;

    if (mapMode === 'diplomacy') {
      if (isPlayerOwned) return { fill: '#2563EB', opacity: 0.45 };
      if (c.atWarWithPlayer) return { fill: '#DC2626', opacity: 0.56 };
      if (c.treaties.includes('alliance')) return { fill: '#10B981', opacity: 0.48 };
      if (c.treaties.includes('free_trade')) return { fill: '#06B6D4', opacity: 0.45 };
      if (c.treaties.includes('trade')) return { fill: '#0EA5E9', opacity: 0.36 };
      if (c.sanctionedByPlayer) return { fill: '#D97706', opacity: 0.48 };
      if (c.relation >= 25) return { fill: '#3B82F6', opacity: 0.28 };
      if (c.relation >= -20) return { fill: '#0F172A', opacity: 0.14 };
      return { fill: '#991B1B', opacity: 0.46 };
    }

    if (mapMode === 'military') {
      const m = owner.militaryPower;
      if (m >= 220) return { fill: '#B91C1C', opacity: 0.56 };
      if (m >= 120) return { fill: '#EA580C', opacity: 0.48 };
      if (m >= 65) return { fill: '#D97706', opacity: 0.42 };
      if (m >= 30) return { fill: '#38BDF8', opacity: 0.32 };
      return { fill: '#0F172A', opacity: 0.22 };
    }

    if (mapMode === 'economy') {
      const g = owner.gdp;
      if (g >= 4000) return { fill: '#059669', opacity: 0.54 };
      if (g >= 1200) return { fill: '#0D9488', opacity: 0.46 };
      if (g >= 350) return { fill: '#2563EB', opacity: 0.38 };
      if (g >= 80) return { fill: '#3B82F6', opacity: 0.22 };
      return { fill: '#0F172A', opacity: 0.22 };
    }

    if (mapMode === 'stability') {
      const st = isPlayerOwned ? state.stability : owner.stability;
      if (st >= 75) return { fill: '#10B981', opacity: 0.45 };
      if (st >= 58) return { fill: '#0EA5E9', opacity: 0.36 };
      if (st >= 42) return { fill: '#D97706', opacity: 0.44 };
      return { fill: '#DC2626', opacity: 0.56 };
    }

    if (mapMode === 'ideology') {
      return { fill: IDEOLOGY_COLORS[owner.ideology] ?? '#334155', opacity: 0.48 };
    }

    // Political mode: let vivid real satellite terrain shine through!
    if (isPlayerOwned) return { fill: '#2563EB', opacity: 0.24 };
    if (c.atWarWithPlayer) return { fill: '#DC2626', opacity: 0.36 };
    if (selectedCountryId === c.id) return { fill: '#FACC15', opacity: 0.16 };
    return { fill: '#FFFFFF', opacity: 0.01 };
  };

  // Non-passive wheel, touch, and Safari gesture listeners so pinch ONLY zooms the map, NEVER the webpage
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((e.clientX - rect.left) / rect.width) * VIEW_W;
      const py = ((e.clientY - rect.top) / rect.height) * VIEW_H;

      const t = transformRef.current;
      // Trackpad pinch sets ctrlKey=true with smaller smooth deltaY
      const zoomIntensity = e.ctrlKey ? 0.012 : 0.0024;
      const factor = Math.exp(-e.deltaY * zoomIntensity);
      const nextScale = Math.max(1, Math.min(MAX_ZOOM, t.scale * factor));
      const worldX = (px - t.x) / t.scale;
      const worldY = (py - t.y) / t.scale;
      setTransform(clampTransform(px - worldX * nextScale, py - worldY * nextScale, nextScale));
    };

    const preventTouchDefault = (e: TouchEvent) => {
      // Lock all pinch/pan touch gestures to the map surface
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    svg.addEventListener('wheel', onWheelNative, { passive: false });
    svg.addEventListener('touchstart', preventTouchDefault, { passive: false });
    svg.addEventListener('touchmove', preventTouchDefault, { passive: false });
    svg.addEventListener('gesturestart', preventGesture, { passive: false } as AddEventListenerOptions);
    svg.addEventListener('gesturechange', preventGesture, { passive: false } as AddEventListenerOptions);
    svg.addEventListener('gestureend', preventGesture, { passive: false } as AddEventListenerOptions);

    return () => {
      svg.removeEventListener('wheel', onWheelNative);
      svg.removeEventListener('touchstart', preventTouchDefault);
      svg.removeEventListener('touchmove', preventTouchDefault);
      svg.removeEventListener('gesturestart', preventGesture);
      svg.removeEventListener('gesturechange', preventGesture);
      svg.removeEventListener('gestureend', preventGesture);
    };
  }, []);

  const toViewPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: VIEW_W / 2, y: VIEW_H / 2 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      // Begin true 2-finger pinch-to-zoom & pan!
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if capture unsupported
      }
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mid = toViewPoint((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      const t = transformRef.current;
      pinchRef.current = {
        dist: Math.max(10, dist),
        midX: mid.x,
        midY: mid.y,
        scale: t.scale,
        tx: t.x,
        ty: t.y,
      };
      wasPinchingRef.current = true;
      dragStartRef.current.moved = true;
      setDragging(true);
      setHovered(null);
      return;
    }

    if (pointersRef.current.size === 1) {
      wasPinchingRef.current = false;
      setDragging(true);
      dragStartRef.current = {
        cx: e.clientX,
        cy: e.clientY,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
        moved: false,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (hovered && svg && e.pointerType === 'mouse' && pointersRef.current.size === 0) {
      const rect = svg.getBoundingClientRect();
      setHovered((prev) =>
        prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top } : null
      );
    }

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const mid = toViewPoint((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      const ratio = dist / pinchRef.current.dist;
      const nextScale = Math.max(1, Math.min(MAX_ZOOM, pinchRef.current.scale * ratio));

      // Anchor zoom to the exact midpoint between the user's two fingers
      const worldX = (pinchRef.current.midX - pinchRef.current.tx) / pinchRef.current.scale;
      const worldY = (pinchRef.current.midY - pinchRef.current.ty) / pinchRef.current.scale;
      setTransform(clampTransform(mid.x - worldX * nextScale, mid.y - worldY * nextScale, nextScale));
      return;
    }

    if (!dragging || !svg || wasPinchingRef.current) return;
    const rect = svg.getBoundingClientRect();
    const dxPx = e.clientX - dragStartRef.current.cx;
    const dyPx = e.clientY - dragStartRef.current.cy;
    if (!dragStartRef.current.moved && Math.hypot(dxPx, dyPx) > 6) {
      dragStartRef.current.moved = true;
      setHovered(null);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!dragStartRef.current.moved) return;
    const dx = (dxPx / Math.max(1, rect.width)) * VIEW_W;
    const dy = (dyPx / Math.max(1, rect.height)) * VIEW_H;
    setTransform(
      clampTransform(dragStartRef.current.tx + dx, dragStartRef.current.ty + dy, transformRef.current.scale)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setDragging(false);
    } else if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      dragStartRef.current = {
        cx: remaining.x,
        cy: remaining.y,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
        moved: true,
      };
    }
  };

  const zoomBy = (factor: number) => {
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const t = transformRef.current;
    const nextScale = Math.max(1, Math.min(MAX_ZOOM, t.scale * factor));
    const wx = (cx - t.x) / t.scale;
    const wy = (cy - t.y) / t.scale;
    animateTo(cx - wx * nextScale, cy - wy * nextScale, nextScale, 260);
  };

  const hoveredCountry = hovered ? state.countries[hovered.id] : null;
  const hoveredOwner = hoveredCountry ? state.countries[hoveredCountry.ownerId] : null;

  const warTargets = state.wars
    .map((w) => ({ id: w.enemyId, c: centroidById[w.enemyId] }))
    .filter((x) => x.c && playerCentroid);

  const allies = Object.values(state.countries)
    .filter((c) => c.ownerId === c.id && c.id !== state.playerCountryId && c.treaties.includes('alliance'))
    .slice(0, 10)
    .map((c) => ({ id: c.id, c: centroidById[c.id] }))
    .filter((x) => x.c && playerCentroid);

  const tradePartners = Object.values(state.countries)
    .filter(
      (c) =>
        c.ownerId === c.id &&
        c.id !== state.playerCountryId &&
        c.treaties.includes('trade') &&
        !c.treaties.includes('alliance')
    )
    .slice(0, 10)
    .map((c) => ({ id: c.id, c: centroidById[c.id] }))
    .filter((x) => x.c && playerCentroid);

  const blocMemberColor = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of state.blocs ?? []) {
      if (!b.memberIds.includes(state.playerCountryId)) continue;
      for (const mid of b.memberIds) {
        if (mid === state.playerCountryId) continue;
        // Prefer military bloc color if a member belongs to both or keep first
        if (!map[mid] || b.type === 'military') {
          map[mid] = b.color;
        }
      }
    }
    return map;
  }, [state.blocs, state.playerCountryId]);

  const foreignBaseCountryIds = useMemo(() => {
    const set = new Set<string>();
    for (const fb of state.foreignBases ?? []) set.add(fb.countryId);
    return set;
  }, [state.foreignBases]);

  const blocArcs = useMemo(() => {
    if (!playerCentroid) return [];
    const seen = new Set<string>();
    const list: { id: string; c: [number, number]; color: string; type: 'economic' | 'military' }[] = [];
    for (const b of state.blocs ?? []) {
      if (!b.memberIds.includes(state.playerCountryId)) continue;
      for (const mid of b.memberIds) {
        if (mid === state.playerCountryId || seen.has(mid)) continue;
        const pt = centroidById[mid];
        if (pt && state.countries[mid]?.ownerId === mid) {
          seen.add(mid);
          list.push({ id: mid, c: pt, color: b.color, type: b.type });
        }
      }
    }
    return list.slice(0, 12);
  }, [state.blocs, state.playerCountryId, centroidById, state.countries, playerCentroid]);

  const majorCapitals = useMemo(
    () =>
      Object.values(state.countries)
        .filter((c) => c.ownerId === c.id && c.gdp >= 250 && centroidById[c.id])
        .map((c) => ({ id: c.id, c: centroidById[c.id], gdp: c.gdp })),
    [state.countries, centroidById]
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050910] select-none touch-none">
      {/* Deep Situation Room outer ambient lighting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 92% 82% at 50% 45%, rgba(16, 54, 82, 0.78) 0%, rgba(6, 17, 29, 0.96) 66%, rgba(3, 6, 11, 1) 100%)',
        }}
      />
      {/* Subtle overhead war-room light pool */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 42% at 50% 24%, rgba(226, 185, 102, 0.1) 0%, rgba(226, 185, 102, 0) 68%)',
        }}
      />

      {/* Interactive SVG Map (touch-none locks pinch strictly to the map!) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        className={`relative z-10 h-full w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') {
            pointersRef.current.delete(e.pointerId);
            setDragging(false);
            setHovered(null);
          }
        }}
      >
        <defs>
          <radialGradient id="ocean-sphere-grad" cx="50%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#184C6E" />
            <stop offset="40%" stopColor="#0E2F48" />
            <stop offset="78%" stopColor="#071929" />
            <stop offset="100%" stopColor="#040E18" />
          </radialGradient>

          <linearGradient id="glass-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="30%" stopColor="#E0F2FE" stopOpacity="0.025" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="brass-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D78A" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#8A6427" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#EBBF63" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        <g
          transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}
          style={{ willChange: 'transform' }}
        >
          {/* Real Satellite Textured Ocean Sphere */}
          {textures.oceanUrl ? (
            <image
              href={textures.oceanUrl}
              x={0}
              y={0}
              width={VIEW_W}
              height={VIEW_H}
              preserveAspectRatio="none"
              className="pointer-events-none"
            />
          ) : (
            <path d={spherePath} fill="url(#ocean-sphere-grad)" className="pointer-events-none" />
          )}

          {/* Subtle Latitude / Longitude Graticule */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#9BD5F2"
            strokeOpacity={0.12}
            strokeWidth={0.35 / Math.sqrt(transform.scale)}
            className="pointer-events-none"
          />

          {/* Sea & Ocean Polish Cartographic Labels */}
          <g className="pointer-events-none">
            {projectedSeas.map((s) => {
              if (s.minScale && transform.scale < s.minScale) return null;
              if (s.maxScale && transform.scale > s.maxScale) return null;
              const fontSize = (s.size ?? 4.5) * (s.minScale ? 1 : Math.pow(1 / transform.scale, 0.25));
              return (
                <text
                  key={s.label}
                  x={s.x}
                  y={s.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={s.rotate ? `rotate(${s.rotate} ${s.x} ${s.y})` : undefined}
                  fill="#DDECF7"
                  fillOpacity={0.58}
                  fontSize={fontSize}
                  fontWeight={600}
                  letterSpacing={0.55}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {s.label}
                </text>
              );
            })}
          </g>

          {/* Subtle Brass Compass Rose */}
          {transform.scale < 2.2 && (
            <g transform="translate(106, 392)" opacity="0.34" className="pointer-events-none">
              <circle r="24" fill="none" stroke="#F5D78A" strokeWidth="0.6" strokeDasharray="2 3" />
              <circle r="18" fill="none" stroke="#F5D78A" strokeWidth="0.45" />
              <path d="M 0 -28 L 3 -4 L 22 0 L 3 4 L 0 28 L -3 4 L -22 0 L -3 -4 Z" fill="#F5D78A" fillOpacity="0.65" />
              <text x="0" y="-31" textAnchor="middle" fill="#F5D78A" fontSize="6" fontWeight="600">N</text>
            </g>
          )}

          {/* Soft Dark Drop Border under Continents */}
          <path
            d={allLandPath}
            fill="none"
            stroke="#061D30"
            strokeOpacity={0.55}
            strokeWidth={2.0 / Math.sqrt(transform.scale)}
            strokeLinejoin="round"
            className="pointer-events-none"
          />

          {/* Real Satellite Topographic Land (Snow peaks, green plains, Sahara dunes, 3D hillshade!) */}
          {textures.landUrl && (
            <image
              href={textures.landUrl}
              x={0}
              y={0}
              width={VIEW_W}
              height={VIEW_H}
              preserveAspectRatio="none"
              className="pointer-events-none"
            />
          )}

          {/* Interactive Countries Layer (crisp WN2 white borders + mode tints!) */}
          <g>
            {features.map((f) => {
              const c = state.countries[f.key];
              const isSelected = selectedCountryId === f.key;
              const isPlayer = c?.ownerId === state.playerCountryId;
              const isWar = Boolean(c?.atWarWithPlayer);
              const { fill, opacity } = getFillColor(c);

              return (
                <path
                  key={f.key}
                  d={f.path}
                  fill={fill}
                  fillOpacity={opacity}
                  stroke={
                    isSelected
                      ? '#FEF08A'
                      : isWar
                      ? '#EF4444'
                      : isPlayer
                      ? '#60A5FA'
                      : '#FFFFFF'
                  }
                  strokeOpacity={isSelected || isWar || isPlayer ? 0.98 : 0.85}
                  strokeWidth={
                    (isSelected ? 2.0 : isPlayer ? 1.85 : isWar ? 1.55 : 0.72) /
                    Math.sqrt(transform.scale)
                  }
                  strokeLinejoin="round"
                  className={dragging ? '' : 'cursor-pointer hover:brightness-110'}
                  onMouseEnter={(e) => {
                    if (dragging || e.buttons > 0) return;
                    const rect = svgRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    setHovered({
                      id: f.key,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => {
                    if (dragStartRef.current.moved || wasPinchingRef.current) return;
                    if (c) onSelectCountry(c.id);
                  }}
                />
              );
            })}
          </g>

          {/* Bright Blue Electric Coastline Halo on Player Territories (just like WN2!) */}
          {features
            .filter((f) => state.countries[f.key]?.ownerId === state.playerCountryId)
            .map((f) => (
              <path
                key={`pl-halo-${f.key}`}
                d={f.path}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity={0.92}
                strokeWidth={1.65 / Math.sqrt(transform.scale)}
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            ))}

          {/* Player EU / NATO Bloc Member Border Halos */}
          {features
            .filter((f) => Boolean(blocMemberColor[f.key]) && state.countries[f.key]?.ownerId === f.key)
            .map((f) => (
              <path
                key={`bloc-halo-${f.key}`}
                d={f.path}
                fill={blocMemberColor[f.key]}
                fillOpacity={mapMode === 'diplomacy' ? 0.18 : 0.08}
                stroke={blocMemberColor[f.key]}
                strokeOpacity={0.92}
                strokeWidth={1.35 / Math.sqrt(transform.scale)}
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            ))}

          {/* Luminous Golden Selected Outer Rim */}
          {selectedCountryId && (() => {
            const sel = features.find((f) => f.key === selectedCountryId);
            if (!sel) return null;
            return (
              <path
                d={sel.path}
                fill="none"
                stroke="#FDE047"
                strokeOpacity={0.98}
                strokeWidth={2.2 / Math.sqrt(transform.scale)}
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            );
          })()}

          {/* Subtle Spherical Glass Horizon Sheen */}
          <path
            d={spherePath}
            fill="url(#glass-sheen)"
            className="pointer-events-none"
          />

          {/* Brass Meridian Outer Frame */}
          <path
            d={spherePath}
            fill="none"
            stroke="url(#brass-rim)"
            strokeWidth={1.4 / Math.sqrt(transform.scale)}
            className="pointer-events-none"
          />

          {/* Golden Dashed Trade Route Arcs + Moving GPU Convoy Units */}
          {playerCentroid &&
            tradePartners.map((tp, idx) => {
              const mx = (playerCentroid[0] + tp.c[0]) / 2;
              const my = Math.min(playerCentroid[1], tp.c[1]) - 24;
              const d = `M ${playerCentroid[0]} ${playerCentroid[1]} Q ${mx} ${my} ${tp.c[0]} ${tp.c[1]}`;
              const unitR = Math.max(1.2, 2.2 / Math.pow(transform.scale, 0.55));
              return (
                <g key={`trade-${tp.id}`} className="pointer-events-none">
                  <path
                    d={d}
                    fill="none"
                    stroke="#FCD34D"
                    strokeOpacity={mapMode === 'diplomacy' ? 0.85 : 0.44}
                    strokeWidth={0.95 / Math.sqrt(transform.scale)}
                    strokeDasharray="3.5 3.5"
                    className="animate-dash-flow-slow"
                  />
                  {idx < 6 && (
                    <circle r={unitR} fill="#FEF08A" stroke="#78350F" strokeWidth={unitR * 0.3}>
                      <animateMotion dur={`${5.5 + (idx % 3) * 1.4}s`} repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}

          {/* EU / NATO Bloc Network Arcs + Moving Units */}
          {playerCentroid &&
            blocArcs.map((ba, idx) => {
              const mx = (playerCentroid[0] + ba.c[0]) / 2;
              const my = Math.min(playerCentroid[1], ba.c[1]) - (ba.type === 'military' ? 36 : 28);
              const d = `M ${playerCentroid[0]} ${playerCentroid[1]} Q ${mx} ${my} ${ba.c[0]} ${ba.c[1]}`;
              const unitR = Math.max(1.3, 2.4 / Math.pow(transform.scale, 0.55));
              return (
                <g key={`bloc-arc-${ba.id}`} className="pointer-events-none">
                  <path
                    d={d}
                    fill="none"
                    stroke={ba.color}
                    strokeOpacity={mapMode === 'diplomacy' ? 0.92 : 0.62}
                    strokeWidth={1.15 / Math.sqrt(transform.scale)}
                    strokeDasharray={ba.type === 'military' ? '5 3' : '3 3'}
                    className="animate-dash-flow-slow"
                  />
                  <circle r={unitR} fill={ba.color} stroke="#FFFFFF" strokeWidth={unitR * 0.32}>
                    <animateMotion
                      dur={`${4.2 + (idx % 4) * 1.1}s`}
                      repeatCount="indefinite"
                      path={d}
                      keyPoints={idx % 2 === 0 ? '0;1' : '1;0'}
                      keyTimes="0;1"
                      calcMode="linear"
                    />
                  </circle>
                </g>
              );
            })}

          {/* Alliance Arcs */}
          {playerCentroid &&
            allies.map((a, idx) => {
              const mx = (playerCentroid[0] + a.c[0]) / 2;
              const my = Math.min(playerCentroid[1], a.c[1]) - 34;
              const d = `M ${playerCentroid[0]} ${playerCentroid[1]} Q ${mx} ${my} ${a.c[0]} ${a.c[1]}`;
              const unitR = Math.max(1.2, 2.1 / Math.pow(transform.scale, 0.55));
              return (
                <g key={`ally-${a.id}`} className="pointer-events-none">
                  <path
                    d={d}
                    fill="none"
                    stroke="#FDE047"
                    strokeOpacity={mapMode === 'diplomacy' ? 0.95 : 0.65}
                    strokeWidth={1.15 / Math.sqrt(transform.scale)}
                    strokeDasharray="4 3.5"
                    className="animate-dash-flow-slow"
                  />
                  {idx < 5 && (
                    <circle r={unitR} fill="#34D399" stroke="#064E3B" strokeWidth={unitR * 0.3}>
                      <animateMotion dur={`${4.8 + (idx % 3)}s`} repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}

          {/* Animated War Arcs + Moving Strike Missiles */}
          {playerCentroid &&
            warTargets.map((w, idx) => {
              const mx = (playerCentroid[0] + w.c[0]) / 2;
              const my = Math.min(playerCentroid[1], w.c[1]) - 42;
              const d = `M ${playerCentroid[0]} ${playerCentroid[1]} Q ${mx} ${my} ${w.c[0]} ${w.c[1]}`;
              const jetR = Math.max(1.8, 3.0 / Math.pow(transform.scale, 0.55));
              return (
                <g key={`war-${w.id}`} className="pointer-events-none">
                  <path
                    d={d}
                    fill="none"
                    stroke="#F87171"
                    strokeOpacity={0.95}
                    strokeWidth={1.75 / Math.sqrt(transform.scale)}
                    strokeDasharray="5 4"
                    className="animate-dash-flow"
                  />
                  <circle r={jetR} fill="#FEF08A" stroke="#DC2626" strokeWidth={jetR * 0.45}>
                    <animateMotion dur={`${2.1 + (idx % 2) * 0.6}s`} repeatCount="indefinite" path={d} />
                  </circle>
                </g>
              );
            })}

          {/* Foreign Military Base Badges on Allied/NATO Soil */}
          {features
            .filter((f) => foreignBaseCountryIds.has(f.key))
            .map((f) => {
              const br = Math.max(2.0, 3.4 / Math.pow(transform.scale, 0.58));
              const bx = f.centroid[0] + br * 2.2;
              const by = f.centroid[1] + br * 1.4;
              return (
                <g key={`fbase-${f.key}`} className="pointer-events-none">
                  <circle cx={bx} cy={by} r={br} fill="#0F172A" stroke="#FBBF24" strokeWidth={br * 0.34} />
                  <circle cx={bx} cy={by} r={br * 0.42} fill="#38BDF8" />
                </g>
              );
            })}

          {/* Bold Outlined White Polish Country Labels */}
          {features.map((f) => {
            const c = state.countries[f.key];
            if (!c || c.ownerId !== c.id) return null;
            const minArea =
              transform.scale >= 3.8
                ? 10
                : transform.scale >= 2.5
                ? 36
                : transform.scale >= 1.6
                ? 160
                : 700;
            const isImportant = c.id === state.playerCountryId || c.atWarWithPlayer || f.area >= minArea;
            if (!isImportant) return null;
            const labelSize = Math.max(
              2.2,
              Math.min(7.2, 6.2 / Math.pow(transform.scale, 0.58))
            );
            return (
              <text
                key={`lbl-${f.key}`}
                x={f.centroid[0]}
                y={f.centroid[1] + (transform.scale >= 2.1 ? 3.2 / Math.sqrt(transform.scale) : 0)}
                textAnchor="middle"
                dominantBaseline="central"
                fill={c.id === state.playerCountryId ? '#FFFFFF' : '#F8FAFC'}
                fontSize={labelSize}
                fontWeight={c.id === state.playerCountryId ? 800 : 700}
                letterSpacing={0.28}
                stroke={c.id === state.playerCountryId ? '#0F172A' : '#1E293B'}
                strokeOpacity={0.9}
                strokeWidth={1.25 / Math.pow(transform.scale, 0.68)}
                paintOrder="stroke"
                className="pointer-events-none"
              >
                {c.name.toUpperCase()}
              </text>
            );
          })}

          {/* Circular White-Rimmed Capital Flag Pins (WN2 signature!) */}
          {transform.scale >= 1.55 &&
            features.map((f) => {
              const c = state.countries[f.key];
              if (!c || c.ownerId !== c.id) return null;
              const minArea =
                transform.scale >= 3.9 ? 14 : transform.scale >= 2.5 ? 52 : 240;
              const isImportant =
                c.id === state.playerCountryId ||
                c.id === selectedCountryId ||
                c.atWarWithPlayer ||
                c.gdp >= 450 ||
                f.area >= minArea;
              if (!isImportant) return null;
              const pinR = (c.id === state.playerCountryId ? 5.2 : 3.9) / Math.pow(transform.scale, 0.62);
              const pinY = f.centroid[1] - pinR * 1.15;
              return (
                <g key={`pin-${f.key}`} className="pointer-events-none">
                  <line
                    x1={f.centroid[0]}
                    y1={f.centroid[1]}
                    x2={f.centroid[0]}
                    y2={pinY + pinR * 0.7}
                    stroke="#FFFFFF"
                    strokeOpacity={0.85}
                    strokeWidth={0.75 / Math.pow(transform.scale, 0.65)}
                  />
                  <circle
                    cx={f.centroid[0]}
                    cy={f.centroid[1]}
                    r={1.15 / Math.pow(transform.scale, 0.62)}
                    fill={c.id === state.playerCountryId ? '#38BDF8' : '#F8FAFC'}
                    stroke="#0F172A"
                    strokeWidth={0.45 / Math.pow(transform.scale, 0.62)}
                  />
                  <circle
                    cx={f.centroid[0]}
                    cy={pinY}
                    r={pinR}
                    fill="#0F172A"
                    stroke={
                      c.id === state.playerCountryId
                        ? '#38BDF8'
                        : c.atWarWithPlayer
                        ? '#EF4444'
                        : '#FFFFFF'
                    }
                    strokeWidth={(c.id === state.playerCountryId ? 1.15 : 0.78) / Math.pow(transform.scale, 0.62)}
                  />
                  <text
                    x={f.centroid[0]}
                    y={pinY + pinR * 0.08}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={pinR * 1.25}
                  >
                    {c.flag}
                  </text>
                </g>
              );
            })}

          {/* Player Capital Pulse Beacon */}
          {playerCentroid && (
            <g className="pointer-events-none">
              <circle
                cx={playerCentroid[0]}
                cy={playerCentroid[1]}
                r={4.2 / Math.sqrt(transform.scale)}
                fill="none"
                stroke="#FBBF24"
                strokeWidth={1.2 / Math.sqrt(transform.scale)}
                className="animate-capital-pulse"
              />
              <circle
                cx={playerCentroid[0]}
                cy={playerCentroid[1]}
                r={3.0 / Math.sqrt(transform.scale)}
                fill="#FBBF24"
                stroke="#0B1220"
                strokeWidth={1 / Math.sqrt(transform.scale)}
              />
            </g>
          )}

          {/* Live Map Event Shockwaves */}
          {fxEvents.map((fx) => {
            const c = centroidById[fx.countryId];
            if (!c) return null;
            const color =
              fx.kind === 'nuke'
                ? '#FDE047'
                : fx.kind === 'war' || fx.kind === 'airstrike'
                ? '#EF4444'
                : fx.kind === 'annex'
                ? '#D4A04A'
                : '#34D399';
            return (
              <circle
                key={fx.id}
                cx={c[0]}
                cy={c[1]}
                r={(fx.kind === 'nuke' ? 12 : 7) / Math.sqrt(transform.scale)}
                fill={color}
                fillOpacity={fx.kind === 'nuke' ? 0.45 : 0.25}
                stroke={color}
                strokeWidth={2 / Math.sqrt(transform.scale)}
                className="pointer-events-none animate-shockwave"
              />
            );
          })}
        </g>
      </svg>

      {/* Dramatic War-Room Vignette */}
      <div className="pointer-events-none absolute inset-0 z-10 atlas-vignette" />

      {/* Floating Top-Center Map Mode & Region Switcher */}
      <div className="absolute top-14 left-1/2 z-20 flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 sm:top-13">
        <div className="flex flex-wrap items-center gap-0.5 rounded-full border border-[#E5C175]/45 bg-[#192841]/86 p-1 shadow-xl backdrop-blur-md">
          {(
            [
              { id: 'political', label: 'Polityczna' },
              { id: 'diplomacy', label: 'Dyplomacja' },
              { id: 'military', label: 'Armia' },
              { id: 'economy', label: 'Gospodarka' },
              { id: 'stability', label: 'Stabilność' },
              { id: 'ideology', label: 'Ideologia' },
            ] as { id: MapMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeMapMode(m.id)}
              className={`whitespace-nowrap shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                mapMode === m.id
                  ? 'atlas-btn-gold'
                  : 'text-slate-100/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-0.5 rounded-full border border-[#E5C175]/30 bg-[#192841]/82 p-1 shadow-xl backdrop-blur-md xl:flex">
          {REGION_CENTERS.map((rv) => (
            <button
              key={rv.id}
              type="button"
              onClick={() => focusPoint(rv.cx, rv.cy, rv.scale)}
              className="whitespace-nowrap shrink-0 rounded-full px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:bg-white/10 hover:text-[#FCE09A]"
            >
              {rv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Floating Left-Edge Search & Headlines Controls (under President shield!) */}
      <div className="absolute top-36 left-3 z-20 flex flex-col items-start gap-2 sm:top-40">
        <div className="flex items-center gap-1.5">
          {searchOpen ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#384D70] bg-[#0D1626]/95 px-2.5 py-1 shadow-xl backdrop-blur-md">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#D4A04A]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchResults[0]) {
                    jumpToCountry(searchResults[0].id);
                  }
                }}
                placeholder="Szukaj państwa..."
                className="w-36 bg-transparent text-xs text-white placeholder-slate-400 outline-none sm:w-44"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                aria-label="Zamknij wyszukiwanie"
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                window.setTimeout(() => searchInputRef.current?.focus(), 40);
              }}
              title="Wyszukaj państwo (Ctrl+K)"
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#26354E] bg-[#0D1626]/92 px-2.5 text-xs text-slate-300 backdrop-blur-md transition-colors hover:bg-[#1B2942] hover:text-white"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Szukaj</span>
            </button>
          )}

          {(state.worldHeadlines?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => setHeadlinesOpen((v) => !v)}
              title="Depesze ze świata"
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs backdrop-blur-md transition-colors ${
                headlinesOpen
                  ? 'border-[#D4A04A]/60 bg-[#D4A04A]/15 text-[#F1C978]'
                  : 'border-[#26354E] bg-[#0D1626]/92 text-slate-300 hover:bg-[#1B2942] hover:text-white'
              }`}
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Depesze</span>
            </button>
          )}
        </div>

        {searchOpen && searchResults.length > 0 && (
          <div className="w-60 overflow-hidden rounded-lg border border-[#314463] bg-[#0B1424]/95 shadow-2xl backdrop-blur-md">
            {searchResults.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => jumpToCountry(c.id)}
                className="flex w-full items-center justify-between gap-2 border-b border-[#1D2A42] px-3 py-2 text-left text-xs transition-colors last:border-b-0 hover:bg-[#1B2942]"
              >
                <span className="flex min-w-0 items-center gap-2 text-slate-100">
                  <span>{c.flag}</span>
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-400">
                  {formatMoney(c.gdp)}
                </span>
              </button>
            ))}
          </div>
        )}

        {headlinesOpen && (state.worldHeadlines?.length ?? 0) > 0 && (
          <div className="w-72 rounded-lg border border-[#26354E] bg-[#0B1424]/94 p-3 shadow-2xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#D4A04A]">
              <span>Depesze ze świata</span>
              <button
                type="button"
                onClick={() => setHeadlinesOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-2">
              {(state.worldHeadlines ?? []).slice(0, 4).map((h) => (
                <div key={h.id} className="border-t border-[#1D2A42] pt-1.5 text-[11px] first:border-t-0 first:pt-0">
                  <span className="font-mono text-[10px] text-slate-500">{h.dateLabel} · </span>
                  <span
                    className={
                      h.kind === 'war'
                        ? 'text-red-300'
                        : h.kind === 'crisis'
                        ? 'text-amber-300'
                        : h.kind === 'economy'
                        ? 'text-emerald-300'
                        : 'text-slate-200'
                    }
                  >
                    {h.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Center Active War Quick Bar (cleared above legend!) */}
      {state.wars.length > 0 && (() => {
        const war = state.wars[0];
        const enemy = state.countries[war.enemyId];
        if (!enemy) return null;
        return (
          <div className="absolute bottom-20 left-1/2 z-20 flex w-[92vw] max-w-md -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-lg border border-red-700/75 bg-[#1B0E14]/92 px-3.5 py-2 shadow-2xl backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-200">
                <Swords className="h-3.5 w-3.5 shrink-0 text-red-400" />
                <span className="truncate">
                  {enemy.flag} Front: {enemy.name}
                </span>
                <span className="ml-auto font-mono text-[11px] tabular-nums text-red-300">
                  {war.progress > 0 ? `+${war.progress}` : war.progress}/100
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#241B29]">
                <div
                  className={`h-full transition-all duration-300 ${
                    war.progress >= 0 ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.max(2, Math.min(100, (war.progress + 100) / 2))}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-1">
              {onWarOperation && (
                <>
                  <button
                    type="button"
                    disabled={state.economy.treasury < 5.5}
                    onClick={() => onWarOperation(enemy.id, 'offensive')}
                    className="rounded bg-red-800/80 px-2 py-1 text-[11px] font-medium text-red-50 hover:bg-red-700 disabled:opacity-40"
                  >
                    Ofensywa
                  </button>
                  <button
                    type="button"
                    onClick={() => onWarOperation(enemy.id, 'peace')}
                    className="rounded border border-[#5B3D4F] px-2 py-1 text-[11px] text-slate-200 hover:bg-[#2B1822]"
                  >
                    Pokój
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => jumpToCountry(enemy.id)}
                className="rounded bg-[#1D2B42] px-2 py-1 text-[11px] text-slate-100 hover:bg-[#2A3E5E]"
              >
                Otwórz
              </button>
            </div>
          </div>
        );
      })()}

      {/* Bottom-Center Compact Legend (clear of corner medallions) */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 rounded-full border border-[#E5C175]/35 bg-[#192841]/84 px-3.5 py-1.5 text-[11px] text-slate-100 shadow-lg backdrop-blur-md xl:block">
        {mapMode === 'political' && (
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#3B82F6] ring-1 ring-[#D4A04A]" />
              Twoje państwo ({player.name})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#B91C1C]" />
              Wojna
            </span>
            <span className="text-slate-400">Dwa palce / Scroll = zoom · Przeciągnij = przesuń</span>
          </div>
        )}
        {mapMode === 'diplomacy' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#D4A04A]" />Ty</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />Sojusznik</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" />Handel</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />Przyjazne</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#B45309]" />Sankcje</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" />Wojna / wróg</span>
          </div>
        )}
        {mapMode === 'military' && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#B91C1C]" />220+</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#C2410C]" />120–219</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#B45309]" />65–119</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#4D6B8A]" />30–64</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#223149]" />&lt;30</span>
          </div>
        )}
        {mapMode === 'economy' && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#059669]" />4 bln $+</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" />1,2–4 bln</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />350–1200 mld</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#3B5272]" />80–349 mld</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#1F2E45]" />&lt;80 mld</span>
          </div>
        )}
        {mapMode === 'stability' && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />Wysoka (75+)</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" />Stabilna</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />Napięta</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" />Kryzys</span>
          </div>
        )}
        {mapMode === 'ideology' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />Demokracja</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" />Liberalizm</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#7C3AED]" />Konserwatyzm</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />Socjaldem.</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />Nacjonalizm</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#B91C1C]" />Autorytaryzm</span>
          </div>
        )}
      </div>

      {/* Right-Edge Compact Zoom Controls (stacked neatly above WN2 time medallions) */}
      <div className="absolute right-3.5 bottom-40 z-20 flex flex-col items-center gap-1 rounded-full border border-[#E5C175]/40 bg-[#192841]/85 p-1 shadow-xl backdrop-blur-md sm:bottom-44">
        {playerCentroid && (
          <button
            type="button"
            onClick={() => focusPoint(playerCentroid[0], playerCentroid[1], 3.2)}
            aria-label="Wycentruj na moim państwie"
            title="Wycentruj na moim państwie"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#D4A04A] transition-colors hover:bg-[#1B2942]"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => zoomBy(1.32)}
          aria-label="Przybliż mapę"
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-[#1B2942]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.32)}
          aria-label="Oddal mapę"
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-[#1B2942]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => animateTo(0, 0, 1)}
          aria-label="Resetuj widok mapy"
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-[#1B2942]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hovered && hoveredCountry && !dragging && (
        <div
          className="pointer-events-none absolute z-30 w-56 rounded-lg border border-[#324563] bg-[#0B1424]/95 p-3 text-xs shadow-2xl backdrop-blur-md"
          style={{
            left: Math.min(hovered.x + 14, (svgRef.current?.clientWidth ?? 800) - 240),
            top: Math.max(12, Math.min(hovered.y + 14, (svgRef.current?.clientHeight ?? 500) - 135)),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-base leading-none">{hoveredCountry.flag}</span>
              <span className="truncate font-semibold text-slate-100">{hoveredCountry.name}</span>
            </div>
            {hoveredCountry.ownerId !== hoveredCountry.id && (
              <span className="shrink-0 text-[11px] font-medium text-amber-400">Aneksja</span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Stolica: {hoveredCountry.capital} · {hoveredCountry.region}
            {hoveredOwner && hoveredOwner.id !== hoveredCountry.id && ` · Kontrola: ${hoveredOwner.name}`}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[#223048] pt-2 tabular-nums">
            <div className="text-slate-400">PKB:</div>
            <div className="text-right font-mono text-slate-100">{formatMoney(hoveredCountry.gdp)}</div>
            <div className="text-slate-400">Ludność:</div>
            <div className="text-right font-mono text-slate-100">{formatPopulation(hoveredCountry.population)}</div>
            <div className="text-slate-400">Siła armii:</div>
            <div className="text-right font-mono text-slate-100">{hoveredCountry.militaryPower}</div>
            {hoveredCountry.id !== state.playerCountryId && hoveredCountry.ownerId === hoveredCountry.id && (
              <>
                <div className="text-slate-400">Relacje:</div>
                <div
                  className={`text-right font-medium ${
                    hoveredCountry.atWarWithPlayer
                      ? 'text-red-400'
                      : getRelationLabel(hoveredCountry.relation).colorClass
                  }`}
                >
                  {hoveredCountry.atWarWithPlayer
                    ? 'Wojna'
                    : `${getRelationLabel(hoveredCountry.relation).label} (${hoveredCountry.relation})`}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
