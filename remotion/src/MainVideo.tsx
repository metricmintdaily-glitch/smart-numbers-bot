import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily } = loadFont();
const IG_HANDLE = '@metricmint.daily';
const YT_HANDLE = '@metricmintdaily';

const EMERALD = '#10B981';
const CRIMSON = '#EF4444';
const AMBER = '#F59E0B';
const INK = '#070A0F';

export type CaptionChunk = { text: string; start: number; end: number };
export type RealDataPoint = { label: string; value: string };

export type Scene = {
  id: 'hook' | 'process' | 'impact' | 'takeaway';
  kicker: string;
  headline: string;
  big_stat?: string;
  subtext?: string;
  chart_trend?: 'up' | 'down' | 'volatile' | 'none';
  bg_query?: string;
  bg_image?: string | null;
  steps?: { code: string; label: string; detail: string }[];
  items?: {
    asset: string;
    direction: 'up' | 'down' | 'neutral';
    strength?: number | null;
    tag: string;
    note: string;
  }[];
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
  visual_metaphor?: string;
  has_real_data?: boolean;
  real_data_points?: RealDataPoint[];
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

/** Subtle animated visual metaphor SVG based on Step 1's visual_metaphor */
const MetaphorBadge: React.FC<{ metaphor?: string; accent: string }> = ({ metaphor, accent }) => {
  const frame = useCurrentFrame();
  const m = (metaphor || '').toLowerCase();
  const rot = frame * 1.4;
  const tilt = Math.sin(frame * 0.08) * 10;
  const pulse = 0.7 + Math.abs(Math.sin(frame * 0.1)) * 0.3;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width="40" height="40" viewBox="0 0 40 40">
        {m.includes('valve') || m.includes('pipe') || m.includes('pressure') ? (
          <g transform={`rotate(${rot * 0.8} 20 20)`}>
            <circle cx="20" cy="20" r="14" fill="none" stroke={accent} strokeWidth="3" />
            <line x1="6" y1="20" x2="34" y2="20" stroke={accent} strokeWidth="3" />
            <line x1="20" y1="6" x2="20" y2="34" stroke={accent} strokeWidth="3" />
            <circle cx="20" cy="20" r="4" fill={accent} />
          </g>
        ) : m.includes('seesaw') || m.includes('balance') || m.includes('scale') ? (
          <g transform={`rotate(${tilt} 20 22)`}>
            <line x1="5" y1="20" x2="35" y2="20" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="8" cy="14" r="4" fill={accent} />
            <circle cx="32" cy="14" r="4" fill="#FFFFFF" />
          </g>
        ) : (
          <g>
            <circle cx="20" cy="20" r="14" fill="none" stroke={accent} strokeWidth="2.5" opacity={pulse} />
            <circle cx="20" cy="20" r="6" fill={accent} />
          </g>
        )}
      </svg>
    </div>
  );
};

/** Full-screen background media with subtle beat punch-in every ~2.5s */
const FullBleedMedia: React.FC<{
  bgImage?: string | null;
  accent: string;
  durationInFrames: number;
  scrim?: 'poster' | 'split' | 'dark' | 'frame';
}> = ({ bgImage, accent, durationInFrames, scrim = 'poster' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beat = Math.floor(frame / Math.max(1, Math.round(fps * 2.5)));
  const beatZoom = beat % 2 === 0 ? 1.0 : 1.045;
  const slowZoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.02, 1.12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, Math.max(1, durationInFrames)], [-14, 14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const scrimBg =
    scrim === 'poster'
      ? 'linear-gradient(180deg, rgba(7,10,15,0.52) 0%, rgba(7,10,15,0.12) 34%, rgba(7,10,15,0.72) 72%, rgba(7,10,15,0.92) 100%)'
      : scrim === 'split'
        ? 'linear-gradient(180deg, rgba(7,10,15,0.38) 0%, rgba(7,10,15,0.08) 40%, rgba(7,10,15,0.95) 56%, rgba(7,10,15,0.99) 100%)'
        : scrim === 'frame'
          ? 'linear-gradient(180deg, rgba(7,10,15,0.68) 0%, rgba(7,10,15,0.55) 50%, rgba(7,10,15,0.88) 100%)'
          : 'linear-gradient(180deg, rgba(7,10,15,0.65) 0%, rgba(7,10,15,0.48) 45%, rgba(7,10,15,0.9) 100%)';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: INK }}>
      {bgImage ? (
        <img
          src={staticFile(bgImage)}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'saturate(1.1) contrast(1.06)',
            transform: `scale(${slowZoom * beatZoom}) translateX(${panX}px)`,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 30% 25%, ${accent}3A 0%, ${INK} 62%)`,
          }}
        />
      )}
      <AbsoluteFill style={{ background: scrimBg }} />
    </AbsoluteFill>
  );
};

/** Scene 1: Full-bleed poster hook (real data only — no fake candlesticks) */
const HookScene: React.FC<{
  scene: Scene;
  accent: string;
  hasRealData?: boolean;
  realDataPoints?: RealDataPoint[];
}> = ({ scene, accent, hasRealData, realDataPoints }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame, fps, config: { damping: 14, stiffness: 220 } });
  const subEnter = spring({ frame: frame - Math.round(fps * 0.45), fps, config: { damping: 15, stiffness: 180 } });
  const beat2 = frame > Math.round(fps * 2.2);
  const showTrend = Boolean(hasRealData && scene.chart_trend && scene.chart_trend !== 'none');
  const firstMetric = realDataPoints && realDataPoints.length > 0 ? realDataPoints[0] : null;

  return (
    <AbsoluteFill
      style={{
        padding: '150px 64px 330px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        gap: 22,
      }}
    >
      {/* Top kicker bar */}
      <div
        style={{
          display: 'inline-flex',
          alignSelf: 'flex-start',
          alignItems: 'center',
          gap: 10,
          padding: '10px 20px',
          background: accent,
          color: INK,
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 1.8,
          textTransform: 'uppercase',
          transform: `translateY(${interpolate(punch, [0, 1], [30, 0])}px)`,
          opacity: punch,
        }}
      >
        <span>{scene.kicker}</span>
      </div>

      {/* Giant editorial headline directly over full-bleed footage */}
      <h1
        style={{
          fontSize: 82,
          lineHeight: 0.98,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -2.5,
          color: '#FFFFFF',
          textShadow: '0 8px 34px rgba(0,0,0,0.85)',
          transform: `translateY(${interpolate(punch, [0, 1], [48, 0])}px)`,
        }}
      >
        {scene.headline}
      </h1>

      {/* Accent divider sweep */}
      <div
        style={{
          width: interpolate(punch, [0, 1], [0, 220]),
          height: 8,
          background: accent,
          borderRadius: 4,
        }}
      />

      {/* Real-data signal row (never fabricates a chart or %) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          opacity: subEnter,
          transform: `translateY(${interpolate(subEnter, [0, 1], [24, 0])}px)`,
        }}
      >
        {scene.big_stat && (
          <div
            style={{
              padding: '12px 24px',
              borderLeft: `6px solid ${accent}`,
              background: 'rgba(7,10,15,0.78)',
              fontSize: 42,
              fontWeight: 900,
              color: accent,
              letterSpacing: -0.5,
            }}
          >
            {showTrend && (
              <span style={{ marginRight: 10 }}>
                {scene.chart_trend === 'up' ? '▲' : scene.chart_trend === 'down' ? '▼' : '◆'}
              </span>
            )}
            {scene.big_stat}
          </div>
        )}

        {firstMetric && beat2 && (
          <div
            style={{
              padding: '12px 22px',
              background: 'rgba(255,255,255,0.12)',
              border: '1.5px solid rgba(255,255,255,0.28)',
              fontSize: 28,
              fontWeight: 800,
              color: '#FFFFFF',
            }}
          >
            {firstMetric.label}: <span style={{ color: accent }}>{firstMetric.value}</span>
          </div>
        )}
      </div>

      {scene.subtext && (
        <div
          style={{
            fontSize: 32,
            lineHeight: 1.25,
            fontWeight: 700,
            color: '#F1F5F9',
            textShadow: '0 4px 18px rgba(0,0,0,0.8)',
            opacity: subEnter,
          }}
        >
          {scene.subtext}
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Scene 2: Split-screen timeline focusing on ONE step every ~2.5s */
const ProcessSplitScene: React.FC<{ scene: Scene; accent: string; durationInFrames: number }> = ({
  scene,
  accent,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];
  const stepCount = Math.max(1, steps.length);
  const perStep = Math.max(1, durationInFrames / stepCount);
  const activeIdx = Math.min(stepCount - 1, Math.floor(frame / perStep));
  const activeStep = steps[activeIdx] || { code: '01', label: '', detail: '' };
  const localFrame = frame - activeIdx * perStep;
  const swap = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 210 } });

  return (
    <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      {/* Bottom editorial band — top 44% stays open full-bleed footage */}
      <div
        style={{
          height: '56%',
          padding: '44px 64px 290px 64px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          gap: 26,
          borderTop: `4px solid ${accent}`,
          background: 'linear-gradient(180deg, rgba(7,10,15,0.92) 0%, rgba(7,10,15,0.98) 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, color: accent }}>
            {scene.kicker}
          </span>
          {/* Compact step indicator pills */}
          <div style={{ display: 'flex', gap: 10 }}>
            {steps.map((st, idx) => (
              <div
                key={st.code}
                style={{
                  width: idx === activeIdx ? 46 : 18,
                  height: 10,
                  borderRadius: 99,
                  background: idx <= activeIdx ? accent : 'rgba(255,255,255,0.2)',
                }}
              />
            ))}
          </div>
        </div>

        <h2
          style={{
            fontSize: 52,
            lineHeight: 1.05,
            fontWeight: 900,
            margin: 0,
            letterSpacing: -1.2,
            color: '#FFFFFF',
          }}
        >
          {scene.headline}
        </h2>

        {/* Single focused beat per ~2.5s — no stacked identical cards */}
        <div
          key={activeIdx}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 28,
            paddingTop: 18,
            borderTop: '1px solid rgba(255,255,255,0.14)',
            transform: `translateX(${interpolate(swap, [0, 1], [60, 0])}px)`,
            opacity: swap,
          }}
        >
          <div
            style={{
              fontSize: 112,
              lineHeight: 0.9,
              fontWeight: 900,
              color: accent,
              letterSpacing: -4,
              minWidth: 145,
            }}
          >
            {activeStep.code}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.08 }}>
              {activeStep.label}
            </div>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#CBD5E1', marginTop: 10, lineHeight: 1.25 }}>
              {activeStep.detail}
            </div>
          </div>
        </div>

        {/* Thin timeline strip showing all 3 steps */}
        <div style={{ display: 'flex', gap: 18, marginTop: 8 }}>
          {steps.map((st, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                fontSize: 22,
                fontWeight: idx === activeIdx ? 800 : 500,
                color: idx === activeIdx ? '#FFFFFF' : 'rgba(255,255,255,0.38)',
                borderTop: `2px solid ${idx <= activeIdx ? accent : 'rgba(255,255,255,0.16)'}`,
                paddingTop: 10,
              }}
            >
              {st.code} {st.label}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Scene 3: Editorial horizontal impact bands (no fake percentage rings) */
const ImpactEditorialScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.items || [];

  return (
    <AbsoluteFill
      style={{
        padding: '150px 64px 310px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, color: accent, marginBottom: 10 }}>
          {scene.kicker}
        </div>
        <h2
          style={{
            fontSize: 64,
            lineHeight: 1.02,
            fontWeight: 900,
            margin: 0,
            letterSpacing: -1.8,
            color: '#FFFFFF',
            textShadow: '0 6px 24px rgba(0,0,0,0.8)',
          }}
        >
          {scene.headline}
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {items.map((item, i) => {
          const enter = spring({
            frame: frame - i * Math.round(fps * 0.5),
            fps,
            config: { damping: 14, stiffness: 200 },
          });
          const fromX = i % 2 === 0 ? -90 : 90;
          const isWatch = (item.tag || '').toUpperCase().includes('WATCH');
          const color = isWatch ? AMBER : item.direction === 'up' ? EMERALD : item.direction === 'down' ? CRIMSON : AMBER;
          const hasRealStrength = typeof item.strength === 'number' && !Number.isNaN(item.strength);

          return (
            <div
              key={i}
              style={{
                borderLeft: `8px solid ${color}`,
                padding: '22px 26px',
                background: 'rgba(7,10,15,0.84)',
                opacity: enter,
                transform: `translateX(${interpolate(enter, [0, 1], [fromX, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.08 }}>
                    {item.asset}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 600, color: '#CBD5E1', marginTop: 6 }}>
                    {item.note}
                  </div>
                </div>
                <div
                  style={{
                    padding: '10px 18px',
                    background: color,
                    color: INK,
                    fontSize: 22,
                    fontWeight: 900,
                    letterSpacing: 0.8,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isWatch ? '● ' : item.direction === 'up' ? '▲ ' : item.direction === 'down' ? '▼ ' : '● '}
                  {item.tag}
                </div>
              </div>

              {/* Render bar ONLY if real numeric strength exists */}
              {hasRealStrength && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ height: 8, width: '100%', background: 'rgba(255,255,255,0.14)' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, Math.max(0, item.strength!)) * enter}%`,
                        background: color,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 4: Editorial closing frame with both handles */
const TakeawayFrameScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 190 } });
  const pulse = 1 + Math.sin(frame * 0.16) * 0.025;

  return (
    <AbsoluteFill
      style={{
        padding: '160px 64px 310px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        gap: 30,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '125px 40px 260px 40px',
          border: `2px solid ${accent}66`,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          padding: '10px 22px',
          background: accent,
          color: INK,
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 2,
          opacity: enter,
        }}
      >
        {scene.kicker}
      </div>

      <h2
        style={{
          fontSize: 64,
          lineHeight: 1.04,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.6,
          color: '#FFFFFF',
          textShadow: '0 6px 28px rgba(0,0,0,0.85)',
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        {scene.headline}
      </h2>

      {scene.action_point && (
        <div
          style={{
            fontSize: 36,
            lineHeight: 1.28,
            fontWeight: 700,
            color: '#F1F5F9',
            maxWidth: 840,
            opacity: enter,
            textShadow: '0 4px 18px rgba(0,0,0,0.85)',
          }}
        >
          {scene.action_point}
        </div>
      )}

      {/* Dual platform handles */}
      <div
        style={{
          display: 'flex',
          gap: 18,
          marginTop: 12,
          opacity: enter,
          transform: `scale(${pulse})`,
        }}
      >
        <div
          style={{
            padding: '14px 26px',
            background: accent,
            color: INK,
            fontSize: 24,
            fontWeight: 900,
          }}
        >
          IG {IG_HANDLE}
        </div>
        <div
          style={{
            padding: '14px 26px',
            background: 'rgba(7,10,15,0.88)',
            border: '2px solid rgba(255,255,255,0.4)',
            color: '#FFFFFF',
            fontSize: 24,
            fontWeight: 900,
          }}
        >
          YT {YT_HANDLE}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Large kinetic captions positioned cleanly above mobile safe area */
const KineticCaption: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 260 } });
  const words = text.trim().split(/\s+/);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 132,
        left: 52,
        right: 52,
        textAlign: 'center',
        transform: `translateY(${interpolate(pop, [0, 1], [14, 0])}px) scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
      }}
    >
      <div
        style={{
          display: 'inline-block',
          fontSize: 48,
          lineHeight: 1.15,
          fontWeight: 900,
          letterSpacing: -0.6,
          color: '#FFFFFF',
          textShadow: '0 4px 18px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)',
        }}
      >
        {words.map((w, idx) => (
          <span
            key={idx}
            style={{
              color: idx === words.length - 1 ? accent : '#FFFFFF',
              marginRight: idx < words.length - 1 ? 12 : 0,
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

export const MainVideo: React.FC<VideoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const accent = props.accent_color || '#F59E0B';
  const progress = (frame / Math.max(1, durationInFrames - 1)) * 100;
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.14);

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: INK, overflow: 'hidden' }}>
      {props.scenes.map((scene, idx) => {
        const isLast = idx === props.scenes.length - 1;
        const from = Math.round(scene.start * fps);
        const dur = isLast
          ? Math.max(30, durationInFrames - from)
          : Math.max(20, Math.round((scene.end - scene.start) * fps));

        const scrim =
          scene.id === 'process'
            ? 'split'
            : scene.id === 'impact'
              ? 'dark'
              : scene.id === 'takeaway'
                ? 'frame'
                : 'poster';

        return (
          <Sequence key={`${scene.id}-${idx}`} from={from} durationInFrames={dur}>
            <FullBleedMedia
              bgImage={scene.bg_image}
              accent={accent}
              durationInFrames={dur}
              scrim={scrim}
            />
            {scene.id === 'hook' && (
              <HookScene
                scene={scene}
                accent={accent}
                hasRealData={props.has_real_data}
                realDataPoints={props.real_data_points}
              />
            )}
            {scene.id === 'process' && (
              <ProcessSplitScene scene={scene} accent={accent} durationInFrames={dur} />
            )}
            {scene.id === 'impact' && <ImpactEditorialScene scene={scene} accent={accent} />}
            {scene.id === 'takeaway' && <TakeawayFrameScene scene={scene} accent={accent} />}
          </Sequence>
        );
      })}

      {/* Minimal top progress line */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 7, background: 'rgba(255,255,255,0.18)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      {/* Minimal top bar: series + metaphor motif + handle */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 56,
          right: 56,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <MetaphorBadge metaphor={props.visual_metaphor} accent={accent} />
          <span
            style={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: 1.4,
              color: '#FFFFFF',
              textShadow: '0 2px 10px rgba(0,0,0,0.8)',
            }}
          >
            {props.series_tag || props.category.toUpperCase()}
          </span>
        </div>
        <span
          style={{
            fontSize: 22,
            fontWeight: 900,
            color: accent,
            textShadow: '0 2px 10px rgba(0,0,0,0.8)',
          }}
        >
          {IG_HANDLE}
        </span>
      </div>

      {activeCaption && (
        <Sequence
          key={activeCaption.start}
          from={Math.max(0, Math.round(activeCaption.start * fps))}
          durationInFrames={Math.max(6, Math.round((activeCaption.end - activeCaption.start + 0.14) * fps))}
        >
          <KineticCaption text={activeCaption.text} accent={accent} />
        </Sequence>
      )}

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};