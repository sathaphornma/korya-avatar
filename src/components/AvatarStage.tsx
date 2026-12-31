import React, { useEffect, useRef, useState } from 'react';
import type { AvatarState, CharacterProfile, CustomVideoClip } from '../types/avatar';
import { STATE_LABELS } from '../data/characters';
import { getCachedVideoUrl, warmAllAvatarVideos } from '../services/videoCache';

interface AvatarStageProps {
  character: CharacterProfile;
  avatarState: AvatarState;
  speechEnergy: number;
  customClip?: CustomVideoClip;
  captionText: string;
  showCaptions: boolean;
  isLiveVoice: boolean;
}

/**
 * Safari (iOS / macOS WebKit) does not reliably render VP9 WebM alpha transparency.
 * Detect Safari so we can automatically serve smooth animated transparent WebP poses there,
 * while Chromium / Firefox / Android play the full transparent VP9 WebM clips.
 */
function supportsWebmAlpha(): boolean {
  if (typeof navigator === 'undefined') return true;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
  return !isIOS && !isSafari;
}

const ChromaCanvasVideo: React.FC<{
  src: string;
  chromaKey: 'green' | 'blue';
  className?: string;
}> = ({ src, chromaKey, className }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let rafId = 0;
    const renderFrame = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const excess =
            chromaKey === 'green' ? g - Math.max(r, b) : b - Math.max(r, g);
          if (excess > 32) {
            const alpha = Math.max(0, 1 - (excess - 32) / 68);
            d[i + 3] = Math.round(alpha * 255);
            if (chromaKey === 'green') {
              d[i + 1] = Math.min(g, Math.max(r, b));
            } else {
              d[i + 2] = Math.min(b, Math.max(r, g));
            }
          }
        }
        ctx.putImageData(frame, 0, 0);
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    video.play().catch(() => {});
    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [src, chromaKey]);

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <canvas ref={canvasRef} className={className} />
    </>
  );
};

export const AvatarStage: React.FC<AvatarStageProps> = ({
  character,
  avatarState,
  speechEnergy,
  customClip,
  captionText,
  showCaptions,
  isLiveVoice,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [useImageFallback, setUseImageFallback] = useState<boolean>(() => !supportsWebmAlpha());
  const [mouthOpenTick, setMouthOpenTick] = useState<boolean>(true);
  const [, setCacheTick] = useState(0);

  useEffect(() => {
    if (!useImageFallback) {
      warmAllAvatarVideos(() => setCacheTick((t) => t + 1));
    }
  }, [useImageFallback]);

  // For Safari/iOS WebP fallback, alternate naturally between speaking & idle mouth while speaking
  useEffect(() => {
    if (!useImageFallback || avatarState !== 'speaking') {
      setMouthOpenTick(true);
      return;
    }
    const timer = window.setInterval(() => {
      setMouthOpenTick((prev) => !prev);
    }, 220);
    return () => window.clearInterval(timer);
  }, [useImageFallback, avatarState]);

  const rawTargetSrc =
    customClip && customClip.chromaKey === 'none'
      ? customClip.url
      : character.videos[avatarState];
  const targetSrc =
    customClip && customClip.chromaKey === 'none'
      ? rawTargetSrc
      : getCachedVideoUrl(rawTargetSrc);

  // Dual-slot crossfade: keeps previous transparent video visible until next video is ready
  const [displaySrc, setDisplaySrc] = useState<string>(targetSrc);
  const [incomingSrc, setIncomingSrc] = useState<string | null>(null);
  const [firstVideoReady, setFirstVideoReady] = useState<boolean>(false);
  const [incomingReady, setIncomingReady] = useState<boolean>(false);
  const swapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (useImageFallback) return;
    if (targetSrc === displaySrc) {
      setIncomingSrc(null);
      setIncomingReady(false);
      return;
    }
    setIncomingSrc(targetSrc);
    setIncomingReady(false);
  }, [targetSrc, displaySrc, useImageFallback]);

  useEffect(() => {
    if (!incomingSrc || !incomingReady) return;
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
    }
    swapTimerRef.current = window.setTimeout(() => {
      setDisplaySrc(incomingSrc);
      setIncomingSrc(null);
      setIncomingReady(false);
    }, 340);

    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, [incomingSrc, incomingReady]);

  // Subtle organic pointer-tracking parallax
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx * 5.5, y: ny * 3.5 });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  const anchored = character.id !== 'puifai';
  const auraScale = 1 + speechEnergy * 0.16;
  const fallbackState: AvatarState =
    avatarState === 'speaking' && !mouthOpenTick ? 'idle' : avatarState;

  return (
    <main className="stage-main">
      <div
        className="avatar-stage"
        data-state={avatarState}
        data-anchored={anchored ? 'true' : 'false'}
        style={
          {
            '--char-accent': character.accentHex,
            '--aura-scale': auraScale.toFixed(3),
            '--speech-energy': speechEnergy.toFixed(3),
            '--parallax-x': `${parallax.x.toFixed(1)}px`,
            '--parallax-y': `${parallax.y.toFixed(1)}px`,
          } as React.CSSProperties
        }
      >
        <div className="avatar-aura" aria-hidden="true" />
        <div className="avatar-ring" aria-hidden="true" />
        <div className="avatar-floor" aria-hidden="true" />

        <div className="avatar-viewport">
          {/* Custom uploaded chroma-key clip if user supplied green/blue screen video */}
          {customClip && customClip.chromaKey !== 'none' ? (
            <ChromaCanvasVideo
              key={customClip.url}
              src={customClip.url}
              chromaKey={customClip.chromaKey}
              className="avatar-media-layer visible"
            />
          ) : useImageFallback && !customClip ? (
            /* Safari / iOS smooth transparent animated WebP fallback */
            <img
              src={character.fallbackImages[fallbackState]}
              alt={`${character.nameTh} (${character.nameEn})`}
              className={`avatar-media-layer visible fallback-motion fallback-${avatarState}`}
              draggable={false}
            />
          ) : (
            <>
              {/* Initial transparent poster shown only before first video frame paints */}
              {!firstVideoReady && (
                <img
                  src={character.fallbackImages[avatarState]}
                  alt={`${character.nameTh} (${character.nameEn})`}
                  className="avatar-media-layer visible"
                  draggable={false}
                />
              )}

              {/* Primary playing transparent WebM layer */}
              <video
                key={`primary:${displaySrc}`}
                src={displaySrc}
                autoPlay
                loop
                muted
                playsInline
                onLoadedData={() => setFirstVideoReady(true)}
                onError={() => setUseImageFallback(true)}
                className={`avatar-media-layer ${
                  firstVideoReady && !incomingReady ? 'visible' : ''
                }`}
              />

              {/* Incoming crossfade transparent WebM layer */}
              {incomingSrc && (
                <video
                  key={`incoming:${incomingSrc}`}
                  src={incomingSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  onLoadedData={() => {
                    setFirstVideoReady(true);
                    setIncomingReady(true);
                  }}
                  onError={() => setUseImageFallback(true)}
                  className={`avatar-media-layer ${incomingReady ? 'visible' : ''}`}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Live Subtitle / Status Whisper */}
      <div className="stage-caption-wrap">
        {showCaptions && captionText ? (
          <div className="live-caption" role="status" aria-live="polite">
            <div className="live-caption-meta">
              <span
                className={`status-dot ${
                  avatarState === 'speaking' || avatarState === 'listening' ? 'pulsing' : ''
                }`}
              />
              <span>
                {character.nameTh} · {STATE_LABELS[avatarState].th}
              </span>
            </div>
            <div>{captionText}</div>
          </div>
        ) : (
          <div className="stage-status-whisper" role="status">
            <span
              className={`status-dot ${
                avatarState !== 'idle' || isLiveVoice ? 'pulsing' : ''
              }`}
            />
            <span>
              {character.nameTh} ({character.nameEn}) ·{' '}
              {isLiveVoice ? 'โหมดคุยเสียงสด' : STATE_LABELS[avatarState].th}
            </span>
          </div>
        )}
      </div>
    </main>
  );
};
