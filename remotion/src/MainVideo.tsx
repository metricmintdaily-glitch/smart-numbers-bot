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

// Live animated audio waveform bars (inspired by video_1.mp4)
const WaveformBars: React.FC<{ color: string; count?: number; height?: number }> = ({
  color, count = 7, height = 64,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, height }}>
      {Array.from({ length: count }).map((_, i) => {
        const wave = Math.abs(Math.sin(frame * 0.28 + i * 0.95));
        const h = Math.max(10, Math.round(wave * height));
        return (
          <div
            key={i}
            style={{
              width: 7,
              height: h,
              borderRadius: 99,
              background: color,
              opacity: 0.75 + wave * 0.25,
            }}
          />
        );
      })}
    </div>
  );
};

// Fast-drawing SVG chart with glowing lead dot
const AnimatedChartSVG: React.FC<{ trend: 'up' | 'down' | 'volatile'; color: string; frame: number; fps: number }> = ({
  trend, color, frame, fps,
}) => {
  const draw = interpolate(frame, [4, fps * 1.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const paths = {
    up: 'M 20 190 L 130 165 L 230 175 L 360 110 L 490 122 L 620 62 L 760 28',
    down: 'M 20 35 L 150 68 L 260 54 L 390 118 L 510 105 L 640 160 L 760 192',
    volatile: 'M 20 125 L 130 55 L 250 170 L 370 42 L 500 155 L 630 75 L 760 105',
  };
  const d = paths[trend] || paths.volatile;
  const totalLen = 960;

  return (
    <svg width="100%" viewBox="0 0 780 215" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="v5ChartGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      {[55, 110, 165].map((y) => (
        <line key={y} x1="0" y1={y} x2="780" y2={y} stroke="rgba(255,255,255,0.1)" strokeDasharray="6 8" />
      ))}
      <path
        d={d}
        fill="none"
        stroke="url(#v5ChartGrad)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={totalLen}
        strokeDashoffset={totalLen * (1 - draw)}
      />
      <circle
        cx={interpolate(draw, [0, 1], [20, 760])}
        cy={
          trend === 'up'
            ? interpolate(draw, [0, 1], [190, 28])
            : trend === 'down'
              ? interpolate(draw, [0, 1], [35, 192])
              : 105 + Math.sin(draw * 12) * 32
        }
        r={13}
        fill={color}
      />
    </svg>
  );
};

// Persistent 4-step chapter stepper at bottom (inspired by video_1.mp4)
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
      {/* Background track */}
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
                boxShadow: active ? `0 0 22px ${accent}88` : 'none',
              }}
            >
              {done ? '✓' : i + 1}
            </div>
            <span
              style={{
                fontSize: 20,
                fontWeight: active ? 800 : 600,
                color: active ? '#FFFFFF' : '#94A3B8',
                letterSpacing: 0.4,
              }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// Soft blurred background image + fast Ken Burns + orbital rings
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
            // Soft blur hides any garbled AI text in background monitors
            filter: 'blur(4px) brightness(0.42) contrast(1.08)',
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
      {/* Subtle orbital ring floor inspired by video_1.mp4 */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, opacity: 0.25 }}
      >
        <ellipse cx="540" cy="1440" rx="430" ry="92" fill="none" stroke={accent} strokeWidth="2.5" />
        <ellipse cx="540" cy="1440" rx="310" ry="62" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="10 10" />
      </svg>
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(6,8,12,0.82) 0%, rgba(6,8,12,0.38) 42%, rgba(6,8,12,0.92) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

// Scene 1: Flip-board hero stat card with live chart & waveforms
const HookCard: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 200 } });
  const tilt = interpolate(pop, [0, 1], [-4, 0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      {/* Tactile flip-board stat box */}
      <div
        style={{
          padding: '40px 36px 34px',
          borderRadius: 30,
          background: '#0E1219',
          border: `3px solid ${accent}`,
          boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 40px ${accent}22`,
          transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])}) rotate(${tilt}deg)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
            paddingBottom: 14,
            borderBottom: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8', letterSpacing: 2 }}>
            LIVE SIGNAL
          </span>
          <WaveformBars color={accent} count={6} height={34} />
        </div>

        <div
          style={{
            fontSize: 82,
            fontWeight: 900,
            color: accent,
            textAlign: 'center',
            lineHeight: 1.05,
            marginBottom: 16,
            letterSpacing: -1.5,
          }}
        >
          {scene.big_stat}
        </div>

        <AnimatedChartSVG trend={scene.chart_trend || 'volatile'} color={accent} frame={frame} fps={fps} />

        <div
          style={{
            marginTop: 18,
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
    </div>
  );
};

// Scene 2: Snappy step-by-step flow with animated vertical connector pulses
const ProcessFlowScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {steps.map((st, idx) => {
        const startFrame = idx * Math.round(fps * 0.95);
        const pop = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 210 } });
        const lineDraw = interpolate(frame, [startFrame + 6, startFrame + Math.round(fps * 0.65)], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        return (
          <React.Fragment key={idx}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 26,
                padding: '28px 32px',
                borderRadius: 24,
                background: '#0F141D',
                border: `2.5px solid ${pop > 0.45 ? accent : 'rgba(255,255,255,0.16)'}`,
                transform: `translateX(${interpolate(pop, [0, 1], [-64, 0])}px) scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
                opacity: Math.max(0.15, pop),
                boxShadow: pop > 0.7 ? '0 18px 46px rgba(0,0,0,0.55)' : 'none',
              }}
            >
              <div
                style={{
                  minWidth: 78,
                  height: 78,
                  borderRadius: 20,
                  background: accent,
                  color: '#070A0E',
                  fontSize: 32,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `rotate(${interpolate(pop, [0, 1], [-10, 0])}deg)`,
                }}
              >
                {st.code}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#FFFFFF' }}>{st.label}</div>
                <div style={{ fontSize: 27, color: '#CBD5E1', marginTop: 4 }}>{st.detail}</div>
              </div>
              {pop > 0.8 && (
                <div style={{ fontSize: 26, fontWeight: 900, color: accent }}>→</div>
              )}
            </div>

            {idx < steps.length - 1 && (
              <div style={{ height: 52, display: 'flex', alignItems: 'center', paddingLeft: 68 }}>
                <svg width="24" height="52" viewBox="0 0 24 52">
                  <line x1="12" y1="0" x2="12" y2={42 * lineDraw} stroke={accent} strokeWidth="6" strokeLinecap="round" />
                  {lineDraw > 0.8 && <polygon points="4,36 20,36 12,50" fill={accent} />}
                </svg>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Scene 3: Editorial comparison terminal card (inspired by video_2.mp4)
const ImpactScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        padding: '32px 30px',
        borderRadius: 28,
        background: '#0D1118',
        border: '2px solid rgba(255,255,255,0.16)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 14,
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          fontSize: 20,
          fontWeight: 800,
          color: '#94A3B8',
          letterSpacing: 1.5,
        }}
      >
        <span>IMPACT MATRIX</span>
        <span style={{ color: accent }}>● LIVE BREAKDOWN</span>
      </div>

      {(scene.items || []).map((item, i) => {
        const startFrame = i * Math.round(fps * 0.75);
        const enter = spring({ frame: frame - startFrame, fps, config: { damping: 13, stiffness: 200 } });
        const target = Math.min(96, Math.max(25, item.strength || 65));
        const barFill = interpolate(frame, [startFrame + 4, startFrame + Math.round(fps * 0.9)], [0, target], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const color = item.direction === 'up' ? EMERALD : item.direction === 'down' ? CRIMSON : AMBER;

        return (
          <div
            key={i}
            style={{
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 34, fontWeight: 800, color: '#FFFFFF' }}>{item.asset}</div>
                <div style={{ fontSize: 24, color: '#94A3B8', marginTop: 2 }}>{item.note}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color }}>{Math.round(barFill)}%</span>
                <span
                  style={{
                    padding: '8px 16px',
                    borderRadius: 10,
                    background: `${color}22`,
                    border: `1.5px solid ${color}`,
                    color,
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {item.direction === 'up' ? '▲ ' : item.direction === 'down' ? '▼ ' : '● '}
                  {item.tag}
                </span>
              </div>
            </div>
            <div style={{ width: '100%', height: 18, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ width: `${barFill}%`, height: '100%', background: color, borderRadius: 99 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Scene 4: Branded dual-platform CTA card (IG + YouTube exact handles)
const TakeawayCard: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 190 } });

  return (
    <div
      style={{
        padding: '44px 38px',
        borderRadius: 30,
        background: '#0E1219',
        border: `3px solid ${accent}`,
        boxShadow: `0 24px 70px rgba(0,0,0,0.65), 0 0 36px ${accent}24`,
        transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])})`,
      }}
    >
      <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.32, color: '#FFFFFF' }}>
        {scene.action_point}
      </div>

      <div
        style={{
          marginTop: 34,
          paddingTop: 28,
          borderTop: '1px solid rgba(255,255,255,0.14)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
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
  // Blend topic color with crisp acid-lime default for high contrast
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

      {/* Top progress bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: 'rgba(255,255,255,0.12)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      {/* Centered top handle pill (inspired by video_1.mp4) */}
      <div
        style={{
          position: 'absolute',
          top: 46,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            padding: '10px 28px',
            borderRadius: 999,
            background: 'rgba(10,14,20,0.9)',
            border: `2px solid ${accent}`,
            fontSize: 24,
            fontWeight: 800,
            color: accent,
            letterSpacing: 0.4,
          }}
        >
          {IG_HANDLE}
        </div>
      </div>

      {/* Crisp pill caption above the stepper */}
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
              boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            }}
          >
            {activeCaption.text}
          </span>
        </div>
      )}

      {/* Persistent 4-step bottom chapter stepper */}
      <BottomStepper activeIdx={currentStep} accent={accent} />

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};