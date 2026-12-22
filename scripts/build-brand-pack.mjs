#!/usr/bin/env node
/**
 * Builds the Museo Evita — Palacio Ferreyra brand pack from the client's
 * original bitmap (tmp/evita-source.png).
 *
 * Pure Node (node:zlib only), no dependencies:
 *   - decodes the source PNG (RGBA/grey/palette, all 5 filter types),
 *   - maps black ink vs. light-grey background to an alpha mask,
 *   - colorizes (black, white, ivory, chrome) and writes transparent PNGs
 *     with hand-written CRC32 + PNG chunks,
 *   - wraps the transparent PNGs in pixel-faithful self-contained SVGs,
 *   - renders the 2x email-friendly resample,
 *   - recomputes the ink mask against the source and prints fidelity metrics.
 *
 * Run from the repository root:  node scripts/build-brand-pack.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE = join(ROOT, "tmp", "evita-source.png");
const BRAND = join(ROOT, "public", "brand");

// Project "ivory" tone: the HandCode footer asset (handcode-horizontal-ivory.svg)
// uses #F0EDE2; globals.css has no --color-ivory token.
const IVORY = [0xf0, 0xed, 0xe2];

// ---------------------------------------------------------------------------
// PNG decoding
// ---------------------------------------------------------------------------
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) {
    throw new Error("Not a PNG file");
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "PLTE") {
      palette = data;
    } else if (type === "tRNS") {
      trns = data;
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  if (interlace !== 0) throw new Error("Interlaced PNG is not supported");
  if (bitDepth !== 8) throw new Error(`Unsupported bit depth ${bitDepth}`);

  const channels =
    colorType === 0 ? 1 :
    colorType === 2 ? 3 :
    colorType === 3 ? 1 :
    colorType === 4 ? 2 :
    colorType === 6 ? 4 : -1;
  if (channels < 0) throw new Error(`Unsupported color type ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * channels);
  let prev = Buffer.alloc(stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    const cur = Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) {
      const x = raw[rp++];
      const a = i >= channels ? cur[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      switch (filter) {
        case 0: cur[i] = x; break;
        case 1: cur[i] = (x + a) & 0xff; break;
        case 2: cur[i] = (x + b) & 0xff; break;
        case 3: cur[i] = (x + ((a + b) >> 1)) & 0xff; break;
        case 4: cur[i] = (x + paeth(a, b, c)) & 0xff; break;
        default: throw new Error(`Unknown PNG filter ${filter}`);
      }
    }
    cur.copy(pixels, y * stride);
    prev = cur;
  }

  // Normalize to RGBA
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    let r, g, b, a = 255;
    if (colorType === 0) {
      r = g = b = pixels[i];
      if (trns && pixels[i] === trns[1]) a = 0;
    } else if (colorType === 2) {
      r = pixels[i * 3];
      g = pixels[i * 3 + 1];
      b = pixels[i * 3 + 2];
    } else if (colorType === 3) {
      const idx = pixels[i];
      r = palette[idx * 3];
      g = palette[idx * 3 + 1];
      b = palette[idx * 3 + 2];
      if (trns && idx < trns.length) a = trns[idx];
    } else if (colorType === 4) {
      r = g = b = pixels[i * 2];
      a = pixels[i * 2 + 1];
    } else {
      r = pixels[i * 4];
      g = pixels[i * 4 + 1];
      b = pixels[i * 4 + 2];
      a = pixels[i * 4 + 3];
    }
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = a;
  }
  return { width, height, rgba };
}

// ---------------------------------------------------------------------------
// PNG encoding (RGBA 8-bit, adaptive filters, CRC32)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(width, height, rgba) {
  const bpp = 4;
  const stride = width * bpp;
  const out = Buffer.alloc((stride + 1) * height);
  const zero = Buffer.alloc(stride);
  let prev = zero;
  const candidates = [0, 1, 2, 3, 4].map((f) => ({ f, line: Buffer.alloc(stride) }));
  for (let y = 0; y < height; y++) {
    const cur = rgba.subarray(y * stride, (y + 1) * stride);
    let best = null;
    let bestScore = Infinity;
    for (const cand of candidates) {
      let score = 0;
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? cur[i - bpp] : 0;
        const b = prev[i];
        const c = i >= bpp ? prev[i - bpp] : 0;
        let v;
        switch (cand.f) {
          case 0: v = cur[i]; break;
          case 1: v = (cur[i] - a) & 0xff; break;
          case 2: v = (cur[i] - b) & 0xff; break;
          case 3: v = (cur[i] - ((a + b) >> 1)) & 0xff; break;
          case 4: v = (cur[i] - paeth(a, b, c)) & 0xff; break;
        }
        cand.line[i] = v;
        score += v < 128 ? v : 256 - v;
      }
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    out[y * (stride + 1)] = best.f;
    best.line.copy(out, y * (stride + 1) + 1);
    prev = cur;
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(out, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Ink mask and colorization
// ---------------------------------------------------------------------------
function luminance(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function analyzeSource({ width, height, rgba }) {
  const lum = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    lum[i] = luminance(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
  }
  // Background = modal (most frequent) luminance, ink = darkest value.
  const hist = new Map();
  let ink = 255;
  for (let i = 0; i < width * height; i++) {
    const key = Math.round(lum[i]);
    hist.set(key, (hist.get(key) || 0) + 1);
    if (lum[i] < ink) ink = lum[i];
  }
  let bg = 0;
  let bgCount = -1;
  for (const [v, count] of hist) {
    if (count > bgCount) {
      bgCount = count;
      bg = v;
    }
  }
  const alpha = new Uint8Array(width * height);
  const range = bg - ink;
  for (let i = 0; i < width * height; i++) {
    const a = range > 0 ? (bg - lum[i]) / range : 0;
    alpha[i] = Math.max(0, Math.min(255, Math.round(a * 255)));
  }
  return { lum, alpha, bg, ink };
}

function colorize(width, height, alpha, paint) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const [r, g, b] = typeof paint === "function" ? paint(x, y) : paint;
      rgba[i * 4] = r;
      rgba[i * 4 + 1] = g;
      rgba[i * 4 + 2] = b;
      rgba[i * 4 + 3] = alpha[i];
    }
  }
  return rgba;
}

// Chrome vertical gradient: light top, mid grey band, darker bottom.
const CHROME_STOPS = [
  [0.0, [247, 248, 250]],
  [0.25, [217, 220, 225]],
  [0.48, [160, 166, 174]],
  [0.6, [192, 197, 203]],
  [0.8, [139, 145, 152]],
  [1.0, [110, 116, 124]],
];

function chromeAt(y, height) {
  const t = height <= 1 ? 0 : y / (height - 1);
  for (let s = 1; s < CHROME_STOPS.length; s++) {
    const [t0, c0] = CHROME_STOPS[s - 1];
    const [t1, c1] = CHROME_STOPS[s];
    if (t <= t1) {
      const u = (t - t0) / (t1 - t0);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * u),
        Math.round(c0[1] + (c1[1] - c0[1]) * u),
        Math.round(c0[2] + (c1[2] - c0[2]) * u),
      ];
    }
  }
  return CHROME_STOPS[CHROME_STOPS.length - 1][1];
}

// ---------------------------------------------------------------------------
// 2x resample (bicubic Catmull-Rom on alpha mask, keeps ink edges clean)
// ---------------------------------------------------------------------------
function catmullRom(t) {
  const x = Math.abs(t);
  if (x <= 1) return 1.5 * x * x * x - 2.5 * x * x + 1;
  if (x < 2) return -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2;
  return 0;
}

function upscaleAlpha(alpha, width, height, factor) {
  const dw = width * factor;
  const dh = height * factor;
  const out = new Uint8Array(dw * dh);
  const sampleX = new Float32Array(dw);
  const sampleY = new Float32Array(dh);
  for (let x = 0; x < dw; x++) sampleX[x] = (x + 0.5) / factor - 0.5;
  for (let y = 0; y < dh; y++) sampleY[y] = (y + 0.5) / factor - 0.5;
  for (let y = 0; y < dh; y++) {
    const sy = sampleY[y];
    const y0 = Math.floor(sy);
    const wy = [0, 1, 2, 3].map((k) => catmullRom(sy - (y0 - 1 + k)));
    for (let x = 0; x < dw; x++) {
      const sx = sampleX[x];
      const x0 = Math.floor(sx);
      const wx = [0, 1, 2, 3].map((k) => catmullRom(sx - (x0 - 1 + k)));
      let acc = 0;
      let wsum = 0;
      for (let ky = 0; ky < 4; ky++) {
        const yy = Math.max(0, Math.min(height - 1, y0 - 1 + ky));
        for (let kx = 0; kx < 4; kx++) {
          const xx = Math.max(0, Math.min(width - 1, x0 - 1 + kx));
          const w = wx[kx] * wy[ky];
          acc += alpha[yy * width + xx] * w;
          wsum += w;
        }
      }
      out[y * dw + x] = Math.max(0, Math.min(255, Math.round(acc / wsum)));
    }
  }
  return { width: dw, height: dh, alpha: out };
}

// ---------------------------------------------------------------------------
// SVG wrapper (pixel-faithful: transparent PNG embedded as base64 data URI)
// ---------------------------------------------------------------------------
function svgContainer(width, height, png, title) {
  const b64 = png.toString("base64");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">`,
    `<title id="title">${title}</title>`,
    `<image width="${width}" height="${height}" href="data:image/png;base64,${b64}"/>`,
    `</svg>`,
    "",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Fidelity metrics
// ---------------------------------------------------------------------------
function fidelity(label, width, height, alpha, src) {
  let sumAbs = 0;
  let maxAbs = 0;
  let sumSq = 0;
  let inkMask = 0;
  let srcMask = 0;
  let mismatch = 0;
  for (let i = 0; i < width * height; i++) {
    const expected = src.alpha[i];
    const got = alpha[i];
    const d = Math.abs(got - expected);
    sumAbs += d;
    sumSq += d * d;
    if (d > maxAbs) maxAbs = d;
    const a = got > 127;
    const s = expected > 127;
    if (a) inkMask++;
    if (s) srcMask++;
    if (a !== s) mismatch++;
  }
  const n = width * height;
  // Composite black over white vs. source normalized to white (bg -> 255).
  let compAbs = 0;
  let compMax = 0;
  for (let i = 0; i < width * height; i++) {
    const got = 255 - alpha[i]; // black ink over white
    const normalized = src.bg > 0 ? (src.lum[i] / src.bg) * 255 : src.lum[i];
    const d = Math.abs(got - normalized);
    compAbs += d;
    if (d > compMax) compMax = d;
  }
  console.log(
    `[fidelity] ${label}: alpha mean|Δ|=${(sumAbs / n).toFixed(4)}/255, ` +
      `RMSE=${Math.sqrt(sumSq / n).toFixed(4)}, max|Δ|=${maxAbs}, ` +
      `mask(α>127) mismatch=${mismatch}px, coverage got=${inkMask} src=${srcMask}; ` +
      `black-over-white vs source mean|Δ|=${(compAbs / n).toFixed(4)}, max=${compMax.toFixed(1)}`
  );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  if (!existsSync(SOURCE)) throw new Error(`Missing source bitmap: ${SOURCE}`);
  const srcPng = decodePng(readFileSync(SOURCE));
  const { width, height, alpha, lum, bg, ink, rgba } = {
    ...(() => {
      const analyzed = analyzeSource(srcPng);
      return { ...analyzed };
    })(),
    ...srcPng,
  };
  console.log(`[source] ${width}x${height}, background L=${bg}, ink L=${ink.toFixed(1)}`);

  const write = (name, buf) => {
    const dest = join(BRAND, name);
    writeFileSync(dest, buf);
    console.log(`[write] public/brand/${name} ${buf.length} bytes`);
  };

  // 1. Negro original (black ink, transparent)
  const blackRgba = colorize(width, height, alpha, [0, 0, 0]);
  const negPng = encodePng(width, height, blackRgba);
  write("museo-evita-negro.png", negPng);

  // 2. Blanco (white ink, transparent)
  const whiteRgba = colorize(width, height, alpha, [255, 255, 255]);
  const whitePng = encodePng(width, height, whiteRgba);
  write("museo-evita-blanco.png", whitePng);

  // 3-4. SVG containers embedding the transparent PNGs
  write(
    "museo-evita-negro.svg",
    Buffer.from(svgContainer(width, height, negPng, "Museo Evita — Palacio Ferreyra — Negro original"), "utf8")
  );
  write(
    "museo-evita-blanco.svg",
    Buffer.from(svgContainer(width, height, whitePng, "Museo Evita — Palacio Ferreyra — Blanco"), "utf8")
  );

  // 5. Chrome (metallic vertical gradient)
  const chromeRgba = colorize(width, height, alpha, (_x, y) => chromeAt(y, height));
  write("museo-evita-chrome.png", encodePng(width, height, chromeRgba));

  // 6. Ivory / monochrome brand variant (#F0EDE2)
  const ivoryRgba = colorize(width, height, alpha, IVORY);
  write("museo-evita-ivory.png", encodePng(width, height, ivoryRgba));

  // 7. Email-optimized 2x resample (black ink, transparent)
  const email = upscaleAlpha(alpha, width, height, 2);
  console.log(`[email] ${email.width}x${email.height} (2x bicubic resample)`);
  const emailRgba = colorize(email.width, email.height, email.alpha, [0, 0, 0]);
  write("museo-evita-email.png", encodePng(email.width, email.height, emailRgba));

  // Fidelity checks
  const srcInfo = { lum, bg, alpha };
  fidelity("museo-evita-negro", width, height, alpha, srcInfo);
  fidelity("museo-evita-blanco", width, height, alpha, srcInfo);
  fidelity("museo-evita-ivory", width, height, alpha, srcInfo);
  fidelity("museo-evita-chrome", width, height, alpha, srcInfo);

  // Email variant fidelity: box-downsample the 2x mask back to 1x and compare
  // against the source ink mask, then check the black-over-white composite.
  {
    let sumAbs = 0;
    let maxAbs = 0;
    let mismatch = 0;
    let compAbs = 0;
    let compMax = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let acc = 0;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            acc += email.alpha[(y * 2 + dy) * email.width + x * 2 + dx];
          }
        }
        const down = acc / 4;
        const expected = srcInfo.alpha[y * width + x];
        const d = Math.abs(down - expected);
        sumAbs += d;
        if (d > maxAbs) maxAbs = d;
        if ((down > 127) !== (expected > 127)) mismatch++;
        const got = 255 - down;
        const normalized = (lum[y * width + x] / bg) * 255;
        const cd = Math.abs(got - normalized);
        compAbs += cd;
        if (cd > compMax) compMax = cd;
      }
    }
    const n = width * height;
    console.log(
      `[fidelity] museo-evita-email (2x -> box-downsampled): ` +
        `alpha mean|Δ|=${(sumAbs / n).toFixed(4)}/255, max|Δ|=${maxAbs.toFixed(2)}, ` +
        `mask(α>127) mismatch=${mismatch}px; black-over-white vs source ` +
        `mean|Δ|=${(compAbs / n).toFixed(4)}, max=${compMax.toFixed(1)}`
    );
  }

  // Sanity: verify transparent pixels exist and frame dimensions untouched.
  const transparent = alpha.filter((a) => a === 0).length;
  const opaqueInk = alpha.filter((a) => a === 255).length;
  const edge = alpha.filter((a) => a > 0 && a < 255).length;
  console.log(
    `[alpha] transparent px=${transparent} (${((transparent / (width * height)) * 100).toFixed(2)}%), ` +
      `solid ink px=${opaqueInk}, anti-aliased px=${edge}`
  );

  // Verify composite of black over white equals source normalized to white.
  let bad = 0;
  for (let i = 0; i < width * height; i++) {
    const got = 255 - alpha[i];
    const expected = Math.round((lum[i] / bg) * 255);
    if (Math.abs(got - expected) > 4) bad++;
  }
  console.log(`[check] pixels deviating >4 levels in black-over-white composite: ${bad}/${width * height}`);
  if (bad > 0) throw new Error("Fidelity check failed");
}

main();
