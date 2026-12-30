import React from 'react';
import {
  AbsoluteFill, Audio, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily } = loadFont();
const IG_HANDLE = '@metricmint.daily';
const YT_HANDLE = '@metricmintdaily';
const LIME = '#C8F526';
const EMERALD = '#10B981';
const CRIMSON = '#EF4444';
const AMBER = '#F59E0B';

export type CaptionChunk = { text: string; start: number; end: number };
export type Scene = {
  id: 'hook' | 'process' | 'impact' | 'takeaway';
  kicker: string;
  headline: string;
  big_stat?: string;
  subtext?: string;
  chart_trend?: 'up' | 'down' | 'volatile';
  bg_query?: string;
  bg_image?: string | null;
  steps?: { code: string; label: string; detail: string }[];
  items?: { asset: string; direction: 'up' | 'down' | 'neutral'; strength: number; tag: string; note: string }[];
  action_point?: string;
  part_two_hook?: string;
  narration: string;
  start: number;
  end: number;
};

export type VideoProps = {
  category: string;
  series_tag?: string;
  accent_color: string;
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

const WaveformBars: React.FC<{ color: string; count?: number; height?: number }> = ({
  color, count = 7, height = 34,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, height }}>
      {Array.from({ length: count }).map((_, i) => {
        const wave = Math.abs(Math.sin(frame * 0.25 + i * 0.9));
        return (
          <div
            key={i}
            style={{
              width: 6,
              height: Math.max(8, Math.round(wave * height)),
              borderRadius: 99,
              background: color,
              opacity: 0.7 + wave * 0.3,
            }}
          />
        );
      })}
    </div>
  );
};

// Continuous animated candlestick strip + sweeping gauge arc
const LiveMarketSVG: React.FC<{ trend: 'up' | 'down' | 'volatile'; color: string }> = ({
  trend, color,
}) => {
  const frame = useCurrentFrame();
  const baseHeights = trend === 'up'
    ? [30, 42, 38, 56, 52, 70, 68, 86, 82, 96, 108, 120]
    : trend === 'down'
      ? [118, 106, 112, 94, 88, 76, 82, 64, 58, 46, 50, 36]
      : [65, 92, 48, 104, 56, 88, 44, 96, 62, 110, 74, 86];

  const pulse = Math.sin(frame * 0.14) * 6;
  const scanX = (frame * 12) % 820;

  return (
    <svg width="100%" viewBox="0 0 780 185" style={{ overflow: 'visible' }}>
      {[45, 90, 135].map((y) => (
        <line key={y} x1="0" y1={y} x2="780" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="6 8" />
      ))}

      {/* Moving radar scan line */}
      <line x1={scanX} y1="0" x2={scanX} y2="175" stroke={color} strokeWidth="2" opacity="0.35" />

      {/* Continuously breathing candlesticks */}
      {baseHeights.map((h, i) => {
        const wobble = Math.sin(frame * 0.15 + i * 0.7) * 10;
        const barH = Math.max(20, h + wobble);
        const x = 28 + i * 62;
        const y = 165 - barH;
        const isBull = i % 3 !== 1 ? trend !== 'down' : trend === 'down';
        const c = isBull ? EMERALD : CRIMSON;

        return (
          <g key={i}>
            <line x1={x + 14} y1={y - 14} x2={x + 14} y2={175} stroke={c} strokeWidth="3.5" opacity="0.7" />
            <rect
              x={x}
              y={y}
              width="28"
              height={Math.max(18, barH * 0.55)}
              rx="6"
              fill={c}
              opacity={0.9}
            />
          </g>
        );
      })}

      {/* Floating live dot */}
      <circle cx={730} cy={90 + pulse} r={10} fill={color} />
      <circle cx={730} cy={90 + pulse} r={18 + Math.abs(pulse)} fill="none" stroke={color} strokeWidth="2" opacity="0.45" />
    </svg>
  );
};

// Scene 1: Hero card with live candlesticks & sweeping indicator
const HookCard: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 200 } });
  const floatY = Math.sin(frame * 0.08) * 6;

  return (
    <div
      style={{
        padding: '38px 34px 32px',
        borderRadius: 30,
        background: '#0D1219',
        border: `3px solid ${accent}`,
        boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 34px ${accent}22`,
        transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])}) translateY(${floatY}px)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
          paddingBottom: 12,
          borderBottom: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <span style={{ fontSize: 21, fontWeight: 800, color: '#94A3B8', letterSpacing: 2 }}>
          ● LIVE MARKET PULSE
        </span>
        <WaveformBars color={accent} count={6} height={30} />
      </div>

      <div
        style={{
          fontSize: 80,
          fontWeight: 900,
          color: accent,
          textAlign: 'center',
          lineHeight: 1.05,
          marginBottom: 14,
          letterSpacing: -1.5,
        }}
      >
        {scene.big_stat}
      </div>

      <LiveMarketSVG trend={scene.chart_trend || 'volatile'} color={accent} />

      <div
        style={{
          marginTop: 14,
          padding: '14px 20px',
          borderRadius: 14,
          background: 'rgba(255,255,255,0.06)',
          fontSize: 28,
          color: '#F1F5F9',
          fontWeight: 600,
          textAlign: 'center',
        }}
      >
        {scene.subtext}
      </div>
    </div>
  );
};

// Scene 2: Flowchart with continuous travelling pulse dots
const ProcessFlowScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];
  // Cycles active glow across 0 -> 1 -> 2 continuously so the scene never freezes
  const activeCycle = Math.floor(frame / Math.round(fps * 1.4)) % Math.max(steps.length, 1);
  const pulseY = (frame * 2.4) % 52;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {steps.map((st, idx) => {
        const startFrame = idx * Math.round(fps * 0.7);
        const pop = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 210 } });
        const isLit = idx === activeCycle;

        return (
          <React.Fragment key={idx}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 26,
                padding: '28px 32px',
                borderRadius: 24,
                background: isLit ? '#141B26' : '#0F141D',
                border: `2.5px solid ${isLit ? accent : 'rgba(255,255,255,0.16)'}`,
                transform: `translateX(${interpolate(pop, [0, 1], [-52, 0])}px) scale(${isLit ? 1.03 : 1})`,
                opacity: Math.max(0.2, pop),
                boxShadow: isLit ? `0 18px 46px ${accent}26` : 'none',
              }}
            >
              <div
                style={{
                  minWidth: 78,
                  height: 78,
                  borderRadius: 20,
                  background: isLit ? accent : 'rgba(255,255,255,0.1)',
                  color: isLit ? '#070A0E' : '#FFFFFF',
                  fontSize: 32,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {st.code}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#FFFFFF' }}>{st.label}</div>
                <div style={{ fontSize: 27, color: '#CBD5E1', marginTop: 4 }}>{st.detail}</div>
              </div>
              <svg width="34" height="34" viewBox="0 0 34 34">
                <circle cx="17" cy="17" r="14" fill="none" stroke={accent} strokeWidth="2.5" opacity={isLit ? 1 : 0.25} />
                <circle cx="17" cy="17" r={isLit ? 6 + Math.sin(frame * 0.25) * 2 : 4} fill={accent} />
              </svg>
            </div>

            {idx < steps.length - 1 && (
              <div style={{ height: 52, display: 'flex', alignItems: 'center', paddingLeft: 68 }}>
                <svg width="24" height="52" viewBox="0 0 24 52">
                  <line x1="12" y1="0" x2="12" y2="48" stroke={accent} strokeWidth="4" strokeDasharray="6 6" opacity="0.5" />
                  <circle cx="12" cy={pulseY} r="6" fill={accent} />
                </svg>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Scene 3: Animated SVG circular ring gauges
const ImpactScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {(scene.items || []).map((item, i) => {
        const startFrame = i * Math.round(fps * 0.65);
        const enter = spring({ frame: frame - startFrame, fps, config: { damping: 13, stiffness: 200 } });
        const target = Math.min(96, Math.max(25, item.strength || 65));
        const pct = interpolate(frame, [startFrame + 4, startFrame + Math.round(fps * 1.1)], [0, target], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const color = item.direction === 'up' ? EMERALD : item.direction === 'down' ? CRIMSON : AMBER;
        const r = 42;
        const circ = 2 * Math.PI * r;
        const dashOffset = circ * (1 - pct / 100);
        const bob = Math.sin(frame * 0.14 + i * 1.4) * 3.5;

        return (
          <div
            key={i}
            style={{
              padding: '24px 28px',
              borderRadius: 24,
              background: '#0D1219',
              border: `2px solid ${color}66`,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
            }}
          >
            {/* Radial SVG Gauge */}
            <svg width="106" height="106" viewBox="0 0 106 106" style={{ minWidth: 106 }}>
              <circle cx="53" cy="53" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
              <circle
                cx="53"
                cy="53"
                r={r}
                fill="none"
                stroke={color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 53 53)"
              />
              <text x="53" y="61" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">
                {Math.round(pct)}%
              </text>
            </svg>

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 34, fontWeight: 800, color: '#FFFFFF' }}>{item.asset}</div>
              <div style={{ fontSize: 25, color: '#94A3B8', marginTop: 4 }}>{item.note}</div>
            </div>

            <div
              style={{
                padding: '10px 18px',
                borderRadius: 12,
                background: `${color}22`,
                border: `1.5px solid ${color}`,
                color,
                fontSize: 22,
                fontWeight: 900,
                transform: `translateY(${bob}px)`,
              }}
            >
              {item.direction === 'up' ? '▲ ' : item.direction === 'down' ? '▼ ' : '● '}
              {item.tag}
            </div>
          </div>
        );
      })}
      <div style={{ textAlign: 'right', fontSize: 20, fontWeight: 700, color: accent, opacity: 0.8 }}>
        ● LIVE IMPACT MATRIX
      </div>
    </div>
  );
};

// Scene 4: Rotating orbital SVG emblem + dual social cards
const TakeawayCard: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 190 } });
  const rot = frame * 1.4;

  return (
    <div
      style={{
        padding: '38px 36px',
        borderRadius: 30,
        background: '#0E1219',
        border: `3px solid ${accent}`,
        boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 36px ${accent}24`,
        transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])})`,
      }}
    >
      {/* Continuously rotating orbital badge */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
        <svg width="112" height="112" viewBox="0 0 112 112">
          <g transform={`rotate(${rot} 56 56)`}>
            <circle cx="56" cy="56" r="46" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="16 10" />
            <circle cx="56" cy="10" r="6" fill={accent} />
          </g>
          <g transform={`rotate(${-rot * 0.7} 56 56)`}>
            <circle cx="56" cy="56" r="32" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" strokeDasharray="8 8" />
          </g>
          <text x="56" y="64" textAnchor="middle" fill={accent} fontSize="26" fontWeight="900">
            MM
          </text>
        </svg>
      </div>

      <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.32, color: '#FFFFFF', textAlign: 'center' }}>
        {scene.action_point}
      </div>

      <div
        style={{
          marginTop: 28,
          paddingTop: 24,
          borderTop: '1px solid rgba(255,255,255,0.14)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderRadius: 16,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8' }}>INSTAGRAM</span>
          <span style={{ fontSize: 28, fontWeight: 900, color: accent }}>{IG_HANDLE}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderRadius: 16,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8' }}>YOUTUBE</span>
          <span style={{ fontSize: 28, fontWeight: 900, color: '#FFFFFF' }}>{YT_HANDLE}</span>
        </div>
      </div>
    </div>
  );
};

const BottomStepper: React.FC<{ activeIdx: number; accent: string }> = ({ activeIdx, accent }) => {
  const labels = ['Hook', 'Flow', 'Impact', 'Action'];
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 44,
        left: 72,
        right: 72,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 30,
          right: 30,
          height: 4,
          background: 'rgba(255,255,255,0.16)',
          borderRadius: 4,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${(Math.max(0, activeIdx) / 3) * 100}%`,
            background: accent,
            borderRadius: 4,
          }}
        />
      </div>

      {labels.map((label, i) => {
        const done = i < activeIdx;
        const active = i === activeIdx;
        return (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, zIndex: 2 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                background: done || active ? accent : '#12161E',
                border: `2.5px solid ${done || active ? accent : 'rgba(255,255,255,0.28)'}`,
                color: done || active ? '#070A0E' : '#94A3B8',
                fontSize: 22,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {done ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: 20, fontWeight: active ? 800 : 600, color: active ? '#FFFFFF' : '#94A3B8' }}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const SceneBackground: React.FC<{ bgImage?: string | null; accent: string; durationInFrames: number }> = ({
  bgImage, accent, durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, Math.max(durationInFrames, 1)], [1.04, 1.18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panY = interpolate(frame, [0, Math.max(durationInFrames, 1)], [10, -28], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#070A0E' }}>
      {bgImage ? (
        <img
          src={staticFile(bgImage)}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(4px) brightness(0.4) contrast(1.08)',
            transform: `scale(${zoom}) translateY(${panY}px)`,
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: `radial-gradient(circle at 50% 35%, ${accent}2E 0%, #070A0E 70%)`,
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(6,8,12,0.82) 0%, rgba(6,8,12,0.38) 42%, rgba(6,8,12,0.92) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const SceneFrame: React.FC<{ scene: Scene; accent: string; children: React.ReactNode }> = ({
  scene, accent, children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 13, stiffness: 220 } });

  return (
    <AbsoluteFill
      style={{
        padding: '148px 66px 320px 66px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px)`,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '10px 22px',
          borderRadius: 10,
          background: accent,
          color: '#070A0E',
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 1.8,
        }}
      >
        {scene.kicker}
      </div>
      <h1
        style={{
          fontSize: 66,
          lineHeight: 1.06,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.6,
          textShadow: '0 6px 24px rgba(0,0,0,0.75)',
        }}
      >
        {scene.headline}
      </h1>
      {children}
    </AbsoluteFill>
  );
};

export const MainVideo: React.FC<VideoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const accent = props.accent_color || LIME;
  const progress = (frame / Math.max(durationInFrames - 1, 1)) * 100;
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.16);

  const activeSceneIdx = Math.max(
    0,
    props.scenes.findIndex((s) => t >= s.start && t < s.end)
  );
  const currentStep = t >= (props.scenes[props.scenes.length - 1]?.start ?? 999)
    ? props.scenes.length - 1
    : activeSceneIdx;

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: '#070A0E', color: '#F8FAFC', overflow: 'hidden' }}>
      {props.scenes.map((scene, idx) => {
        const isLast = idx === props.scenes.length - 1;
        const from = Math.round(scene.start * fps);
        const dur = isLast
          ? Math.max(30, durationInFrames - from)
          : Math.max(20, Math.round((scene.end - scene.start) * fps));

        return (
          <Sequence key={scene.id + idx} from={from} durationInFrames={dur}>
            <SceneBackground bgImage={scene.bg_image} accent={accent} durationInFrames={dur} />
            <SceneFrame scene={scene} accent={accent}>
              {scene.id === 'hook' && <HookCard scene={scene} accent={accent} />}
              {scene.id === 'process' && <ProcessFlowScene scene={scene} accent={accent} />}
              {scene.id === 'impact' && <ImpactScene scene={scene} accent={accent} />}
              {scene.id === 'takeaway' && <TakeawayCard scene={scene} accent={accent} />}
            </SceneFrame>
          </Sequence>
        );
      })}

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: 'rgba(255,255,255,0.12)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      <div style={{ position: 'absolute', top: 46, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            padding: '10px 28px',
            borderRadius: 999,
            background: 'rgba(10,14,20,0.9)',
            border: `2px solid ${accent}`,
            fontSize: 24,
            fontWeight: 800,
            color: accent,
          }}
        >
          {IG_HANDLE}
        </div>
      </div>

      {activeCaption && (
        <div style={{ position: 'absolute', bottom: 162, left: 48, right: 48, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '12px 28px',
              borderRadius: 16,
              background: '#0A0D12',
              border: `2px solid ${accent}`,
              fontSize: 38,
              fontWeight: 900,
              color: '#FFFFFF',
            }}
          >
            {activeCaption.text}
          </span>
        </div>
      )}

      <BottomStepper activeIdx={currentStep} accent={accent} />

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};