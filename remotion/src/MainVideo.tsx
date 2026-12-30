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

// Continuous moving diagonal grid + glowing drifting orbs (never static)
const MovingPatternBG: React.FC<{
  mode: 'dark' | 'light' | 'midnight' | 'spotlight';
  accent: string;
  bgImage?: string | null;
  durationInFrames: number;
}> = ({ mode, accent, bgImage, durationInFrames }) => {
  const frame = useCurrentFrame();
  const driftX = (frame * 2.2) % 80;
  const driftY = (frame * 1.4) % 80;
  const orb1X = 200 + Math.sin(frame * 0.04) * 180;
  const orb1Y = 380 + Math.cos(frame * 0.03) * 140;
  const orb2X = 860 + Math.cos(frame * 0.035) * 160;
  const orb2Y = 1280 + Math.sin(frame * 0.045) * 150;
  const zoom = interpolate(frame, [0, Math.max(durationInFrames, 1)], [1.05, 1.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, Math.max(durationInFrames, 1)], [-24, 24], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (mode === 'light') {
    return (
      <AbsoluteFill style={{ backgroundColor: '#F4F5F7', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: -120,
            backgroundImage: 'radial-gradient(rgba(15,23,42,0.12) 2.5px, transparent 2.5px)',
            backgroundSize: '48px 48px',
            transform: `translate(${driftX}px, ${driftY}px)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: orb1X - 240,
            top: orb1Y - 240,
            width: 480,
            height: 480,
            borderRadius: 999,
            background: `radial-gradient(circle, ${accent}33 0%, transparent 70%)`,
          }}
        />
      </AbsoluteFill>
    );
  }

  const baseColor = mode === 'midnight' ? '#080E1A' : mode === 'spotlight' ? '#070B09' : '#090C11';

  return (
    <AbsoluteFill style={{ backgroundColor: baseColor, overflow: 'hidden' }}>
      {bgImage && (
        <img
          src={staticFile(bgImage)}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.28,
            transform: `scale(${zoom}) translateX(${panX}px)`,
          }}
        />
      )}

      {/* Moving grid layer */}
      <div
        style={{
          position: 'absolute',
          inset: -120,
          backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(255,255,255,0.06) 1.5px, transparent 1.5px)`,
          backgroundSize: '80px 80px',
          transform: `translate(${-driftX}px, ${driftY}px)`,
        }}
      />

      {/* Moving ambient glows */}
      <div
        style={{
          position: 'absolute',
          left: orb1X - 260,
          top: orb1Y - 260,
          width: 520,
          height: 520,
          borderRadius: 999,
          background: `radial-gradient(circle, ${accent}30 0%, transparent 68%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: orb2X - 260,
          top: orb2Y - 260,
          width: 520,
          height: 520,
          borderRadius: 999,
          background: `radial-gradient(circle, ${mode === 'midnight' ? '#38BDF82E' : '#10B98124'} 0%, transparent 68%)`,
        }}
      />

      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(6,8,12,0.55) 0%, rgba(6,8,12,0.18) 45%, rgba(6,8,12,0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

// Scrolling horizontal market ticker tape
const TickerTape: React.FC<{ accent: string; label: string }> = ({ accent, label }) => {
  const frame = useCurrentFrame();
  const x = -(frame * 5.5) % 900;
  const text = `${label.toUpperCase()}  •  LIVE SIGNAL  •  ${IG_HANDLE}  •  MARKET BREAKDOWN  •  `;

  return (
    <div
      style={{
        width: '100%',
        overflow: 'hidden',
        padding: '12px 0',
        background: accent,
        color: '#070A0E',
        borderRadius: 12,
        whiteSpace: 'nowrap',
      }}
    >
      <div
        style={{
          display: 'inline-block',
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 1.5,
          transform: `translateX(${x}px)`,
        }}
      >
        {text.repeat(6)}
      </div>
    </div>
  );
};

// Live breathing candlesticks SVG
const LiveMarketSVG: React.FC<{ trend: 'up' | 'down' | 'volatile'; color: string }> = ({
  trend, color,
}) => {
  const frame = useCurrentFrame();
  const baseHeights = trend === 'up'
    ? [34, 48, 42, 62, 58, 76, 72, 92, 86, 106, 114, 128]
    : trend === 'down'
      ? [124, 110, 116, 98, 92, 78, 84, 66, 58, 48, 52, 36]
      : [66, 98, 48, 110, 56, 92, 46, 102, 64, 114, 78, 92];
  const scanX = (frame * 14) % 780;

  return (
    <svg width="100%" viewBox="0 0 780 185" style={{ overflow: 'visible' }}>
      <line x1={scanX} y1="0" x2={scanX} y2="175" stroke={color} strokeWidth="2.5" opacity="0.4" />
      {baseHeights.map((h, i) => {
        const wobble = Math.sin(frame * 0.18 + i * 0.7) * 12;
        const barH = Math.max(22, h + wobble);
        const x = 26 + i * 62;
        const y = 165 - barH;
        const isBull = i % 3 !== 1 ? trend !== 'down' : trend === 'down';
        const c = isBull ? EMERALD : CRIMSON;
        return (
          <g key={i}>
            <line x1={x + 14} y1={y - 14} x2={x + 14} y2={175} stroke={c} strokeWidth="3.5" opacity="0.7" />
            <rect x={x} y={y} width="28" height={Math.max(18, barH * 0.58)} rx="6" fill={c} />
          </g>
        );
      })}
    </svg>
  );
};

// Scene 1: Kinetic Dark Hook with Ticker Tape & 3D-tilted Card
const HookScene: React.FC<{ scene: Scene; accent: string; category: string }> = ({ scene, accent, category }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 12, stiffness: 200 } });
  const tilt = interpolate(enter, [0, 1], [-8, -1.5]) + Math.sin(frame * 0.06) * 0.8;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <TickerTape accent={accent} label={category} />
      <div
        style={{
          padding: '38px 34px 32px',
          borderRadius: 30,
          background: '#0E131B',
          border: `3px solid ${accent}`,
          boxShadow: `0 28px 70px rgba(0,0,0,0.65), 0 0 40px ${accent}22`,
          transform: `perspective(1000px) rotateY(${tilt}deg) scale(${interpolate(enter, [0, 1], [0.88, 1])})`,
        }}
      >
        <div style={{ fontSize: 84, fontWeight: 900, color: accent, textAlign: 'center', lineHeight: 1.05, marginBottom: 14 }}>
          {scene.big_stat}
        </div>
        <LiveMarketSVG trend={scene.chart_trend || 'volatile'} color={accent} />
        <div
          style={{
            marginTop: 16,
            padding: '14px 20px',
            borderRadius: 14,
            background: 'rgba(255,255,255,0.08)',
            fontSize: 28,
            color: '#F8FAFC',
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {scene.subtext}
        </div>
      </div>
    </div>
  );
};

// Scene 2: Crisp LIGHT Editorial Theme with Rising 3D Staircase (inspired by Video-69181.mp4)
const ProcessStaircaseScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];
  const activeCycle = Math.floor(frame / Math.round(fps * 1.4)) % Math.max(steps.length, 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Visual 1-2-3 Rising Bars */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, height: 220, padding: '0 8px' }}>
        {steps.map((st, idx) => {
          const pop = spring({ frame: frame - idx * 8, fps, config: { damping: 11, stiffness: 180 } });
          const targetH = [95, 150, 205][idx] || 140;
          const isLit = idx === activeCycle;
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: targetH * pop,
                borderRadius: '20px 20px 8px 8px',
                background: isLit ? accent : '#0F172A',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: isLit ? `0 18px 40px ${accent}55` : '0 12px 24px rgba(15,23,42,0.18)',
                transform: isLit ? 'translateY(-8px)' : 'translateY(0px)',
              }}
            >
              <span style={{ fontSize: 48, fontWeight: 900, color: isLit ? '#070A0E' : '#FFFFFF' }}>
                {st.code}
              </span>
            </div>
          );
        })}
      </div>

      {/* Step Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {steps.map((st, idx) => {
          const startFrame = idx * Math.round(fps * 0.6);
          const slide = spring({ frame: frame - startFrame, fps, config: { damping: 13, stiffness: 200 } });
          const isLit = idx === activeCycle;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '24px 28px',
                borderRadius: 22,
                background: isLit ? '#0F172A' : '#FFFFFF',
                color: isLit ? '#FFFFFF' : '#0F172A',
                border: `3px solid ${isLit ? accent : '#E2E8F0'}`,
                boxShadow: isLit ? '0 20px 44px rgba(15,23,42,0.22)' : '0 8px 20px rgba(15,23,42,0.06)',
                transform: `translateX(${interpolate(slide, [0, 1], [idx % 2 === 0 ? -70 : 70, 0])}px)`,
                opacity: Math.max(0.2, slide),
              }}
            >
              <div
                style={{
                  minWidth: 64,
                  height: 64,
                  borderRadius: 16,
                  background: isLit ? accent : '#0F172A',
                  color: isLit ? '#070A0E' : '#FFFFFF',
                  fontSize: 28,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {st.code}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 33, fontWeight: 900 }}>{st.label}</div>
                <div style={{ fontSize: 25, opacity: 0.78, marginTop: 2 }}>{st.detail}</div>
              </div>
              {isLit && <span style={{ fontSize: 30, fontWeight: 900, color: accent }}>●</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Scene 3: Midnight Split Matrix (cards fly in from opposite sides)
const ImpactSplitScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {(scene.items || []).map((item, i) => {
        const startFrame = i * Math.round(fps * 0.55);
        const enter = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 190 } });
        const fromDir = i % 2 === 0 ? -120 : 120;
        const target = Math.min(96, Math.max(25, item.strength || 65));
        const pct = interpolate(frame, [startFrame + 4, startFrame + Math.round(fps * 1.0)], [0, target], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const color = item.direction === 'up' ? EMERALD : item.direction === 'down' ? CRIMSON : AMBER;
        const r = 42;
        const circ = 2 * Math.PI * r;
        const dashOffset = circ * (1 - pct / 100);

        return (
          <div
            key={i}
            style={{
              padding: '24px 28px',
              borderRadius: 24,
              background: '#0F172A',
              border: `2.5px solid ${color}`,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              opacity: enter,
              transform: `translateX(${interpolate(enter, [0, 1], [fromDir, 0])}px)`,
              boxShadow: `0 18px 46px rgba(0,0,0,0.5)`,
            }}
          >
            <svg width="104" height="104" viewBox="0 0 104 104" style={{ minWidth: 104 }}>
              <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
              <circle
                cx="52"
                cy="52"
                r={r}
                fill="none"
                stroke={color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 52 52)"
              />
              <text x="52" y="60" textAnchor="middle" fill="#FFFFFF" fontSize="25" fontWeight="900">
                {Math.round(pct)}%
              </text>
            </svg>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>{item.asset}</div>
              <div style={{ fontSize: 25, color: '#94A3B8', marginTop: 4 }}>{item.note}</div>
            </div>
            <div
              style={{
                padding: '10px 18px',
                borderRadius: 12,
                background: color,
                color: '#070A0E',
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {item.direction === 'up' ? '▲ ' : item.direction === 'down' ? '▼ ' : '● '}
              {item.tag}
            </div>
          </div>
        );
      })}
      <div style={{ textAlign: 'right', fontSize: 20, fontWeight: 800, color: accent }}>
        ● LIVE IMPACT MATRIX
      </div>
    </div>
  );
};

// Scene 4: Rotating Orbital Finale + Pulsing Follow CTA
const TakeawaySpotlight: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 190 } });
  const rot = frame * 1.8;
  const pulse = 1 + Math.sin(frame * 0.22) * 0.04;

  return (
    <div
      style={{
        padding: '40px 36px',
        borderRadius: 32,
        background: '#0D1219',
        border: `3px solid ${accent}`,
        boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 44px ${accent}28`,
        transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
        <svg width="118" height="118" viewBox="0 0 118 118">
          <g transform={`rotate(${rot} 59 59)`}>
            <circle cx="59" cy="59" r="50" fill="none" stroke={accent} strokeWidth="3.5" strokeDasharray="18 10" />
            <circle cx="59" cy="9" r="7" fill={accent} />
          </g>
          <g transform={`rotate(${-rot * 0.7} 59 59)`}>
            <circle cx="59" cy="59" r="35" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeDasharray="8 8" />
          </g>
          <text x="59" y="67" textAnchor="middle" fill={accent} fontSize="28" fontWeight="900">
            MM
          </text>
        </svg>
      </div>

      <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.32, color: '#FFFFFF', textAlign: 'center' }}>
        {scene.action_point}
      </div>

      <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderRadius: 16,
            background: accent,
            color: '#070A0E',
            transform: `scale(${pulse})`,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 900 }}>INSTAGRAM</span>
          <span style={{ fontSize: 28, fontWeight: 900 }}>{IG_HANDLE}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderRadius: 16,
            background: 'rgba(255,255,255,0.08)',
            border: '1.5px solid rgba(255,255,255,0.2)',
            color: '#FFFFFF',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: '#94A3B8' }}>YOUTUBE</span>
          <span style={{ fontSize: 28, fontWeight: 900 }}>{YT_HANDLE}</span>
        </div>
      </div>
    </div>
  );
};

// Bottom stepper adapts automatically for light vs dark scenes
const BottomStepper: React.FC<{ activeIdx: number; accent: string; isLight: boolean }> = ({
  activeIdx, accent, isLight,
}) => {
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
          background: isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)',
          borderRadius: 4,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${(Math.max(0, activeIdx) / 3) * 100}%`,
            background: isLight ? '#0F172A' : accent,
            borderRadius: 4,
          }}
        />
      </div>

      {labels.map((label, i) => {
        const done = i < activeIdx;
        const active = i === activeIdx;
        const fill = done || active ? (isLight ? '#0F172A' : accent) : (isLight ? '#FFFFFF' : '#12161E');
        const txt = done || active ? (isLight ? '#FFFFFF' : '#070A0E') : (isLight ? '#64748B' : '#94A3B8');
        return (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, zIndex: 2 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                background: fill,
                border: `2.5px solid ${done || active ? (isLight ? '#0F172A' : accent) : (isLight ? '#CBD5E1' : 'rgba(255,255,255,0.28)')}`,
                color: txt,
                fontSize: 22,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {done ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: 20, fontWeight: active ? 800 : 600, color: active ? (isLight ? '#0F172A' : '#FFFFFF') : '#64748B' }}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// Whip slide transition wrapper for every scene switch
const WhipSceneContainer: React.FC<{
  scene: Scene;
  accent: string;
  isLight: boolean;
  children: React.ReactNode;
}> = ({ scene, accent, isLight, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const whip = spring({ frame, fps, config: { damping: 14, stiffness: 240 } });
  const offsetX = interpolate(whip, [0, 1], [180, 0]);

  return (
    <AbsoluteFill
      style={{
        padding: '146px 64px 318px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 26,
        transform: `translateX(${offsetX}px)`,
        opacity: whip,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '10px 22px',
          borderRadius: 10,
          background: isLight ? '#0F172A' : accent,
          color: isLight ? accent : '#070A0E',
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 1.8,
        }}
      >
        {scene.kicker}
      </div>
      <h1
        style={{
          fontSize: 64,
          lineHeight: 1.06,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.6,
          color: isLight ? '#0F172A' : '#FFFFFF',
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
  const isLightScene = props.scenes[currentStep]?.id === 'process';

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: '#070A0E', overflow: 'hidden' }}>
      {props.scenes.map((scene, idx) => {
        const isLast = idx === props.scenes.length - 1;
        const from = Math.round(scene.start * fps);
        const dur = isLast
          ? Math.max(30, durationInFrames - from)
          : Math.max(20, Math.round((scene.end - scene.start) * fps));

        const mode = scene.id === 'process'
          ? 'light'
          : scene.id === 'impact'
            ? 'midnight'
            : scene.id === 'takeaway'
              ? 'spotlight'
              : 'dark';
        const isLight = mode === 'light';

        return (
          <Sequence key={scene.id + idx} from={from} durationInFrames={dur}>
            <MovingPatternBG mode={mode} accent={accent} bgImage={scene.bg_image} durationInFrames={dur} />
            <WhipSceneContainer scene={scene} accent={accent} isLight={isLight}>
              {scene.id === 'hook' && <HookScene scene={scene} accent={accent} category={props.category} />}
              {scene.id === 'process' && <ProcessStaircaseScene scene={scene} accent={accent} />}
              {scene.id === 'impact' && <ImpactSplitScene scene={scene} accent={accent} />}
              {scene.id === 'takeaway' && <TakeawaySpotlight scene={scene} accent={accent} />}
            </WhipSceneContainer>
          </Sequence>
        );
      })}

      {/* Progress bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: 'rgba(128,128,128,0.2)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: isLightScene ? '#0F172A' : accent }} />
      </div>

      {/* Top handle pill */}
      <div style={{ position: 'absolute', top: 46, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            padding: '10px 28px',
            borderRadius: 999,
            background: isLightScene ? '#0F172A' : 'rgba(10,14,20,0.92)',
            border: `2px solid ${accent}`,
            fontSize: 24,
            fontWeight: 800,
            color: accent,
          }}
        >
          {IG_HANDLE}
        </div>
      </div>

      {/* Crisp caption pill */}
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

      <BottomStepper activeIdx={currentStep} accent={accent} isLight={isLightScene} />

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};