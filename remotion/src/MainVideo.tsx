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
export type ChartPoint = { label: string; value: number };

export type Scene = {
  id: 'hook' | 'process' | 'impact' | 'takeaway';
  kicker: string;
  headline: string;
  big_stat?: string;
  subtext?: string;
  chart_trend?: 'up' | 'down' | 'volatile' | 'none';
  chart_points?: ChartPoint[];
  bg_query?: string;
  bg_image?: string | null;
  steps?: { code: string; label: string; detail: string }[];
  items?: {
    asset: string;
    direction: 'up' | 'down' | 'neutral';
    move?: string;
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
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

/** Animates the leading numeric value inside a stat string (e.g. "-636 PTS" -> counts from 0 to -636) */
function useCountUpText(raw: string | undefined, durationFrames: number) {
  const frame = useCurrentFrame();
  if (!raw) return '';
  const match = raw.match(/([+-−₹$€]?)(\d[\d,]*(?:\.\d+)?)(.*)/);
  if (!match) return raw;
  const [, prefix, numStr, suffix] = match;
  const target = parseFloat(numStr.replace(/,/g, ''));
  if (Number.isNaN(target)) return raw;
  const decimals = (numStr.split('.')[1] || '').length;
  const p = interpolate(frame, [0, Math.max(12, durationFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = 1 - Math.pow(1 - p, 3);
  const current = (target * eased).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${prefix}${current}${suffix}`;
}

const FullBleedMedia: React.FC<{
  bgImage?: string | null;
  accent: string;
  durationInFrames: number;
}> = ({ bgImage, accent, durationInFrames }) => {
  const frame = useCurrentFrame();
  const slowZoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.02, 1.16], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, Math.max(1, durationInFrames)], [-20, 20], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
            filter: 'saturate(1.15) contrast(1.08)',
            transform: `scale(${slowZoom}) translateX(${panX}px)`,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 25% 20%, ${accent}44 0%, #0D1321 55%, ${INK} 100%)`,
          }}
        />
      )}
      {/* Lighter scrim so background textures actually remain visible */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(7,10,15,0.42) 0%, rgba(7,10,15,0.34) 48%, rgba(7,10,15,0.72) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

/** Plots ONLY real sourced points with labels and values */
const LabeledDataChart: React.FC<{ points: ChartPoint[]; color: string }> = ({ points, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(frame, [4, fps * 1.4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);

  const w = 860;
  const h = 230;
  const padX = 76;
  const padY = 44;

  const coords = points.map((p, i) => {
    const x = padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2);
    const y = padY + (1 - (p.value - min) / range) * (h - padY * 2);
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const totalLen = 1400;

  return (
    <div
      style={{
        background: 'rgba(7,10,15,0.78)',
        border: `2px solid ${color}66`,
        borderRadius: 22,
        padding: '22px 18px 18px',
      }}
    >
      <svg width="100%" viewBox={`0 0 ${w} ${h + 46}`}>
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={totalLen}
          strokeDashoffset={totalLen * (1 - draw)}
        />
        {coords.map((c, i) => {
          const dotShow = interpolate(
            frame,
            [i * Math.round(fps * 0.28), i * Math.round(fps * 0.28) + 8],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          );
          return (
            <g key={i} opacity={dotShow}>
              <circle cx={c.x} cy={c.y} r="10" fill={color} stroke="#FFFFFF" strokeWidth="3" />
              <text
                x={c.x}
                y={Math.max(24, c.y - 20)}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="24"
                fontWeight="900"
              >
                {c.value.toLocaleString('en-IN')}
              </text>
              <text
                x={c.x}
                y={h + 26}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="22"
                fontWeight="700"
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const HookScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame, fps, config: { damping: 14, stiffness: 210 } });
  const statText = useCountUpText(scene.big_stat, Math.round(fps * 1.1));
  const hasRealChart = (scene.chart_points || []).length >= 2;

  return (
    <AbsoluteFill
      style={{
        padding: '150px 58px 260px 58px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 20 }}>
        <div
          style={{
            alignSelf: 'flex-start',
            padding: '12px 26px',
            background: accent,
            color: '#FFFFFF',
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: 1.8,
            textTransform: 'uppercase',
            borderRadius: 10,
            opacity: punch,
          }}
        >
          {scene.kicker}
        </div>

        {scene.big_stat && (
          <div
            style={{
              fontSize: 138,
              lineHeight: 0.94,
              fontWeight: 900,
              color: accent,
              letterSpacing: -4.5,
              textShadow: '0 8px 34px rgba(0,0,0,0.75)',
              transform: `scale(${interpolate(punch, [0, 1], [0.84, 1])})`,
              transformOrigin: 'left center',
            }}
          >
            {statText}
          </div>
        )}

        <h1
          style={{
            fontSize: 76,
            lineHeight: 1.02,
            fontWeight: 900,
            margin: 0,
            letterSpacing: -2,
            color: '#FFFFFF',
            textShadow: '0 6px 26px rgba(0,0,0,0.8)',
          }}
        >
          {scene.headline}
        </h1>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 420 }}>
        {hasRealChart && (
          <LabeledDataChart points={scene.chart_points!} color={accent} />
        )}
        {scene.subtext && (
          <div
            style={{
              fontSize: 42,
              lineHeight: 1.24,
              fontWeight: 700,
              color: '#F8FAFC',
              borderLeft: `8px solid ${accent}`,
              paddingLeft: 24,
              textShadow: '0 4px 16px rgba(0,0,0,0.75)',
            }}
          >
            {scene.subtext}
          </div>
        )}
      </div>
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

  return (
    <AbsoluteFill
      style={{
        padding: '150px 56px 240px 56px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: 28,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 30, fontWeight: 900, letterSpacing: 2, color: accent }}>
          {scene.kicker}
        </span>
        <div style={{ display: 'flex', gap: 12 }}>
          {steps.map((st, idx) => (
            <div
              key={st.code}
              style={{
                width: idx === activeIdx ? 60 : 22,
                height: 12,
                borderRadius: 99,
                background: idx <= activeIdx ? accent : 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        </div>
      </div>

      <h2
        style={{
          fontSize: 68,
          lineHeight: 1.03,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.8,
          color: '#FFFFFF',
        }}
      >
        {scene.headline}
      </h2>

      {/* Expanded cards fill vertical middle/lower space cleanly */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 10 }}>
        {steps.map((st, idx) => {
          const isActive = idx === activeIdx;
          const localPop = spring({
            frame: isActive ? frame - activeIdx * perStep : 12,
            fps,
            config: { damping: 14, stiffness: 200 },
          });
          return (
            <div
              key={st.code}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                padding: '38px 36px',
                borderRadius: 22,
                background: isActive ? 'rgba(18,24,36,0.95)' : 'rgba(7,10,15,0.68)',
                borderLeft: `12px solid ${isActive ? accent : 'rgba(255,255,255,0.22)'}`,
                border: isActive ? `2px solid ${accent}` : '2px solid transparent',
                opacity: isActive ? 1 : 0.6,
                transform: `scale(${isActive ? interpolate(localPop, [0, 1], [0.97, 1.03]) : 0.97})`,
              }}
            >
              <div
                style={{
                  fontSize: 82,
                  fontWeight: 900,
                  color: isActive ? accent : 'rgba(255,255,255,0.4)',
                  minWidth: 118,
                  lineHeight: 1,
                }}
              >
                {st.code}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 50, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.08 }}>
                  {st.label}
                </div>
                <div style={{ fontSize: 38, fontWeight: 600, color: '#E2E8F0', marginTop: 10, lineHeight: 1.22 }}>
                  {st.detail}
                </div>
              </div>
            </div>
          );
        })}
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
  const activeIdx = Math.min(count - 1, Math.floor((frame / Math.max(1, durationInFrames)) * count));

  return (
    <AbsoluteFill
      style={{
        padding: '150px 54px 240px 54px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: 28,
      }}
    >
      <div>
        <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 2, color: accent, marginBottom: 10 }}>
          {scene.kicker}
        </div>
        <h2
          style={{
            fontSize: 68,
            lineHeight: 1.03,
            fontWeight: 900,
            margin: 0,
            letterSpacing: -1.8,
            color: '#FFFFFF',
          }}
        >
          {scene.headline}
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 12 }}>
        {items.map((item, i) => {
          const isActive = i === activeIdx;
          const enter = spring({
            frame: frame - i * Math.round(fps * 0.35),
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
                borderLeft: `12px solid ${color}`,
                borderRadius: 22,
                padding: '40px 34px',
                background: isActive ? 'rgba(20,26,38,0.96)' : 'rgba(7,10,15,0.72)',
                border: isActive ? `2.5px solid ${color}` : '2px solid transparent',
                opacity: isActive ? 1 : 0.68,
                transform: `scale(${isActive ? 1.03 : 0.98}) translateX(${interpolate(enter, [0, 1], [-36, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 54, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.06 }}>
                    {item.asset}
                  </div>
                  <div style={{ fontSize: 38, fontWeight: 600, color: '#E2E8F0', marginTop: 10 }}>
                    {item.note}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                  {item.move && (
                    <div style={{ fontSize: 50, fontWeight: 900, color }}>{item.move}</div>
                  )}
                  <div
                    style={{
                      padding: '12px 24px',
                      borderRadius: 10,
                      background: color,
                      color: INK,
                      fontSize: 28,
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
  const pulse = 1 + Math.sin(frame * 0.16) * 0.03;

  return (
    <AbsoluteFill
      style={{
        padding: '180px 58px 560px 58px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        gap: 36,
      }}
    >
      <div
        style={{
          padding: '14px 30px',
          borderRadius: 12,
          background: accent,
          color: '#FFFFFF',
          fontSize: 28,
          fontWeight: 900,
          letterSpacing: 2,
          opacity: enter,
        }}
      >
        {scene.kicker}
      </div>

      <h2
        style={{
          fontSize: 74,
          lineHeight: 1.04,
          fontWeight: 900,
          margin: 0,
          letterSpacing: -1.8,
          color: '#FFFFFF',
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        {scene.headline}
      </h2>

      {scene.action_point && (
        <div
          style={{
            fontSize: 46,
            lineHeight: 1.28,
            fontWeight: 700,
            color: '#F1F5F9',
            maxWidth: 920,
            opacity: enter,
          }}
        >
          {scene.action_point}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          gap: 22,
          marginTop: 16,
          opacity: enter,
          transform: `scale(${pulse})`,
        }}
      >
        <div
          style={{
            padding: '18px 32px',
            borderRadius: 12,
            background: accent,
            color: '#FFFFFF',
            fontSize: 30,
            fontWeight: 900,
          }}
        >
          IG {IG_HANDLE}
        </div>
        <div
          style={{
            padding: '18px 32px',
            borderRadius: 12,
            background: 'rgba(7,10,15,0.9)',
            border: '2.5px solid rgba(255,255,255,0.45)',
            color: '#FFFFFF',
            fontSize: 30,
            fontWeight: 900,
          }}
        >
          YT {YT_HANDLE}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Large captions in the safe lower-middle zone (above IG/Shorts buttons & descriptions) */
const KineticCaption: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 260 } });
  const words = text.trim().split(/\s+/);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 430,
        left: 52,
        right: 52,
        textAlign: 'center',
        transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
      }}
    >
      <div
        style={{
          display: 'inline-block',
          padding: '14px 26px',
          background: 'rgba(7,10,15,0.88)',
          border: `2px solid ${accent}88`,
          borderRadius: 16,
          fontSize: 54,
          lineHeight: 1.16,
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
            <FullBleedMedia bgImage={scene.bg_image} accent={accent} durationInFrames={dur} />
            {scene.id === 'hook' && <HookScene scene={scene} accent={accent} />}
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

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: 'rgba(255,255,255,0.2)' }}>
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
        <span style={{ fontSize: 26, fontWeight: 900, letterSpacing: 1.6, color: '#FFFFFF' }}>
          {(props.series_tag || props.category.toUpperCase()).replace(/\s*•\s*PART\s*\d+/i, '')}
        </span>
        <span style={{ fontSize: 26, fontWeight: 900, color: accent }}>{IG_HANDLE}</span>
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