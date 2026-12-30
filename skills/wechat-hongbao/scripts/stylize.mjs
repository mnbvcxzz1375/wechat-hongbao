// v4.0 Pure-Node pixel-level artistic stylization shaders for hero subjects (RGBA PNG buffers).
// Gives zero-AI local compositions authentic medium-specific color grading, print textures & tonal unity.
import sharp from 'sharp';

function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); }

function hashNoise(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

export async function stylizeSubject(rgbaPngBuf, style) {
  if (!style || style === 'arch' || style === 'crimson' || style === 'starlight' || style === 'jade' || style === 'velvet') {
    return rgbaPngBuf;
  }

  // Fast sharp pre-adjustments for certain styles
  if (style === 'riso-pop') {
    const { data, info } = await sharp(rgbaPngBuf)
      .modulate({ saturation: 1.32, brightness: 1.03 })
      .linear(1.16, -16)
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 10) continue;
        // Subtle Risograph print dot-grain
        const g = (hashNoise(x, y) - 0.5) * 16;
        data[i] = clamp(data[i] + g);
        data[i + 1] = clamp(data[i + 1] + g);
        data[i + 2] = clamp(data[i + 2] + g * 0.8);
      }
    }
    return sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  }

  if (style === 'velvet-minimal' || style === 'velvet-luxury') {
    // Warm Rembrandt studio editorial lighting & richer velvet depth
    return sharp(rgbaPngBuf)
      .modulate({ saturation: 0.94, brightness: 0.98 })
      .linear(1.12, -10)
      .tint({ r: 255, g: 244, b: 235 })
      .png().toBuffer();
  }

  if (style === 'swiss-grid' || style === 'swiss-brutal') {
    return sharp(rgbaPngBuf)
      .modulate({ saturation: 1.08, brightness: 1.02 })
      .linear(1.18, -18)
      .sharpen({ sigma: 1.1 })
      .png().toBuffer();
  }

  if (style === 'stained-glass') {
    return sharp(rgbaPngBuf)
      .modulate({ saturation: 1.38, brightness: 1.02 })
      .linear(1.15, -14)
      .png().toBuffer();
  }

  if (style === 'paper-cut') {
    return sharp(rgbaPngBuf)
      .modulate({ saturation: 1.12, brightness: 1.04 })
      .linear(1.1, -8)
      .png().toBuffer();
  }

  if (style === 'manga-ink') {
    // Keep vibrant comic pops crisp; boost line contrast slightly
    return sharp(rgbaPngBuf)
      .modulate({ saturation: 1.15 })
      .linear(1.12, -12)
      .sharpen({ sigma: 1.0 })
      .png().toBuffer();
  }

  const { data, info } = await sharp(rgbaPngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const out = Buffer.from(data);

  if (style === 'cyanotype') {
    // 19th-century Prussian Blue photographic cyanotype exposure (#081d46 -> #225fa6 -> #f4efe4)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const luma = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        // S-curve contrast for crisp photographic exposure
        const t = Math.max(0, Math.min(1, (luma - 0.08) / 0.86));
        const s = t * t * (3 - 2 * t);
        const grain = (hashNoise(x, y) - 0.5) * 14;
        let r, g, b;
        if (s < 0.55) {
          const u = s / 0.55;
          r = 10 + u * (38 - 10);
          g = 32 + u * (102 - 32);
          b = 84 + u * (174 - 84);
        } else {
          const u = (s - 0.55) / 0.45;
          r = 38 + u * (246 - 38);
          g = 102 + u * (241 - 102);
          b = 174 + u * (228 - 174);
        }
        out[i] = clamp(r + grain);
        out[i + 1] = clamp(g + grain);
        out[i + 2] = clamp(b + grain * 0.7);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  }

  if (style === 'woodblock') {
    // Neo-Chinese carved woodblock duotone/tritone: charcoal ink + warm cinnabar midtones + aged rice paper highlights
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
        const luma = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) / 255;
        const warmBias = Math.max(0, (r0 - b0) / 255);
        const grain = (hashNoise(x, y) - 0.5) * 18;
        // Soft woodblock tonal stepping while preserving crisp detail
        const t = Math.max(0, Math.min(1, (luma - 0.06) / 0.88));
        let r, g, b;
        if (t < 0.36) {
          const u = t / 0.36;
          r = 22 + u * 60 + warmBias * 40;
          g = 18 + u * 26;
          b = 17 + u * 20;
        } else if (t < 0.72) {
          const u = (t - 0.36) / 0.36;
          // Rich vermilion-terracotta woodblock ink midtone
          r = 165 + u * (232 - 165) + warmBias * 25;
          g = 52 + u * (135 - 52);
          b = 36 + u * (92 - 36);
        } else {
          const u = (t - 0.72) / 0.28;
          // Aged warm ivory rice paper highlight
          r = 232 + u * (250 - 232);
          g = 178 + u * (238 - 178);
          b = 136 + u * (212 - 136);
        }
        out[i] = clamp(r + grain);
        out[i + 1] = clamp(g + grain * 0.8);
        out[i + 2] = clamp(b + grain * 0.7);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).sharpen({ sigma: 1.2 }).png().toBuffer();
  }

  if (style === 'ink-xuan') {
    // Contemporary Xuan-paper ink wash: stark charcoal ink + rice paper + selective red pigment retention
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
        const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        const c = clamp((luma - 128) * 1.28 + 132);
        const redDom = Math.max(0, Math.min(1, (r0 - Math.max(g0, b0) - 24) / 90));
        const grain = (hashNoise(x, y) - 0.5) * 12;
        out[i] = clamp(c * (1 - redDom * 0.55) + 225 * redDom * 0.55 + grain);
        out[i + 1] = clamp((c * 0.98) * (1 - redDom * 0.72) + 46 * redDom * 0.72 + grain);
        out[i + 2] = clamp((c * 0.94) * (1 - redDom * 0.76) + 34 * redDom * 0.76 + grain);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  }

  if (style === 'acid-chrome') {
    // Cyber Y2K liquid silver-chrome high-contrast metallic sheen
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
        const luma = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) / 255;
        // Metallic specular curve
        const m = Math.max(0, Math.min(1, Math.pow(luma, 0.92) * 1.25 - 0.1));
        const silver = m * 255;
        // Blend 68% cool metallic silver + 32% original vivid color so subject stays recognizable
        out[i] = clamp(silver * 0.66 + r0 * 0.34);
        out[i + 1] = clamp(silver * 0.69 + g0 * 0.31);
        out[i + 2] = clamp(Math.min(255, silver * 0.76 + 14) + b0 * 0.24);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).sharpen({ sigma: 1.2 }).png().toBuffer();
  }

  if (style === 'vapor-vhs') {
    // 80s Synthwave VHS: chromatic RGB horizontal shift + CRT scanlines + vivid magenta/cyan highlights
    const shift = Math.max(3, Math.round(W * 0.008));
    for (let y = 0; y < H; y++) {
      const scan = (y % 4 === 0) ? 0.87 : 1.02;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const xr = Math.min(W - 1, x + shift);
        const xb = Math.max(0, x - shift);
        const ir = (y * W + xr) * 4;
        const ib = (y * W + xb) * 4;
        const rVal = data[ir + 3] > 20 ? data[ir] : data[i];
        const bVal = data[ib + 3] > 20 ? data[ib + 2] : data[i + 2];
        out[i] = clamp((rVal * 1.15 + 14) * scan);
        out[i + 1] = clamp((data[i + 1] * 0.96) * scan);
        out[i + 2] = clamp((bVal * 1.18 + 20) * scan);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  }

  if (style === 'film-35mm') {
    // Wong Kar-wai 35mm Kodak Vision3 500T split-tone: emerald shadows, warm amber-crimson highlights, analog film grain
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] < 8) continue;
        const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
        const luma = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) / 255;
        const grain = (hashNoise(x, y) - 0.5) * 18;
        const shadow = 1 - luma;
        out[i] = clamp(r0 * 1.08 + luma * 16 - shadow * 12 + grain);
        out[i + 1] = clamp(g0 * 1.02 + shadow * 14 + grain);
        out[i + 2] = clamp(b0 * 0.90 + shadow * 8 + grain);
      }
    }
    return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  }

  return rgbaPngBuf;
}
