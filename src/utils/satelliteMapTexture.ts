import type { GeoProjection } from 'd3-geo';

interface TerrainOptions {
  width: number;
  height: number;
  projection: GeoProjection;
  landPath: string;
  spherePath: string;
}

// Fast deterministic hash for procedural fBM noise (zero allocations)
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum / norm;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function gauss2(lon: number, lat: number, cx: number, cy: number, rx: number, ry: number): number {
  const dx = (lon - cx) / rx;
  const dy = (lat - cy) / ry;
  return Math.exp(-(dx * dx + dy * dy));
}

// Major real-world mountain belts for authentic topographic peaks & snow caps
function mountainMask(lon: number, lat: number): number {
  let m = 0;
  // Alps
  m = Math.max(m, gauss2(lon, lat, 10.5, 46.5, 6.2, 2.2) * 1.15);
  // Pyrenees
  m = Math.max(m, gauss2(lon, lat, 0.2, 42.7, 3.6, 1.3) * 0.9);
  // Scandinavian mountains (Norway / NW Sweden)
  m = Math.max(m, gauss2(lon, lat, 11.5, 62.5, 4.8, 6.5) * 1.05);
  m = Math.max(m, gauss2(lon, lat, 19.5, 68.0, 5.5, 3.2) * 0.95);
  // Carpathians & Balkans
  m = Math.max(m, gauss2(lon, lat, 23.0, 47.0, 4.5, 2.8) * 0.65);
  m = Math.max(m, gauss2(lon, lat, 19.0, 42.8, 4.2, 2.8) * 0.6);
  // Apennines
  m = Math.max(m, gauss2(lon, lat, 13.5, 42.5, 2.6, 3.5) * 0.55);
  // Caucasus
  m = Math.max(m, gauss2(lon, lat, 44.0, 42.8, 5.5, 1.7) * 1.05);
  // Anatolia / Taurus / Zagros / Iran
  m = Math.max(m, gauss2(lon, lat, 35.0, 38.8, 9.5, 2.8) * 0.62);
  m = Math.max(m, gauss2(lon, lat, 49.0, 33.5, 6.5, 4.0) * 0.72);
  // Atlas Mountains (Morocco / Algeria)
  m = Math.max(m, gauss2(lon, lat, -4.0, 32.5, 7.5, 2.0) * 0.85);
  // Ural Mountains
  m = Math.max(m, gauss2(lon, lat, 59.5, 59.5, 3.0, 10.0) * 0.55);
  // Himalayas / Tibet / Pamir
  m = Math.max(m, gauss2(lon, lat, 86.0, 31.5, 13.5, 5.5) * 1.3);
  m = Math.max(m, gauss2(lon, lat, 73.0, 36.8, 7.0, 3.5) * 1.05);
  // Rockies & Sierra
  m = Math.max(m, gauss2(lon, lat, -113.0, 45.0, 6.5, 14.0) * 0.92);
  // Andes
  m = Math.max(m, gauss2(lon, lat, -70.5, -24.0, 3.8, 22.0) * 1.12);
  // Ethiopian Highlands
  m = Math.max(m, gauss2(lon, lat, 39.0, 9.5, 4.5, 4.5) * 0.68);
  // Iceland
  m = Math.max(m, gauss2(lon, lat, -18.5, 64.8, 5.5, 2.2) * 0.92);
  return clamp01(m);
}

// Arid / Desert belts (Sahara, Arabia, Central Asia, SW US, Australia, Atacama, Namib)
function desertMask(lon: number, lat: number): number {
  let d = 0;
  // Sahara
  d = Math.max(d, gauss2(lon, lat, 12.0, 23.0, 26.0, 9.5));
  // Arabian Peninsula & Levant
  d = Math.max(d, gauss2(lon, lat, 46.0, 23.5, 12.0, 8.5));
  // Iran / Thar / Central Asia
  d = Math.max(d, gauss2(lon, lat, 59.0, 36.0, 13.0, 7.0) * 0.85);
  // Gobi / Taklamakan
  d = Math.max(d, gauss2(lon, lat, 98.0, 41.0, 15.0, 5.5) * 0.88);
  // Australian Outback
  d = Math.max(d, gauss2(lon, lat, 133.0, -25.0, 16.0, 9.0) * 0.95);
  // SW USA / NW Mexico
  d = Math.max(d, gauss2(lon, lat, -110.0, 33.5, 10.5, 6.5) * 0.82);
  // Kalahari / Namib
  d = Math.max(d, gauss2(lon, lat, 19.0, -24.5, 7.5, 6.5) * 0.8);
  return clamp01(d);
}

// Tropical Rainforest belts
function rainforestMask(lon: number, lat: number): number {
  let r = 0;
  // Amazon
  r = Math.max(r, gauss2(lon, lat, -61.0, -4.0, 15.0, 9.0));
  // Congo Basin
  r = Math.max(r, gauss2(lon, lat, 21.0, 0.5, 10.0, 7.0));
  // SE Asia / Indonesia
  r = Math.max(r, gauss2(lon, lat, 108.0, 2.5, 17.0, 9.0) * 0.92);
  // Central America
  r = Math.max(r, gauss2(lon, lat, -85.0, 12.0, 6.5, 5.5) * 0.72);
  return clamp01(r);
}

// Golden-green Steppe / Mediterranean dry plains
function steppeMask(lon: number, lat: number): number {
  let s = 0;
  // Spain / Iberian interior
  s = Math.max(s, gauss2(lon, lat, -4.0, 40.0, 5.5, 3.0) * 0.65);
  // Ukraine / S Russia / Kazakhstan steppes
  s = Math.max(s, gauss2(lon, lat, 40.0, 48.0, 18.0, 5.0) * 0.62);
  s = Math.max(s, gauss2(lon, lat, 66.0, 49.0, 14.0, 5.5) * 0.74);
  // US Great Plains
  s = Math.max(s, gauss2(lon, lat, -100.0, 40.0, 9.0, 9.0) * 0.55);
  // Anatolia
  s = Math.max(s, gauss2(lon, lat, 33.5, 39.0, 8.0, 3.0) * 0.7);
  return clamp01(s);
}

let cachedOceanUrl: string | null = null;
let cachedLandUrl: string | null = null;

/**
 * Generates crisp, high-resolution satellite ocean & land textures once and caches them.
 * Running these as single SVG <image> layers gives real WN2-style topographic shading
 * (snow peaks, forests, plains, golden deserts, textured sea waves) at silky 60 FPS.
 */
export function getSatelliteMapTextures(opts: TerrainOptions): {
  oceanUrl: string;
  landUrl: string;
} {
  if (cachedOceanUrl && cachedLandUrl) {
    return { oceanUrl: cachedOceanUrl, landUrl: cachedLandUrl };
  }

  // Balanced resolution: crisp even zoomed into Europe, fast (<90ms) one-time bake
  const TEX_W = 1280;
  const TEX_H = Math.round((TEX_W * opts.height) / opts.width);
  const scaleX = TEX_W / opts.width;
  const scaleY = TEX_H / opts.height;

  // --- 1. Build crisp land mask canvas ---
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = TEX_W;
  maskCanvas.height = TEX_H;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return { oceanUrl: '', landUrl: '' };

  mctx.save();
  mctx.scale(scaleX, scaleY);
  const landP = new Path2D(opts.landPath);
  mctx.fillStyle = '#FFFFFF';
  mctx.fill(landP);
  mctx.restore();
  const maskData = mctx.getImageData(0, 0, TEX_W, TEX_H).data;

  // --- 2. Build Ocean Bathymetry Texture ---
  const oceanCanvas = document.createElement('canvas');
  oceanCanvas.width = TEX_W;
  oceanCanvas.height = TEX_H;
  const octx = oceanCanvas.getContext('2d');
  if (!octx) return { oceanUrl: '', landUrl: '' };

  // Pre-fill ocean sphere base + shallow coastal shelf glow using canvas blur ONCE
  octx.save();
  octx.scale(scaleX, scaleY);
  const sphereP = new Path2D(opts.spherePath);
  const grad = octx.createRadialGradient(
    opts.width * 0.5,
    opts.height * 0.36,
    40,
    opts.width * 0.5,
    opts.height * 0.5,
    opts.width * 0.62
  );
  grad.addColorStop(0, '#1D5E8B');
  grad.addColorStop(0.45, '#154A73');
  grad.addColorStop(0.82, '#0F3658');
  grad.addColorStop(1, '#09233B');
  octx.fillStyle = grad;
  octx.fill(sphereP);

  // Soft bright azure continental shelf halos baked ONCE (zero runtime cost!)
  octx.save();
  octx.clip(sphereP);
  octx.strokeStyle = 'rgba(72, 169, 218, 0.34)';
  octx.lineWidth = 14;
  octx.lineJoin = 'round';
  octx.stroke(landP);
  octx.strokeStyle = 'rgba(116, 209, 246, 0.38)';
  octx.lineWidth = 5;
  octx.stroke(landP);
  octx.restore();
  octx.restore();

  // Add subtle tactile ocean wave/trench grain directly in pixel buffer
  const oceanImg = octx.getImageData(0, 0, TEX_W, TEX_H);
  const od = oceanImg.data;
  for (let y = 0; y < TEX_H; y++) {
    const ny = y * 0.08;
    for (let x = 0; x < TEX_W; x++) {
      const idx = (y * TEX_W + x) * 4;
      if (od[idx + 3] < 10) continue;
      // Only spend extra texture on water pixels
      const wave =
        (valueNoise(x * 0.045, y * 0.14) - 0.5) * 14 +
        (valueNoise(x * 0.16, ny * 2.2) - 0.5) * 8;
      od[idx] = Math.max(0, Math.min(255, od[idx] + wave * 0.55));
      od[idx + 1] = Math.max(0, Math.min(255, od[idx + 1] + wave * 0.85));
      od[idx + 2] = Math.max(0, Math.min(255, od[idx + 2] + wave * 1.1));
    }
  }
  octx.putImageData(oceanImg, 0, 0);

  // --- 3. Build Real Satellite Topographic Land Texture with 3D Hillshade ---
  const landCanvas = document.createElement('canvas');
  landCanvas.width = TEX_W;
  landCanvas.height = TEX_H;
  const lctx = landCanvas.getContext('2d');
  if (!lctx) return { oceanUrl: '', landUrl: '' };

  const landImg = lctx.createImageData(TEX_W, TEX_H);
  const ld = landImg.data;

  // Height buffer for fast directional hillshade on land pixels
  const heightBuf = new Float32Array(TEX_W * TEX_H);
  const inv = opts.projection.invert;

  for (let y = 0; y < TEX_H; y++) {
    const vy = y / scaleY;
    for (let x = 0; x < TEX_W; x++) {
      const pIdx = y * TEX_W + x;
      const alpha = maskData[pIdx * 4 + 3];
      if (alpha < 12) continue;

      const vx = x / scaleX;
      const coords = inv ? inv([vx, vy]) : null;
      const lon = coords ? coords[0] : (vx / opts.width) * 360 - 180;
      const lat = coords ? coords[1] : 90 - (vy / opts.height) * 180;

      const nMacro = fbm((lon + 180) * 0.08, (90 - lat) * 0.08, 3);
      const nMid = fbm((lon + 180) * 0.28 + 13.7, (90 - lat) * 0.28 + 5.3, 3);
      const nFine = valueNoise(x * 0.14, y * 0.14);

      const mtn = mountainMask(lon, lat);
      const desert = desertMask(lon, lat);
      const jungle = rainforestMask(lon, lat);
      const steppe = steppeMask(lon, lat);

      // Elevation height for ridges & hillshade
      const elev = clamp01(mtn * (0.58 + nMid * 0.55) + nMacro * 0.22 + (nFine - 0.5) * 0.12);
      heightBuf[pIdx] = elev;

      // Base temperate lush meadow / forest green (like Europe in WN2 screenshot!)
      let r = lerp(74, 152, nMacro);
      let g = lerp(108, 168, nMacro);
      let b = lerp(52, 86, nMacro);

      // Darker pine forest patches
      const forestPatch = clamp01((nMid - 0.44) * 2.2) * (1 - desert) * (lat > 12 || lat < -12 ? 1 : 0.4);
      r = lerp(r, 56, forestPatch * 0.48);
      g = lerp(g, 88, forestPatch * 0.42);
      b = lerp(b, 44, forestPatch * 0.42);

      // Sunlit golden-green steppes & Mediterranean plains
      if (steppe > 0.02) {
        const st = clamp01(steppe * (0.72 + nMacro * 0.5));
        r = lerp(r, 176, st * 0.65);
        g = lerp(g, 172, st * 0.52);
        b = lerp(b, 102, st * 0.52);
      }

      // Rich emerald rainforests
      if (jungle > 0.02) {
        const jg = clamp01(jungle * (0.75 + nMid * 0.4));
        r = lerp(r, 42, jg * 0.78);
        g = lerp(g, 104, jg * 0.72);
        b = lerp(b, 46, jg * 0.68);
      }

      // Warm golden Sahara / Arabia / Australia deserts
      if (desert > 0.02) {
        const ds = clamp01(desert * (0.85 + nMid * 0.35));
        const dr = lerp(196, 232, nMacro);
        const dg = lerp(158, 198, nMacro);
        const db = lerp(98, 134, nMacro);
        r = lerp(r, dr, ds);
        g = lerp(g, dg, ds);
        b = lerp(b, db, ds);
      }

      // High latitude tundra / boreal snow (Greenland, N Scandinavia, N Russia, N Canada)
      const absLat = Math.abs(lat);
      let snowT = 0;
      if (lon > -58 && lon < -18 && lat > 60) {
        // Greenland ice sheet
        snowT = clamp01((lat - 59) / 7);
      } else if (absLat > 59) {
        snowT = clamp01((absLat - 59 + (nMacro - 0.45) * 9) / 13);
      }

      // Rocky mountain slopes + snow-capped ridges
      if (mtn > 0.18) {
        const rockT = clamp01((elev - 0.36) * 2.1) * clamp01((mtn - 0.16) * 1.8);
        r = lerp(r, 128, rockT * 0.75);
        g = lerp(g, 124, rockT * 0.72);
        b = lerp(b, 114, rockT * 0.68);

        const peakSnow = clamp01((elev - 0.62) * 3.1) * clamp01((mtn - 0.28) * 1.9);
        snowT = Math.max(snowT, peakSnow);
      }

      if (snowT > 0.01) {
        r = lerp(r, 235, snowT * 0.92);
        g = lerp(g, 241, snowT * 0.92);
        b = lerp(b, 248, snowT * 0.94);
      }

      // Fine organic grain for crisp realism up close
      const micro = (nFine - 0.5) * 16;
      const outIdx = pIdx * 4;
      ld[outIdx] = Math.max(0, Math.min(255, r + micro));
      ld[outIdx + 1] = Math.max(0, Math.min(255, g + micro));
      ld[outIdx + 2] = Math.max(0, Math.min(255, b + micro * 0.9));
      ld[outIdx + 3] = alpha;
    }
  }

  // Second pass: crisp directional NW sunlight hillshade over relief buffer
  for (let y = 1; y < TEX_H - 1; y++) {
    for (let x = 1; x < TEX_W - 1; x++) {
      const pIdx = y * TEX_W + x;
      const outIdx = pIdx * 4;
      if (ld[outIdx + 3] < 12) continue;
      const gx = heightBuf[pIdx + 1] - heightBuf[pIdx - 1];
      const gy = heightBuf[pIdx + TEX_W] - heightBuf[pIdx - TEX_W];
      // NW sun illuminates positive slope downward/rightward
      const shade = clamp01(0.5 - (gx + gy) * 3.1);
      const mult = 0.72 + shade * 0.52;
      ld[outIdx] = Math.max(0, Math.min(255, ld[outIdx] * mult));
      ld[outIdx + 1] = Math.max(0, Math.min(255, ld[outIdx + 1] * mult));
      ld[outIdx + 2] = Math.max(0, Math.min(255, ld[outIdx + 2] * (mult * 0.99 + 0.01)));
    }
  }

  lctx.putImageData(landImg, 0, 0);

  cachedOceanUrl = oceanCanvas.toDataURL('image/png');
  cachedLandUrl = landCanvas.toDataURL('image/png');
  return { oceanUrl: cachedOceanUrl, landUrl: cachedLandUrl };
}
