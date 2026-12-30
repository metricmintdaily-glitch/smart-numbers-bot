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
export type RealDataPoint = { label: string; value: string; numeric?: number | null };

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
    move?: string;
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
  overall_direction?: 'up' | 'down' | 'neutral';
  accent_color: string;
  visual_metaphor?: string;
  has_real_data?: boolean;
  real_data_points?: RealDataPoint[];
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

const FullBleedMedia: React.FC<{
  bgImage?: string | null;
  accent: string;
  durationInFrames: number;
  scrim?: 'poster' | 'split' | 'dark' | 'frame';
}> = ({ bgImage, accent, durationInFrames, scrim = 'poster' }) => {
  const frame = useCurrentFrame();
  const slowZoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.05, 1.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, Math.max(1, durationInFrames)], [-28, 28], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const scrimBg =
    scrim === 'split'
      ? 'linear-gradient(180deg, rgba(7,10,15,0.45) 0%, rgba(7,10,15,0.75) 38%, rgba(7,10,15,0.96) 52%, rgba(7,10,15,0.99) 100%)'
      : 'linear-gradient(180deg, rgba(7,10,15,0.62) 0%, rgba(7,10,15,0.45) 45%, rgba(7,10,15,0.92) 100%)';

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
            filter: 'saturate(0.95) contrast(1.06)',
            transform: `scale(${slowZoom}) translateX(${panX}px)`,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 30% 25%, ${accent}38 0%, ${INK} 66%)`,
          }}
        />
      )}
      <AbsoluteFill style={{ background: scrimBg }} />
    </AbsoluteFill>
  );
};

/** Clean directional trend curve shown ONLY when real data is present */
const DirectionalCurve: React.FC<{ trend: 'up' | 'down' | 'volatile'; color: string }> = ({
  trend,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(frame, [4, fps * 1.4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const d =
    trend === 'up'
      ? 'M 20 120 L 160 100 L 290 108 L 430 70 L 580 56 L 760 20'
      : trend === 'down'
        ? 'M 20 24 L 160 44 L 290 36 L 430 76 L 580 94 L 760 124'
        : 'M 20 74 L 150 32 L 290 112 L 440 42 L 600 98 L 760 68';
  const len = 920;

  return (
    <svg width="100%" viewBox="0 0 780 140" style={{ overflow: 'visible' }}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - draw)}
      />
    </svg>
  );
};

const HookScene: React.FC<{
  scene: Scene;
  accent: string;
  hasRealData?: boolean;
}> = ({ scene, accent, hasRealData }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame, fps, config: { damping: 14, stiffness: 220 } });
  const showCurve = Boolean(hasRealData && scene.chart_trend && scene.chart_trend !== 'none');

  return (
    <AbsoluteFill
      style={{
        padding: '180px 64px 720px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 24,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '12px 24px',
          background: accent,
          color: '#FFFFFF',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 1.8,
          textTransform: 'uppercase',
          opacity: punch,
        }}
      >
        {scene.kicker}
      </div>

      {/* Single very large hero stat (no repetition in headline) */}
      {scene.big_stat && (
        <div
          style={{
            fontSize: 128,
            lineHeight: 0.95,
            fontWeight: 900,
            color: accent,
            letterSpacing: -4,
            textShadow: '0 8px 30px rgba(0,0,0,0.85)',
            transform: `scale(${interpolate(punch, [0, 1], [0.85, 1])})`,
            transformOrigin: 'left center',
          }}
        >
          {scene.big_stat}
        </div>
      )}

      <h1
        style={{
          fontSize: 70,
          lineHeight: 1.02,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -2,
          color: '#FFFFFF',
          textShadow: '0 6px 26px rgba(0,0,0,0.85)',
        }}
      >
        {scene.headline}
      </h1>

      {showCurve && (
        <DirectionalCurve
          trend={scene.chart_trend as 'up' | 'down' | 'volatile'}
          color={accent}
        />
      )}

      {scene.subtext && (
        <div
          style={{
            fontSize: 38,
            lineHeight: 1.24,
            fontWeight: 700,
            color: '#F1F5F9',
            borderLeft: `6px solid ${accent}`,
            paddingLeft: 20,
          }}
        >
          {scene.subtext}
        </div>
      )}
    </AbsoluteFill>
  );
};

const ProcessSplitScene: React.FC<{ scene: Scene; accent: string; durationInFrames: number }> = ({
  scene,
  accent,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];
  const count = Math.max(1, steps.length);
  const perStep = Math.max(1, durationInFrames / count);
  const activeIdx = Math.min(count - 1, Math.floor(frame / perStep));
  const activeStep = steps[activeIdx] || { code: '01', label: '', detail: '' };
  const swap = spring({
    frame: frame - activeIdx * perStep,
    fps,
    config: { damping: 14, stiffness: 210 },
  });

  return (
    <AbsoluteFill
      style={{
        padding: '170px 64px 700px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 30,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: 2, color: accent }}>
          {scene.kicker}
        </span>
        <div style={{ display: 'flex', gap: 12 }}>
          {steps.map((st, idx) => (
            <div
              key={st.code}
              style={{
                width: idx === activeIdx ? 54 : 20,
                height: 12,
                borderRadius: 99,
                background: idx <= activeIdx ? accent : 'rgba(255,255,255,0.22)',
              }}
            />
          ))}
        </div>
      </div>

      <h2
        style={{
          fontSize: 64,
          lineHeight: 1.04,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.6,
          color: '#FFFFFF',
        }}
      >
        {scene.headline}
      </h2>

      {/* Large readable focused step */}
      <div
        key={activeIdx}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 30,
          padding: '34px 36px',
          background: 'rgba(7,10,15,0.88)',
          borderLeft: `10px solid ${accent}`,
          transform: `translateX(${interpolate(swap, [0, 1], [60, 0])}px)`,
          opacity: swap,
        }}
      >
        <div
          style={{
            fontSize: 124,
            lineHeight: 0.9,
            fontWeight: 900,
            color: accent,
            letterSpacing: -4,
            minWidth: 160,
          }}
        >
          {activeStep.code}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 54, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.06 }}>
            {activeStep.label}
          </div>
          <div style={{ fontSize: 40, fontWeight: 600, color: '#E2E8F0', marginTop: 12, lineHeight: 1.2 }}>
            {activeStep.detail}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ImpactEditorialScene: React.FC<{ scene: Scene; accent: string; durationInFrames: number }> = ({
  scene,
  accent,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.items || [];
  const count = Math.max(1, items.length);
  // Active highlight moves down the list every ~2.5s so screen never feels static
  const activeIdx = Math.min(count - 1, Math.floor((frame / Math.max(1, durationInFrames)) * count));

  return (
    <AbsoluteFill
      style={{
        padding: '165px 60px 690px 60px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
      }}
    >
      <div>
        <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 2, color: accent, marginBottom: 10 }}>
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
          }}
        >
          {scene.headline}
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {items.map((item, i) => {
          const isActive = i === activeIdx;
          const enter = spring({
            frame: frame - i * Math.round(fps * 0.4),
            fps,
            config: { damping: 14, stiffness: 200 },
          });
          const upperTag = (item.tag || '').toUpperCase();
          const isWatch = upperTag.includes('WATCH') || upperTag.includes('FLAT');
          const color = isWatch
            ? AMBER
            : item.direction === 'up'
              ? EMERALD
              : item.direction === 'down'
                ? CRIMSON
                : AMBER;

          return (
            <div
              key={i}
              style={{
                borderLeft: `10px solid ${color}`,
                padding: '28px 30px',
                background: isActive ? 'rgba(20,26,38,0.96)' : 'rgba(7,10,15,0.72)',
                border: isActive ? `2px solid ${color}` : '2px solid transparent',
                opacity: isActive ? 1 : 0.72,
                transform: `scale(${isActive ? 1.03 : 0.98}) translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 48, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.06 }}>
                    {item.asset}
                  </div>
                  <div style={{ fontSize: 34, fontWeight: 600, color: '#CBD5E1', marginTop: 8 }}>
                    {item.note}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  {item.move && (
                    <div style={{ fontSize: 42, fontWeight: 900, color }}>{item.move}</div>
                  )}
                  <div
                    style={{
                      padding: '10px 20px',
                      background: color,
                      color: INK,
                      fontSize: 26,
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isWatch ? '● ' : item.direction === 'up' ? '▲ ' : '▼ '}
                    {upperTag}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const TakeawayFrameScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 190 } });
  const pulse = 1 + Math.sin(frame * 0.16) * 0.025;

  return (
    <AbsoluteFill
      style={{
        padding: '180px 64px 700px 64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        gap: 32,
      }}
    >
      <div
        style={{
          padding: '12px 26px',
          background: accent,
          color: '#FFFFFF',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 2,
          opacity: enter,
        }}
      >
        {scene.kicker}
      </div>

      <h2
        style={{
          fontSize: 68,
          lineHeight: 1.04,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.6,
          color: '#FFFFFF',
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        {scene.headline}
      </h2>

      {scene.action_point && (
        <div
          style={{
            fontSize: 42,
            lineHeight: 1.28,
            fontWeight: 700,
            color: '#F1F5F9',
            maxWidth: 880,
            opacity: enter,
          }}
        >
          {scene.action_point}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          gap: 20,
          marginTop: 14,
          opacity: enter,
          transform: `scale(${pulse})`,
        }}
      >
        <div style={{ padding: '16px 28px', background: accent, color: '#FFFFFF', fontSize: 28, fontWeight: 900 }}>
          IG {IG_HANDLE}
        </div>
        <div
          style={{
            padding: '16px 28px',
            background: 'rgba(7,10,15,0.9)',
            border: '2px solid rgba(255,255,255,0.45)',
            color: '#FFFFFF',
            fontSize: 28,
            fontWeight: 900,
          }}
        >
          YT {YT_HANDLE}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Captions placed around 2/3 screen height (safe above IG/Shorts UI) */
const KineticCaption: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 260 } });
  const words = text.trim().split(/\s+/);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 580,
        left: 56,
        right: 56,
        textAlign: 'center',
        transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
      }}
    >
      <div
        style={{
          display: 'inline-block',
          padding: '12px 24px',
          background: 'rgba(7,10,15,0.82)',
          borderRadius: 14,
          fontSize: 52,
          lineHeight: 1.15,
          fontWeight: 900,
          letterSpacing: -0.6,
          color: '#FFFFFF',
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
  const accent = props.accent_color || AMBER;
  const progress = (frame / Math.max(1, durationInFrames - 1)) * 100;
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.12);

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: INK, overflow: 'hidden' }}>
      {props.scenes.map((scene, idx) => {
        const isLast = idx === props.scenes.length - 1;
        const from = Math.round(scene.start * fps);
        const dur = isLast
          ? Math.max(30, durationInFrames - from)
          : Math.max(20, Math.round((scene.end - scene.start) * fps));

        return (
          <Sequence key={`${scene.id}-${idx}`} from={from} durationInFrames={dur}>
            <FullBleedMedia
              bgImage={scene.bg_image}
              accent={accent}
              durationInFrames={dur}
              scrim={scene.id === 'process' ? 'split' : 'poster'}
            />
            {scene.id === 'hook' && (
              <HookScene scene={scene} accent={accent} hasRealData={props.has_real_data} />
            )}
            {scene.id === 'process' && (
              <ProcessSplitScene scene={scene} accent={accent} durationInFrames={dur} />
            )}
            {scene.id === 'impact' && (
              <ImpactEditorialScene scene={scene} accent={accent} durationInFrames={dur} />
            )}
            {scene.id === 'takeaway' && <TakeawayFrameScene scene={scene} accent={accent} />}
          </Sequence>
        );
      })}

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: 'rgba(255,255,255,0.18)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 52,
          left: 56,
          right: 56,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 24, fontWeight: 900, letterSpacing: 1.5, color: '#FFFFFF' }}>
          {(props.series_tag || props.category.toUpperCase()).replace(/\s*•\s*PART\s*\d+/i, '')}
        </span>
        <span style={{ fontSize: 24, fontWeight: 900, color: accent }}>{IG_HANDLE}</span>
      </div>

      {activeCaption && (
        <Sequence
          key={activeCaption.start}
          from={Math.max(0, Math.round(activeCaption.start * fps))}
          durationInFrames={Math.max(6, Math.round((activeCaption.end - activeCaption.start + 0.12) * fps))}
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