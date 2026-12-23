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
  fallbackPosterImage: HTMLImageElement | null;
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

  // Distinct gentle camera movement per scene so even 1 image feels cinematic across 4 beats
  const moves = [
    { s0: 1.02, s1: 1.12, dx: 12, dy: -8 },
    { s0: 1.12, s1: 1.04, dx: -14, dy: 6 },
    { s0: 1.05, s1: 1.15, dx: 10, dy: 10 },
    { s0: 1.10, s1: 1.02, dx: -10, dy: -6 },
  ];
  const m = moves[sceneIdx % moves.length];
  const scale = m.s0 + (m.s1 - m.s0) * progress;
  const scaledW = drawW * scale;
  const scaledH = drawH * scale;
  const panX = m.dx * (progress - 0.5);
  const panY = m.dy * (progress - 0.5);
  const x = (width - scaledW) / 2 + panX;
  const y = (height - scaledH) / 2 + panY;

  ctx.drawImage(img, x, y, scaledW, scaledH);
}

function drawWarmFallbackGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: TemplateScene,
  progress: number,
) {
  const grad = ctx.createLinearGradient(0, 0, width * 0.35, height);
  grad.addColorStop(0, scene.bgGradient[0]);
  grad.addColorStop(0.55, scene.bgGradient[1]);
  grad.addColorStop(1, scene.bgGradient[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const spotY = height * (0.34 + 0.06 * Math.sin(progress * Math.PI));
  const radial = ctx.createRadialGradient(width * 0.5, spotY, 16, width * 0.5, spotY, width * 0.85);
  radial.addColorStop(0, `${scene.accentColor}44`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);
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
    fallbackPosterImage,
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
  const activeImg = sceneImages[sceneIndex] || fallbackPosterImage;

  ctx.clearRect(0, 0, width, height);

  if (activeImg && activeImg.complete && activeImg.naturalWidth > 0) {
    drawCoverImage(ctx, activeImg, width, height, sceneProgress, sceneIndex);
  } else {
    drawWarmFallbackGradient(ctx, width, height, scene, sceneProgress);
  }

  // Subtle warm film light-sweep flash on scene transitions (first 0.14 of scene)
  if (sceneProgress < 0.14) {
    const flashAlpha = (1 - sceneProgress / 0.14) * 0.16;
    ctx.fillStyle = `rgba(255, 240, 224, ${flashAlpha})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Cinematic top & bottom legibility scrim
  const topScrim = ctx.createLinearGradient(0, 0, 0, height * 0.25);
  topScrim.addColorStop(0, 'rgba(12, 9, 8, 0.72)');
  topScrim.addColorStop(1, 'rgba(12, 9, 8, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, height * 0.25);

  const botScrim = ctx.createLinearGradient(0, height * 0.48, 0, height);
  botScrim.addColorStop(0, 'rgba(12, 9, 8, 0)');
  botScrim.addColorStop(0.5, 'rgba(12, 9, 8, 0.58)');
  botScrim.addColorStop(1, 'rgba(10, 7, 6, 0.92)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, height * 0.48, width, height * 0.52);

  // Top segmented scene progress bars
  const barGap = 6;
  const padX = 24;
  const barCount = template.scenes.length;
  const barW = (width - padX * 2 - barGap * (barCount - 1)) / barCount;
  for (let i = 0; i < barCount; i++) {
    const bx = padX + i * (barW + barGap);
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    ctx.roundRect(bx, 18, barW, 4, 2);
    ctx.fill();

    let fillRatio = 0;
    if (i < sceneIndex) fillRatio = 1;
    else if (i === sceneIndex) fillRatio = sceneProgress;

    if (fillRatio > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(bx, 18, Math.max(4, barW * fillRatio), 4, 2);
      ctx.fill();
    }
  }

  // Top-left frosted category / store pill (authentic 帧火 style)
  const topLabel =
    storeName && storeName !== '默认门店'
      ? `${storeName}${poiAddress ? ` · ${poiAddress}` : ''}`
      : template.category;
  ctx.font = '600 15px "Noto Sans SC", "PingFang SC", sans-serif';
  const badgeTextW = Math.min(width - 132, ctx.measureText(topLabel).width + 32);
  ctx.fillStyle = 'rgba(18, 14, 13, 0.56)';
  ctx.beginPath();
  ctx.roundRect(24, 38, badgeTextW, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, 40, 55, badgeTextW - 28);

  if (showShotBadge) {
    const shotPill = `第 ${sceneIndex + 1}/${barCount} 镜`;
    ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    const sw = ctx.measureText(shotPill).width + 22;
    ctx.fillStyle = 'rgba(18, 14, 13, 0.56)';
    ctx.beginPath();
    ctx.roundRect(width - 24 - sw, 38, sw, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = scene.accentColor;
    ctx.textAlign = 'center';
    ctx.fillText(shotPill, width - 24 - sw / 2, 55);
  }

  // Kinetic subtitle entrance
  const entrance = Math.min(1, sceneProgress / 0.16);
  const eased = 1 - Math.pow(1 - entrance, 3);
  const slideOffset = (1 - eased) * 16;

  const lineText = (subtitles[sceneIndex] || scene.subtitle).trim();
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * eased;

  if (captionStyle === 'viral') {
    ctx.font = '800 34px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 80, 3);
    const startY = height * 0.67 - (lines.length - 1) * 24 + slideOffset;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      const ly = startY + idx * 48;
      ctx.lineWidth = 9;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(14, 10, 8, 0.94)';
      ctx.strokeText(ln, width / 2, ly);
      ctx.fillStyle = idx === 0 ? '#FFFFFF' : '#FFD166';
      ctx.fillText(ln, width / 2, ly);
    });
  } else if (captionStyle === 'promo') {
    ctx.font = '800 30px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 100, 3);
    const boxH = lines.length * 44 + 28;
    const boxY = height * 0.63 + slideOffset;
    ctx.fillStyle = '#FF421E';
    ctx.beginPath();
    ctx.roundRect(36, boxY, width - 72, boxH, 16);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, width / 2, boxY + 36 + idx * 42);
    });
  } else {
    ctx.font = '700 29px "Noto Sans SC", "PingFang SC", sans-serif';
    const lines = wrapChineseLines(ctx, lineText, width - 92, 3);
    const startY = height * 0.68 - (lines.length - 1) * 20 + slideOffset;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = scene.accentColor;
    ctx.fillRect(34, startY - 20, 4, lines.length * 42 + 6);
    ctx.fillStyle = '#FFFFFF';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 50, startY + idx * 42);
    });
  }
  ctx.restore();

  // Bottom title + offer strip
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
  ctx.fillText(title.trim() || template.title, 28, height - 92, width - 56);

  const effectiveOffer =
    offerText.trim() || scene.subCaption || template.defaultOffer;
  ctx.fillStyle = 'rgba(255, 248, 242, 0.86)';
  ctx.font = '500 16px "Noto Sans SC", sans-serif';
  ctx.fillText(effectiveOffer, 28, height - 60, width - 56);

  if (poiAddress.trim() || storeName !== '默认门店') {
    const loc = poiAddress.trim() ? `${storeName} · ${poiAddress}` : storeName;
    ctx.font = '600 13px "Noto Sans SC", sans-serif';
    const lw = Math.min(width - 56, ctx.measureText(loc).width + 32);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(28, height - 44, lw, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#FFD166';
    ctx.fillText(loc, 42, height - 25, lw - 24);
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
    scrim.addColorStop(0, 'rgba(14,10,8,0.42)');
    scrim.addColorStop(0.5, 'rgba(14,10,8,0.28)');
    scrim.addColorStop(1, 'rgba(12,8,6,0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, bgColors[0]);
    grad.addColorStop(1, bgColors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  const pillText =
    storeName && storeName !== '默认门店' ? `${storeName} · 同城热推` : '同城热推必看';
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

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 62px "Noto Sans SC", "PingFang SC", sans-serif';
  const lines = wrapChineseLines(ctx, title.trim() || '同城必打卡招牌', W - 112, 3);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 56, 234 + idx * 80);
  });

  ctx.fillStyle = 'rgba(16, 11, 9, 0.72)';
  ctx.beginPath();
  ctx.roundRect(56, H - 178, W - 112, 96, 18);
  ctx.fill();
  ctx.strokeStyle = `${accent}99`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '800 30px "Noto Sans SC", "PingFang SC", sans-serif';
  ctx.fillText(offerText.trim() || '到店享专属团购优惠', 82, H - 130, W - 164);
}
