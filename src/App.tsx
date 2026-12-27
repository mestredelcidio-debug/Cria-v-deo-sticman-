/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Subtitles, Download, X } from 'lucide-react';
import {
  SCENE_CHAPTERS,
  STORY_DURATION_SEC,
  getActiveCaption,
  getActiveChapter,
} from './animation/storyTimeline';
import { renderStoryScene } from './animation/storyRenderer';
import { exportAnimationVideo, ExportedVideoResult } from './animation/videoExporter';

const AUDIO_SRC = '/assets/audio_discurso.mp3';

const SPEED_OPTIONS = [
  { value: 0.75, label: '0,75×' },
  { value: 1, label: '1×' },
  { value: 1.25, label: '1,25×' },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function renderCaptionText(text: string, emphasis?: string): ReactNode {
  if (!emphasis) return text;
  const idx = text.toLowerCase().indexOf(emphasis.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + emphasis.length);
  const after = text.slice(idx + emphasis.length);
  return (
    <>
      {before}
      <span className="text-cyan-400 font-semibold">{match}</span>
      {after}
    </>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedVideo, setExportedVideo] = useState<ExportedVideoResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const timeRef = useRef(0);
  const isPlayingRef = useRef(false);
  const speedRef = useRef(1);
  const lastFrameRef = useRef<number | null>(null);
  const viewportRef = useRef({ width: 960, height: 540 });

  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (exportedVideo?.url) {
        URL.revokeObjectURL(exportedVideo.url);
      }
    };
  }, [exportedVideo]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const drawCurrentFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = viewportRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    renderStoryScene(ctx, {
      width,
      height,
      timeSec: timeRef.current,
    });
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      viewportRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      drawCurrentFrame();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [drawCurrentFrame]);

  useEffect(() => {
    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSec = Math.min((now - lastFrameRef.current) / 1000, 0.1);
      lastFrameRef.current = now;

      const audio = audioRef.current;
      if (isPlayingRef.current) {
        if (audio && !audio.paused && !audio.ended) {
          timeRef.current = Math.min(STORY_DURATION_SEC, audio.currentTime);
        } else if (audioError) {
          const next = timeRef.current + deltaSec * speedRef.current;
          if (next >= STORY_DURATION_SEC) {
            timeRef.current = STORY_DURATION_SEC;
            isPlayingRef.current = false;
            setIsPlaying(false);
          } else {
            timeRef.current = next;
          }
        }
        setCurrentTime(timeRef.current);
      }

      drawCurrentFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [drawCurrentFrame, audioError]);

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    setHasStarted(true);
    setAudioError(false);

    if (timeRef.current >= STORY_DURATION_SEC - 0.15) {
      timeRef.current = 0;
      setCurrentTime(0);
      if (audio) audio.currentTime = 0;
    }

    if (audio) {
      audio.playbackRate = speedRef.current;
      audio.muted = isMuted;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError(true);
        setIsPlaying(true);
      }
    } else {
      setIsPlaying(true);
    }
  }, [isMuted]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (isPlayingRef.current) {
      if (audio) audio.pause();
      setIsPlaying(false);
    } else {
      void startPlayback();
    }
  }, [startPlayback]);

  const handleRestart = useCallback(() => {
    timeRef.current = 0;
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    void startPlayback();
  }, [startPlayback]);

  const handleSeek = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(STORY_DURATION_SEC - 0.01, targetSec));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      setHasStarted(true);
      if (audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
      drawCurrentFrame();
    },
    [drawCurrentFrame]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLButtonElement
      ) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        togglePlay();
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        handleSeek(timeRef.current + 2);
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        handleSeek(timeRef.current - 2);
      } else if (event.code === 'KeyM') {
        setIsMuted((prev) => !prev);
      } else if (event.code === 'KeyR') {
        handleRestart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, handleSeek, handleRestart]);

  const triggerBrowserDownload = useCallback((result: ExportedVideoResult) => {
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  const handleDownloadVideo = useCallback(async () => {
    if (isExporting) return;

    // Pause live preview during export so audio doesn't conflict
    if (isPlayingRef.current) {
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
    }

    setExportError(null);
    setExportProgress(0);
    setIsExporting(true);

    if (exportedVideo?.url) {
      URL.revokeObjectURL(exportedVideo.url);
      setExportedVideo(null);
    }

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await exportAnimationVideo({
        audioUrl: AUDIO_SRC,
        includeCaptions: showCaptions,
        onProgress: (p) => setExportProgress(p),
        signal: controller.signal,
      });
      setExportedVideo(result);
      triggerBrowserDownload(result);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setExportError(
          err instanceof Error ? err.message : 'Não foi possível gerar o vídeo neste navegador.'
        );
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  }, [isExporting, exportedVideo, showCaptions, triggerBrowserDownload]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  const activeChapter = getActiveChapter(currentTime);
  const activeCaption = getActiveCaption(currentTime);
  const progressPct = Math.min(100, (currentTime / STORY_DURATION_SEC) * 100);

  return (
    <div className="min-h-screen h-full flex flex-col bg-neutral-950 text-white font-sans select-none">
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        preload="auto"
        onEnded={() => {
          timeRef.current = STORY_DURATION_SEC;
          setCurrentTime(STORY_DURATION_SEC);
          setIsPlaying(false);
        }}
        onError={() => setAudioError(true)}
      />

      <header className="flex items-baseline justify-between gap-4 px-6 sm:px-10 pt-5 pb-3 bg-neutral-900 border-b border-neutral-800 shrink-0">
        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white whitespace-nowrap">
            Não se entregue // Fundo Preto & Neon
          </h1>
          <span className="hidden sm:inline text-xs text-neutral-600" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs text-neutral-400 whitespace-nowrap">
            Animação com boneco neon e fundo preto
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-neutral-400 whitespace-nowrap shrink-0">
          <span className="font-medium text-cyan-400">{activeChapter.title}</span>
          <span className="text-neutral-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-neutral-300">
            {formatTime(currentTime)} / {formatTime(STORY_DURATION_SEC)}
          </span>
        </div>
      </header>

      <main
        ref={stageRef}
        onClick={togglePlay}
        className="flex-1 w-full bg-black relative overflow-hidden cursor-pointer min-h-[340px]"
        aria-label="Animação em fundo preto com boneco neon. Clique para reproduzir ou pausar."
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {showCaptions && activeCaption && (hasStarted || currentTime > 0) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 px-6 flex justify-center">
            <p className="max-w-2xl text-center text-base sm:text-xl font-medium leading-snug text-white bg-neutral-900/90 border border-neutral-800 px-5 py-2 rounded-xl shadow-2xl">
              {renderCaptionText(activeCaption.text, activeCaption.emphasis)}
            </p>
          </div>
        )}

        {!hasStarted && (
          <div className="absolute inset-x-0 bottom-10 flex justify-center px-6">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void startPlayback();
              }}
              className="inline-flex items-center gap-2.5 h-12 px-6 rounded-xl bg-cyan-500 text-neutral-950 font-semibold text-sm shadow-xl hover:bg-cyan-400 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Reproduzir com áudio</span>
            </button>
          </div>
        )}
      </main>

      <footer className="bg-neutral-900 border-t border-neutral-800 px-6 sm:px-10 py-4 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums text-xs text-neutral-400 w-10 shrink-0">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex-1 flex items-center h-6">
              <div className="pointer-events-none absolute inset-x-0 flex items-center h-1.5 rounded-full bg-neutral-800">
                <span
                  style={{ width: `${progressPct}%` }}
                  className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
                  aria-hidden="true"
                />
                {SCENE_CHAPTERS.map((ch) => (
                  <span
                    key={ch.id}
                    style={{ left: `${(ch.start / STORY_DURATION_SEC) * 100}%` }}
                    className="absolute w-1.5 h-3 -translate-x-1/2 rounded-full bg-neutral-600"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={STORY_DURATION_SEC}
                step={0.05}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                aria-label="Linha do tempo"
                className="timeline-scrubber relative z-10 w-full h-6 cursor-pointer opacity-0"
              />
            </div>
            <span className="font-mono tabular-nums text-xs text-neutral-400 w-10 text-right shrink-0">
              {formatTime(STORY_DURATION_SEC)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-cyan-500 text-neutral-950 font-semibold text-sm hover:bg-cyan-400 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-lg"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? 'Pausar' : 'Reproduzir'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                title="Reiniciar"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                title={isMuted ? 'Ativar áudio' : 'Silenciar'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-neutral-800 border border-neutral-700">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSpeed(opt.value)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer ${
                      speed === opt.value
                        ? 'bg-neutral-900 text-white shadow'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowCaptions((prev) => !prev)}
                aria-pressed={showCaptions}
                className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  showCaptions
                    ? 'border-cyan-500 bg-cyan-500 text-neutral-950 font-semibold shadow-lg'
                    : 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:text-white'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span>Legendas</span>
              </button>

              {isExporting ? (
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-amber-500/50 bg-amber-500/15 text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">
                    Gerando vídeo {Math.round(exportProgress * 100)}% · Cancelar
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleDownloadVideo()}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-neutral-700 bg-neutral-800 text-white text-xs font-semibold hover:bg-neutral-700 hover:border-neutral-600 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Baixar vídeo</span>
                </button>
              )}
            </div>
          </div>

          {(exportedVideo || exportError) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-800/80 text-xs">
              {exportError ? (
                <span className="text-red-400">{exportError}</span>
              ) : exportedVideo ? (
                <>
                  <span className="text-neutral-300">
                    Vídeo pronto ({exportedVideo.filename},{' '}
                    {(exportedVideo.blob.size / (1024 * 1024)).toFixed(1).replace('.', ',')} MB)
                  </span>
                  <a
                    href={exportedVideo.url}
                    download={exportedVideo.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 text-neutral-950 font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Salvar arquivo</span>
                  </a>
                </>
              ) : null}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
