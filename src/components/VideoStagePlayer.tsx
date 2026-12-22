import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { renderVideoFrame } from '../lib/videoRenderer';
import type { CaptionStyleKey, VideoTemplate, VoiceToneKey } from '../types';

export interface VideoStageHandle {
  restart: () => void;
  jumpToScene: (index: number) => void;
  exportVideo: (
    filename: string,
    onProgress?: (pct: number) => void,
    signal?: AbortSignal,
  ) => Promise<void>;
}

interface VideoStagePlayerProps {
  template: VideoTemplate;
  title: string;
  offerText: string;
  storeName: string;
  poiAddress: string;
  subtitles: string[];
  captionStyle: CaptionStyleKey;
  voiceTone?: VoiceToneKey;
  slotImageUrls: (string | null)[];
  autoPlay?: boolean;
  showSceneBar?: boolean;
  compact?: boolean;
  onSceneClick?: (sceneIndex: number) => void;
}

export const VideoStagePlayer = forwardRef<
  VideoStageHandle,
  VideoStagePlayerProps
>(function VideoStagePlayer(
  {
    template,
    title,
    offerText,
    storeName,
    poiAddress,
    subtitles,
    captionStyle,
    voiceTone = 'lively',
    slotImageUrls,
    autoPlay = true,
    showSceneBar = true,
    compact = false,
    onSceneClick,
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef(0);
  const lastFrameTsRef = useRef<number | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([null, null, null, null]);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const [isPlaying, setIsPlaying] = useState(autoPlay && !prefersReducedMotion);
  const [activeScene, setActiveScene] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const totalDur = useMemo(
    () => template.scenes.reduce((sum, s) => sum + s.durationSec, 0),
    [template],
  );

  // Load any attached user photos cleanly
  const urlsKey = slotImageUrls.map((u) => u || '').join('|');
  useEffect(() => {
    let canceled = false;
    const loaded: (HTMLImageElement | null)[] = [null, null, null, null];
    slotImageUrls.forEach((url, idx) => {
      if (!url) {
        loaded[idx] = null;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!canceled) {
          loaded[idx] = img;
          imagesRef.current = [...loaded];
        }
      };
      img.src = url;
    });
    imagesRef.current = loaded;
    return () => {
      canceled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlsKey]);

  // Reset elapsed when template changes
  useEffect(() => {
    elapsedRef.current = 0;
    lastFrameTsRef.current = null;
    setActiveScene(0);
  }, [template.id]);

  // Stop speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Main render loop
  useEffect(() => {
    let rafId = 0;

    const draw = (ts: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (isPlaying) {
            if (lastFrameTsRef.current !== null) {
              const dt = Math.min(0.1, (ts - lastFrameTsRef.current) / 1000);
              elapsedRef.current = (elapsedRef.current + dt) % totalDur;
            }
            lastFrameTsRef.current = ts;
          } else {
            lastFrameTsRef.current = null;
          }

          const { sceneIndex } = renderVideoFrame({
            ctx,
            width: canvas.width,
            height: canvas.height,
            template,
            title,
            offerText,
            storeName,
            poiAddress,
            subtitles,
            captionStyle,
            sceneImages: imagesRef.current,
            elapsedSec: elapsedRef.current,
          });
          setActiveScene((prev) => (prev === sceneIndex ? prev : sceneIndex));
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    template,
    title,
    offerText,
    storeName,
    poiAddress,
    subtitles,
    captionStyle,
    totalDur,
  ]);

  const jumpToScene = (index: number) => {
    let offset = 0;
    for (let i = 0; i < index && i < template.scenes.length; i++) {
      offset += template.scenes[i].durationSec;
    }
    elapsedRef.current = offset + 0.05;
    lastFrameTsRef.current = null;
    setActiveScene(index);
    onSceneClick?.(index);
  };

  const toggleVoicePreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const scriptText = subtitles.filter(Boolean).join('，');
    if (!scriptText) return;
    const utter = new SpeechSynthesisUtterance(scriptText);
    utter.lang = 'zh-CN';
    utter.rate = voiceTone === 'lively' ? 1.12 : voiceTone === 'humor' ? 1.06 : 0.96;
    utter.pitch = voiceTone === 'humor' ? 1.12 : voiceTone === 'lively' ? 1.04 : 0.98;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  useImperativeHandle(ref, () => ({
    restart() {
      elapsedRef.current = 0;
      lastFrameTsRef.current = null;
      setActiveScene(0);
      setIsPlaying(true);
    },
    jumpToScene,
    async exportVideo(filename, onProgress, signal) {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('画面还没准备好，请稍后再试');
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
        throw new Error('当前浏览器暂不支持直接导出视频，建议换用 Chrome 或 Edge 浏览器');
      }

      const mimeCandidates = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ];
      const mimeType =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordDurationMs = 6000;
      const startTime = performance.now();
      elapsedRef.current = 0;
      setIsPlaying(true);

      await new Promise<void>((resolve, reject) => {
        let timer = 0;

        const handleAbort = () => {
          window.clearInterval(timer);
          if (recorder.state !== 'inactive') recorder.stop();
          reject(new Error('已取消导出'));
        };

        if (signal) {
          if (signal.aborted) {
            handleAbort();
            return;
          }
          signal.addEventListener('abort', handleAbort, { once: true });
        }

        recorder.onstop = () => {
          window.clearInterval(timer);
          if (signal) signal.removeEventListener('abort', handleAbort);
          if (signal?.aborted) return;

          const blob = new Blob(chunks, {
            type: mimeType || 'video/webm',
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${filename.replace(/[\\/:*?"<>|]/g, '_')}.webm`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          onProgress?.(100);
          resolve();
        };

        recorder.onerror = () => {
          window.clearInterval(timer);
          reject(new Error('视频录制中断，请重试'));
        };

        recorder.start(200);

        timer = window.setInterval(() => {
          const passed = performance.now() - startTime;
          const pct = Math.min(99, Math.round((passed / recordDurationMs) * 100));
          onProgress?.(pct);
          if (passed >= recordDurationMs) {
            window.clearInterval(timer);
            if (recorder.state !== 'inactive') recorder.stop();
          }
        }, 120);
      });
    },
  }));

  return (
    <div className="flex flex-col items-center">
      {/* 9:16 Theater Phone Monitor */}
      <div
        className={`relative w-full overflow-hidden rounded-[22px] border p-1.5 ${compact ? 'max-w-[218px]' : 'max-w-[282px]'}`}
        style={{
          backgroundColor: 'var(--stage-bg)',
          borderColor: 'var(--stage-border)',
          boxShadow: 'var(--shadow-elevated)',
        }}
      >
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[18px]">
          <canvas
            ref={canvasRef}
            width={540}
            height={960}
            className="h-full w-full block object-cover"
            aria-label={`视频实时预览：${title}`}
          />

          {/* Subtle bottom-right playback controls overlay */}
          <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVoicePreview}
              aria-label={isSpeaking ? '停止口播试听' : '试听口播配音'}
              title={isSpeaking ? '停止试听' : '试听口播'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              {isSpeaking ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                elapsedRef.current = 0;
                lastFrameTsRef.current = null;
                setActiveScene(0);
                setIsPlaying(true);
              }}
              aria-label="从头播放预览"
              title="从头播放"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? '暂停预览' : '继续播放预览'}
              title={isPlaying ? '暂停' : '播放'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 4-Scene Scrubber Strip */}
      {showSceneBar && (
        <div
          className={`mt-2.5 grid w-full grid-cols-4 gap-1.5 ${compact ? 'max-w-[218px]' : 'max-w-[282px]'}`}
          role="group"
          aria-label="切换预览镜头"
        >
          {template.scenes.map((scene, idx) => {
            const isActive = idx === activeScene;
            const hasPhoto = Boolean(slotImageUrls[idx]);
            return (
              <button
                key={scene.shotLabel}
                type="button"
                onClick={() => jumpToScene(idx)}
                className="flex flex-col items-center rounded-[10px] border px-1.5 py-1.5 text-center transition"
                style={{
                  backgroundColor: isActive
                    ? 'var(--surface-tint)'
                    : 'var(--surface)',
                  borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                }}
              >
                <span
                  className="tabular-nums text-[11px] font-bold"
                  style={{ color: isActive ? 'var(--accent)' : 'var(--fg)' }}
                >
                  镜 {idx + 1}
                </span>
                {!compact && (
                  <span
                    className="mt-0.5 max-w-full truncate text-[10px]"
                    style={{ color: hasPhoto ? 'var(--success)' : 'var(--fg-subtle)' }}
                  >
                    {hasPhoto ? '已配图' : '默认'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
