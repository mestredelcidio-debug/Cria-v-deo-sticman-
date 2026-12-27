import { renderStoryScene } from './storyRenderer';
import { STORY_DURATION_SEC, getActiveCaption } from './storyTimeline';

export interface ExportVideoOptions {
  audioUrl: string;
  includeCaptions: boolean;
  onProgress: (progress01: number, currentSec: number) => void;
  signal: AbortSignal;
}

export interface ExportedVideoResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
}

function pickSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];

  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function drawExportCaption(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number
) {
  const cap = getActiveCaption(timeSec);
  if (!cap) return;

  const text = cap.text;
  const emphasis = cap.emphasis;

  ctx.save();
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  const maxBoxWidth = Math.min(width - 96, 860);
  const paddingX = 28;
  const paddingY = 14;
  const lineHeight = 36;

  // Word wrap if needed
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  for (const w of words) {
    const test = currentLine ? `${currentLine} ${w}` : w;
    if (ctx.measureText(test).width > maxBoxWidth - paddingX * 2 && currentLine) {
      lines.push(currentLine);
      currentLine = w;
    } else {
      currentLine = test;
    }
  }
  if (currentLine) lines.push(currentLine);

  const longestLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const boxW = longestLineW + paddingX * 2;
  const boxH = lines.length * lineHeight + paddingY * 2 - 4;
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - 38;

  ctx.fillStyle = 'rgba(23, 23, 23, 0.9)';
  ctx.strokeStyle = 'rgba(38, 38, 38, 1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  const empLower = emphasis?.toLowerCase() ?? '';

  lines.forEach((line, idx) => {
    const lineY = boxY + paddingY + lineHeight * (idx + 0.5) - 2;
    const lineW = ctx.measureText(line).width;
    let cursorX = (width - lineW) / 2;

    const matchIdx = empLower ? line.toLowerCase().indexOf(empLower) : -1;
    if (matchIdx === -1) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(line, cursorX, lineY);
    } else {
      const before = line.slice(0, matchIdx);
      const match = line.slice(matchIdx, matchIdx + emphasis!.length);
      const after = line.slice(matchIdx + emphasis!.length);

      ctx.textAlign = 'left';
      if (before) {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(before, cursorX, lineY);
        cursorX += ctx.measureText(before).width;
      }
      ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(match, cursorX, lineY);
      cursorX += ctx.measureText(match).width;

      if (after) {
        ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(after, cursorX, lineY);
      }
    }
  });

  ctx.restore();
}

export async function exportAnimationVideo(
  options: ExportVideoOptions
): Promise<ExportedVideoResult> {
  const { audioUrl, includeCaptions, onProgress, signal } = options;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Seu navegador não suporta gravação de vídeo.');
  }

  const width = 1280;
  const height = 720;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas para exportação.');
  }

  // Decode audio cleanly into Web Audio buffer
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  let audioBuffer: AudioBuffer | null = null;
  try {
    const res = await fetch(audioUrl, { signal });
    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      audioBuffer = await audioCtx.decodeAudioData(arrayBuf);
    }
  } catch (err) {
    if (signal.aborted) {
      await audioCtx.close();
      throw err;
    }
    // Continue even if audio fetch fails
  }

  if (signal.aborted) {
    await audioCtx.close();
    throw new DOMException('Cancelado', 'AbortError');
  }

  // Draw initial frame before capturing stream
  renderStoryScene(ctx, { width, height, timeSec: 0 });
  if (includeCaptions) {
    drawExportCaption(ctx, width, height, 0);
  }

  const canvasStream = canvas.captureStream(30);
  const audioDest = audioCtx.createMediaStreamDestination();
  let audioSource: AudioBufferSourceNode | null = null;

  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (audioBuffer) {
    const src = audioCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(audioDest);
    audioSource = src;
    tracks.push(...audioDest.stream.getAudioTracks());
  }

  const combinedStream = new MediaStream(tracks);
  const { mimeType, ext } = pickSupportedMimeType();

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 5_000_000,
    audioBitsPerSecond: 128_000,
  };
  if (mimeType) {
    recorderOptions.mimeType = mimeType;
  }

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return new Promise<ExportedVideoResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      try {
        audioSource?.stop();
      } catch {
        // ignore if already stopped
      }
      combinedStream.getTracks().forEach((t) => t.stop());
      void audioCtx.close();
    };

    const onAbort = () => {
      if (finished) return;
      finished = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
      reject(new DOMException('Cancelado', 'AbortError'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', onAbort);
      cleanup();
      reject(new Error('Erro durante a gravação do vídeo.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', onAbort);
      cleanup();

      const finalMime = recorder.mimeType || mimeType || 'video/webm';
      const finalExt = finalMime.includes('mp4') ? 'mp4' : ext;
      const blob = new Blob(chunks, { type: finalMime });
      const url = URL.createObjectURL(blob);
      resolve({
        blob,
        url,
        filename: `nao-se-entregue.${finalExt}`,
        mimeType: finalMime,
      });
    };

    const startAudioTime = audioCtx.currentTime;
    recorder.start(250);
    if (audioSource) {
      audioSource.start(0);
    }

    const step = () => {
      if (finished || signal.aborted) return;
      const elapsed = Math.max(0, audioCtx.currentTime - startAudioTime);
      const clampedTime = Math.min(STORY_DURATION_SEC, elapsed);

      renderStoryScene(ctx, { width, height, timeSec: clampedTime });
      if (includeCaptions) {
        drawExportCaption(ctx, width, height, clampedTime);
      }

      onProgress(Math.min(1, clampedTime / STORY_DURATION_SEC), clampedTime);

      if (elapsed >= STORY_DURATION_SEC) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}
