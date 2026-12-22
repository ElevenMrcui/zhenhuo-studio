import type { CaptionStyleKey, TemplateScene, VideoTemplate } from '../types';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  template: VideoTemplate;
  title: string;
  offerText: string;
  storeName: string;
  poiAddress: string;
  subtitles: string[];
  captionStyle: CaptionStyleKey;
  sceneImages: (HTMLImageElement | null)[];
  elapsedSec: number;
  showShotBadge?: boolean;
}

function wrapChineseLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const chars = Array.from(text.trim());
  if (chars.length === 0) return [];
  const lines: string[] = [];
  let cur = '';
  for (const ch of chars) {
    if (ctx.measureText(cur + ch).width > maxWidth && cur) {
      lines.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  if (cur) lines.push(cur);

  // Prevent ugly 1-2 char orphan trailing lines by borrowing 1-2 chars from previous line
  if (lines.length >= 2) {
    const last = Array.from(lines[lines.length - 1]);
    const prev = Array.from(lines[lines.length - 2]);
    if (last.length <= 2 && prev.length >= 5) {
      const moved = prev.splice(prev.length - 2, 2);
      lines[lines.length - 2] = prev.join('');
      lines[lines.length - 1] = [...moved, ...last].join('');
    }
  }

  return lines.slice(0, maxLines);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  progress: number,
  sceneIdx: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = width / height;

  let drawW = width;
  let drawH = height;
  if (imgRatio > canvasRatio) {
    drawH = height;
    drawW = height * imgRatio;
  } else {
    drawW = width;
    drawH = width / imgRatio;
  }

  // Smooth Ken Burns zoom & gentle drift
  const scale = 1.04 + progress * 0.08;
  const scaledW = drawW * scale;
  const scaledH = drawH * scale;
  const panDir = sceneIdx % 2 === 0 ? 1 : -1;
  const panX = panDir * (progress - 0.5) * 18;
  const x = (width - scaledW) / 2 + panX;
  const y = (height - scaledH) / 2;

  ctx.drawImage(img, x, y, scaledW, scaledH);
}

function drawEditorialBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: TemplateScene,
  progress: number,
  sceneIdx: number,
) {
  const grad = ctx.createLinearGradient(0, 0, width * 0.35, height);
  grad.addColorStop(0, scene.bgGradient[0]);
  grad.addColorStop(0.52, scene.bgGradient[1]);
  grad.addColorStop(1, scene.bgGradient[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Moving studio spotlight glow
  const spotX = width * (0.35 + 0.3 * Math.sin(progress * Math.PI + sceneIdx));
  const spotY = height * (0.30 + 0.08 * Math.cos(progress * Math.PI));
  const radial = ctx.createRadialGradient(spotX, spotY, 16, spotX, spotY, width * 0.85);
  radial.addColorStop(0, `${scene.accentColor}44`);
  radial.addColorStop(0.55, `${scene.accentColor}14`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural studio framing lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Gentle geometric focal emblem in upper-center
  const cx = width * 0.5;
  const cy = height * 0.36;
  const ringR = 88 + Math.sin(progress * Math.PI) * 8;

  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = `${scene.accentColor}40`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, ringR * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm floating ember / bokeh orbs
  for (let i = 0; i < 9; i++) {
    const seed = i * 1.37 + sceneIdx * 2.1;
    const px = ((Math.sin(seed * 3.1) * 0.5 + 0.5) * 0.8 + 0.1) * width;
    const baseY = ((Math.cos(seed * 2.3) * 0.5 + 0.5) * 0.72 + 0.14) * height;
    const py = baseY - progress * (24 + (i % 4) * 14);
    const radius = 2.5 + (i % 3) * 2.2;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? `${scene.accentColor}55` : 'rgba(255,244,230,0.22)';
    ctx.fill();
  }

  // Subtle scene number watermark inside center ring
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = '700 16px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.shotLabel, cx, cy - 10);

  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.font = '500 13px "Noto Sans SC", sans-serif';
  const tipLines = wrapChineseLines(ctx, scene.shotGuide, 210, 2);
  tipLines.forEach((ln, idx) => {
    ctx.fillText(ln, cx, cy + 16 + idx * 20);
  });

  ctx.restore();
}

export function renderVideoFrame(params: RenderFrameParams): {
  sceneIndex: number;
  sceneProgress: number;
} {
  const {
    ctx,
    width,
    height,
    template,
    title,
    offerText,
    storeName,
    poiAddress,
    subtitles,
    captionStyle,
    sceneImages,
    elapsedSec,
    showShotBadge = true,
  } = params;

  const totalDur = Math.max(
    1,
    template.scenes.reduce((acc, s) => acc + s.durationSec, 0),
  );
  const t = ((elapsedSec % totalDur) + totalDur) % totalDur;

  let acc = 0;
  let sceneIndex = 0;
  let sceneProgress = 0;
  for (let i = 0; i < template.scenes.length; i++) {
    const dur = template.scenes[i].durationSec;
    if (t < acc + dur || i === template.scenes.length - 1) {
      sceneIndex = i;
      sceneProgress = Math.min(1, Math.max(0, (t - acc) / Math.max(0.01, dur)));
      break;
    }
    acc += dur;
  }

  const scene = template.scenes[sceneIndex];
  const img = sceneImages[sceneIndex] || null;

  ctx.clearRect(0, 0, width, height);

  if (img && img.complete && img.naturalWidth > 0) {
    drawCoverImage(ctx, img, width, height, sceneProgress, sceneIndex);
  } else {
    drawEditorialBackdrop(ctx, width, height, scene, sceneProgress, sceneIndex);
  }

  // Cinematic top & bottom legibility scrim
  const topScrim = ctx.createLinearGradient(0, 0, 0, height * 0.28);
  topScrim.addColorStop(0, 'rgba(14, 10, 8, 0.72)');
  topScrim.addColorStop(1, 'rgba(14, 10, 8, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, height * 0.28);

  const botScrim = ctx.createLinearGradient(0, height * 0.52, 0, height);
  botScrim.addColorStop(0, 'rgba(14, 10, 8, 0)');
  botScrim.addColorStop(0.55, 'rgba(14, 10, 8, 0.62)');
  botScrim.addColorStop(1, 'rgba(12, 8, 6, 0.92)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, height * 0.52, width, height * 0.48);

  // Top segmented scene progress bars
  const barGap = 6;
  const padX = 28;
  const barCount = template.scenes.length;
  const barW = (width - padX * 2 - barGap * (barCount - 1)) / barCount;
  for (let i = 0; i < barCount; i++) {
    const bx = padX + i * (barW + barGap);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(bx, 20, barW, 4, 2);
    ctx.fill();

    let fillRatio = 0;
    if (i < sceneIndex) fillRatio = 1;
    else if (i === sceneIndex) fillRatio = sceneProgress;

    if (fillRatio > 0) {
      ctx.fillStyle = '#FFF9F5';
      ctx.beginPath();
      ctx.roundRect(bx, 20, Math.max(4, barW * fillRatio), 4, 2);
      ctx.fill();
    }
  }

  // Top-left category / store badge
  const topLabel =
    storeName && storeName !== '默认门店'
      ? `${storeName}${poiAddress ? ` · ${poiAddress}` : ''}`
      : template.category;
  ctx.font = '600 15px "Noto Sans SC", "PingFang SC", sans-serif';
  const badgeTextW = Math.min(width - 130, ctx.measureText(topLabel).width + 32);
  ctx.fillStyle = 'rgba(20, 15, 13, 0.58)';
  ctx.beginPath();
  ctx.roundRect(28, 42, badgeTextW, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FFF7F0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, 44, 59, badgeTextW - 28);

  // Top-right shot counter badge
  if (showShotBadge) {
    const shotPill = `第 ${sceneIndex + 1}/${barCount} 镜`;
    ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    const sw = ctx.measureText(shotPill).width + 24;
    ctx.fillStyle = 'rgba(20, 15, 13, 0.58)';
    ctx.beginPath();
    ctx.roundRect(width - 28 - sw, 42, sw, 34, 17);
    ctx.fill();
    ctx.fillStyle = scene.accentColor;
    ctx.textAlign = 'center';
    ctx.fillText(shotPill, width - 28 - sw / 2, 59);
  }

  // Entrance ease for subtitles
  const entrance = Math.min(1, sceneProgress / 0.18);
  const easedY = (1 - Math.pow(1 - entrance, 3)) * 1;
  const slideOffset = (1 - easedY) * 18;

  // Dynamic kinetic subtitle
  const lineText = (subtitles[sceneIndex] || scene.subtitle).trim();
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * easedY;

  if (captionStyle === 'viral') {
    ctx.font = '800 34px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 84, 3);
    const startY = height * 0.65 - (lines.length - 1) * 24 + slideOffset;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      const ly = startY + idx * 48;
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(18, 11, 9, 0.92)';
      ctx.strokeText(ln, width / 2, ly);
      ctx.fillStyle = idx === 0 ? '#FFFDF9' : scene.accentColor;
      ctx.fillText(ln, width / 2, ly);
    });
  } else if (captionStyle === 'promo') {
    ctx.font = '800 30px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 104, 3);
    const boxH = lines.length * 44 + 28;
    const boxY = height * 0.61 + slideOffset;
    ctx.fillStyle = scene.accentColor;
    ctx.beginPath();
    ctx.roundRect(38, boxY, width - 76, boxH, 16);
    ctx.fill();

    ctx.fillStyle = '#19120E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, width / 2, boxY + 36 + idx * 42);
    });
  } else {
    // editorial clean cinema bar
    ctx.font = '700 29px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 96, 3);
    const startY = height * 0.66 - (lines.length - 1) * 20 + slideOffset;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = scene.accentColor;
    ctx.fillRect(36, startY - 20, 4, lines.length * 42 + 6);
    ctx.fillStyle = '#FFFDF9';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 52, startY + idx * 42);
    });
  }
  ctx.restore();

  // Bottom title + offer strip
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFDF9';
  ctx.font = '800 24px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
  ctx.fillText(title.trim() || template.title, 32, height - 96, width - 64);

  const effectiveOffer =
    offerText.trim() || scene.subCaption || template.defaultOffer;
  ctx.fillStyle = 'rgba(255, 245, 236, 0.82)';
  ctx.font = '500 16px "Noto Sans SC", sans-serif';
  ctx.fillText(effectiveOffer, 32, height - 64, width - 64);

  // Bottom location / CTA footer bar
  if (poiAddress.trim() || storeName !== '默认门店') {
    const loc = poiAddress.trim()
      ? `${storeName} · ${poiAddress}`
      : storeName;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(32, height - 46, Math.min(width - 64, ctx.measureText(loc).width + 34), 28, 8);
    ctx.fill();
    ctx.fillStyle = scene.accentColor;
    ctx.font = '600 13px "Noto Sans SC", sans-serif';
    ctx.fillText(loc, 46, height - 27, width - 90);
  }

  return { sceneIndex, sceneProgress };
}

export function renderCoverPoster(params: {
  canvas: HTMLCanvasElement;
  title: string;
  offerText: string;
  storeName: string;
  bgColors: [string, string];
  accent: string;
  photo: HTMLImageElement | null;
}): void {
  const { canvas, title, offerText, storeName, bgColors, accent, photo } = params;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  if (photo && photo.complete && photo.naturalWidth > 0) {
    drawCoverImage(ctx, photo, W, H, 0.25, 0);
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(18,12,10,0.46)');
    scrim.addColorStop(0.5, 'rgba(18,12,10,0.38)');
    scrim.addColorStop(1, 'rgba(14,9,7,0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, bgColors[0]);
    grad.addColorStop(1, bgColors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const rad = ctx.createRadialGradient(W * 0.5, H * 0.34, 16, W * 0.5, H * 0.34, W * 0.8);
    rad.addColorStop(0, `${accent}36`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
  }

  // Editorial inner frame
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Store pill
  const pillText = storeName && storeName !== '默认门店' ? `${storeName} · 同城热推` : '同城热推必看';
  ctx.font = '800 26px "Noto Sans SC", "PingFang SC", sans-serif';
  const pillW = Math.min(W - 112, ctx.measureText(pillText).width + 52);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(56, 70, pillW, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#1B130F';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, 82, 98, pillW - 44);

  // Main headline
  ctx.fillStyle = '#FFFDF9';
  ctx.font = '900 62px "Noto Sans SC", "PingFang SC", sans-serif';
  const lines = wrapChineseLines(ctx, title.trim() || '同城必打卡招牌', W - 112, 3);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 56, 224 + idx * 80);
  });

  // Bottom offer strip
  ctx.fillStyle = 'rgba(16, 11, 9, 0.68)';
  ctx.beginPath();
  ctx.roundRect(56, H - 178, W - 112, 96, 18);
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '800 30px "Noto Sans SC", "PingFang SC", sans-serif';
  ctx.fillText(offerText.trim() || '到店享专属团购优惠', 82, H - 130, W - 164);
}
