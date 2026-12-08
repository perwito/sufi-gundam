import { ENGINE_CONFIG } from './shotScript.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws the top-center mood-aware caption pill onto a 2D canvas at 1080x1920 scale.
 */
export function drawCaptionOverlay(ctx, text, width = 1080, height = 1920, mood = 'edu') {
  if (!text) return;

  ctx.save();
  const fontSize = 40;
  const lineHeight = 56;
  ctx.font = `700 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = wrapText(ctx, text, width * 0.80);
  const startY = height * 0.125;

  const bgHex = mood === 'humor' ? '#E67E22' : mood === 'cta' ? '#0F5E3C' : '#39C939';

  lines.forEach((line, idx) => {
    const metrics = ctx.measureText(line);
    const pillW = metrics.width + 28;
    const pillH = lineHeight - 6;
    const cx = width / 2;
    const cy = startY + idx * lineHeight;

    ctx.fillStyle = bgHex;
    roundRect(ctx, cx - pillW / 2, cy - pillH / 2, pillW, pillH, 8);
    ctx.fill();

    if (mood === 'cta') {
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line, cx, cy + 1);
    ctx.shadowColor = 'transparent';
  });

  ctx.restore();
}

/**
 * Draws full IG Reels overlays (progress bar, series badge, mood caption, narration subtitle)
 */
export function drawIGOverlays(ctx, { episode, shot, t, width = 1080, height = 1920 }) {
  ctx.save();

  // 1. Top 4px gold episode progress bar
  const progress = Math.max(0, Math.min(1, t / episode.duration));
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, width, 6);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(0, 0, width * progress, 6);

  // 2. Top-left frosted series pill badge
  const badgeText = `SUFI GUNDAM • ${episode.episodeCode}`;
  ctx.font = '700 22px "Inter", "Segoe UI", system-ui, sans-serif';
  const bWidth = ctx.measureText(badgeText).width + 32;
  ctx.fillStyle = 'rgba(12, 16, 24, 0.72)';
  roundRect(ctx, 36, 48, bWidth, 44, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#F3E5AB';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 52, 71);
  ctx.restore();

  // 3. Top-center dynamic mood caption pill
  drawCaptionOverlay(ctx, shot.caption, width, height, shot.captionMood || 'edu');

  // 4. Bottom narration subtitle bar at 84% height (safe above IG Reels bottom chrome)
  if (shot.narration) {
    ctx.save();
    ctx.font = '600 28px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nLines = wrapText(ctx, shot.narration, width * 0.78);
    const lineH = 38;
    const boxH = nLines.length * lineH + 24;
    const boxW = Math.min(width * 0.86, Math.max(...nLines.map((l) => ctx.measureText(l).width)) + 44);
    const boxX = (width - boxW) / 2;
    const boxY = height * 0.84 - boxH / 2;

    ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
    roundRect(ctx, boxX, boxY, boxW, boxH, 14);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    nLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, boxY + 22 + idx * lineH + lineH * 0.25);
    });
    ctx.restore();
  }
}

/**
 * Deterministic frame-by-frame WebM capture at 24 fps (1080x1920) with muxed audio bus fallback
 */
export async function exportDeterministicWebM({
  webglCanvas,
  episode,
  renderAtTime,
  audioEngine,
  onProgress,
}) {
  const { width, height, fps } = ENGINE_CONFIG;
  const duration = episode.duration;
  const totalFrames = Math.round(duration * fps);

  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const ctx = compCanvas.getContext('2d');

  const videoStream = compCanvas.captureStream(0);
  const videoTrack = videoStream.getVideoTracks()[0];

  let combinedStream = videoStream;
  if (audioEngine) {
    try {
      const audioStream = audioEngine.getExportAudioStream();
      if (audioStream && audioStream.getAudioTracks().length > 0) {
        combinedStream = new MediaStream([...videoStream.getVideoTracks(), ...audioStream.getAudioTracks()]);
      }
    } catch (_) {
      combinedStream = videoStream;
    }
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  let recorder;
  try {
    recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 12_000_000 });
  } catch (_) {
    recorder = new MediaRecorder(videoStream, { mimeType, videoBitsPerSecond: 12_000_000 });
  }

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sufi_gundam_${episode.id}_${fps}fps.webm`;
      a.click();
      URL.revokeObjectURL(url);
      resolve();
    };
  });

  if (audioEngine) {
    audioEngine.resetTriggers();
    audioEngine.startMusicBed();
  }

  recorder.start();

  let prevT = -0.01;
  for (let frame = 0; frame <= totalFrames; frame++) {
    const t = Math.min(duration, frame / fps);
    const shot = renderAtTime(t);

    if (audioEngine && !audioEngine.muted) {
      audioEngine.update(prevT, t, episode.shots);
    }
    prevT = t;

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(webglCanvas, 0, 0, width, height);
    drawIGOverlays(ctx, { episode, shot, t, width, height });

    if (videoTrack && typeof videoTrack.requestFrame === 'function') {
      videoTrack.requestFrame();
    }

    if (onProgress) onProgress(frame, totalFrames);
    await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
  }

  recorder.stop();
  if (audioEngine) audioEngine.stopMusicBed();
  await donePromise;
}
