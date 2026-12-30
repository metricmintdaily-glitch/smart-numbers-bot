import React from 'react';
import {
  AbsoluteFill, Audio, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily } = loadFont();
const BRAND_HANDLE = '@metricmint.in';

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

const AnimatedChartSVG: React.FC<{ trend: 'up' | 'down' | 'volatile'; color: string; frame: number; fps: number }> = ({
  trend, color, frame, fps,
}) => {
  const draw = interpolate(frame, [8, fps * 2.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const paths = {
    up: 'M 20 210 L 140 185 L 240 198 L 360 130 L 490 142 L 620 75 L 760 40',
    down: 'M 20 45 L 150 75 L 260 60 L 390 125 L 510 112 L 640 175 L 760 210',
    volatile: 'M 20 140 L 130 65 L 250 185 L 370 50 L 500 170 L 630 85 L 760 115',
  };
  const d = paths[trend] || paths.volatile;
  const totalLen = 960;

  return (
    <svg width="100%" viewBox="0 0 780 240" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="chartGlow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      {[60, 120, 180].map((y) => (
        <line key={y} x1="0" y1={y} x2="780" y2={y} stroke="rgba(255,255,255,0.14)" strokeDasharray="6 8" />
      ))}
      <path
        d={d}
        fill="none"
        stroke="url(#chartGlow)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={totalLen}
        strokeDashoffset={totalLen * (1 - draw)}
      />
      <circle
        cx={interpolate(draw, [0, 1], [20, 760])}
        cy={trend === 'up' ? interpolate(draw, [0, 1], [210, 40]) : trend === 'down' ? interpolate(draw, [0, 1], [45, 210]) : 115 + Math.sin(draw * 12) * 35}
        r={12}
        fill={color}
        style={{ filter: `drop-shadow(0 0 12px ${color})` }}
      />
    </svg>
  );
};

const ProcessFlowScene: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = scene.steps || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>
      {steps.map((st, idx) => {
        const startFrame = idx * Math.round(fps * 1.4);
        const pop = spring({ frame: frame - startFrame, fps, config: { damping: 14, stiffness: 130 } });
        const lineDraw = interpolate(frame, [startFrame + 10, startFrame + Math.round(fps * 0.9)], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        return (
          <React.Fragment key={idx}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                padding: '30px 34px',
                borderRadius: 26,
                background: pop > 0.2 ? 'rgba(9, 13, 22, 0.72)' : 'rgba(9, 13, 22, 0.3)',
                backdropFilter: 'blur(14px)',
                border: `2px solid ${pop > 0.5 ? accent : 'rgba(255,255,255,0.2)'}`,
                transform: `translateX(${interpolate(pop, [0, 1], [-40, 0])}px) scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
                opacity: Math.max(0.25, pop),
                boxShadow: pop > 0.8 ? '0 16px 40px rgba(0,0,0,0.45)' : 'none',
              }}
            >
              <div
                style={{
                  minWidth: 82,
                  height: 82,
                  borderRadius: 22,
                  background: accent,
                  color: '#0B0E14',
                  fontSize: 34,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {st.code}
              </div>
              <div>
                <div style={{ fontSize: 38, fontWeight: 800, color: '#FFFFFF' }}>{st.label}</div>
                <div style={{ fontSize: 28, color: '#E2E8F0', marginTop: 6 }}>{st.detail}</div>
              </div>
            </div>

            {idx < steps.length - 1 && (
              <div style={{ height: 64, display: 'flex', alignItems: 'center', paddingLeft: 72 }}>
                <svg width="24" height="64" viewBox="0 0 24 64">
                  <line x1="12" y1="0" x2="12" y2={54 * lineDraw} stroke={accent} strokeWidth="5" strokeLinecap="round" />
                  {lineDraw > 0.85 && <polygon points="4,46 20,46 12,60" fill={accent} />}
                </svg>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const ImpactScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {(scene.items || []).map((item, i) => {
        const startFrame = i * Math.round(fps * 1.1);
        const enter = spring({ frame: frame - startFrame, fps, config: { damping: 14 } });
        const barFill = interpolate(frame, [startFrame + 6, startFrame + Math.round(fps * 1.1)], [0, item.strength || 65], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const color = item.direction === 'up' ? '#10B981' : item.direction === 'down' ? '#EF4444' : '#F59E0B';

        return (
          <div
            key={i}
            style={{
              padding: '30px 34px',
              borderRadius: 24,
              background: 'rgba(9, 13, 22, 0.74)',
              backdropFilter: 'blur(14px)',
              borderLeft: `8px solid ${color}`,
              borderTop: '1px solid rgba(255,255,255,0.12)',
              borderRight: '1px solid rgba(255,255,255,0.12)',
              borderBottom: '1px solid rgba(255,255,255,0.12)',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 36, fontWeight: 800 }}>{item.asset}</div>
                <div style={{ fontSize: 25, color: '#CBD5E1', marginTop: 4 }}>{item.note}</div>
              </div>
              <div
                style={{
                  padding: '10px 20px',
                  borderRadius: 999,
                  background: `${color}28`,
                  border: `1.5px solid ${color}`,
                  color,
                  fontSize: 24,
                  fontWeight: 800,
                }}
              >
                {item.direction === 'up' ? '▲ ' : item.direction === 'down' ? '▼ ' : '● '}
                {item.tag}
              </div>
            </div>
            <div style={{ width: '100%', height: 18, background: 'rgba(255,255,255,0.14)', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${barFill}%`, height: '100%', background: color, borderRadius: 999 }} />
            </div>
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
  const zoom = interpolate(frame, [0, Math.max(durationInFrames, 1)], [1.0, 1.14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panY = interpolate(frame, [0, Math.max(durationInFrames, 1)], [0, -24], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#070A10' }}>
      {bgImage ? (
        <img
          src={staticFile(bgImage)}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom}) translateY(${panY}px)`,
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: `radial-gradient(circle at 50% 30%, ${accent}44 0%, #070A10 70%)`,
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,15,0.72) 0%, rgba(6,9,15,0.42) 45%, rgba(6,9,15,0.84) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const MainVideo: React.FC<VideoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const accent = props.accent_color || '#F59E0B';
  const progress = (frame / Math.max(durationInFrames - 1, 1)) * 100;
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.14);

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: '#070A10', color: '#F8FAFC', overflow: 'hidden' }}>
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
              {scene.id === 'impact' && <ImpactScene scene={scene} />}
              {scene.id === 'takeaway' && (
                <div
                  style={{
                    padding: '48px 42px',
                    borderRadius: 30,
                    background: 'rgba(9, 13, 22, 0.78)',
                    backdropFilter: 'blur(16px)',
                    border: `2px solid ${accent}`,
                    boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
                  }}
                >
                  <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.32, color: '#FFFFFF' }}>
                    {scene.action_point}
                  </div>
                  <div
                    style={{
                      marginTop: 34,
                      paddingTop: 26,
                      borderTop: '1px solid rgba(255,255,255,0.2)',
                      fontSize: 30,
                      fontWeight: 800,
                      color: accent,
                    }}
                  >
                    {scene.part_two_hook}
                  </div>
                </div>
              )}
            </SceneFrame>
          </Sequence>
        );
      })}

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: 'rgba(255,255,255,0.18)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 70,
          right: 70,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 25,
          fontWeight: 800,
          color: '#FFFFFF',
          textShadow: '0 2px 12px rgba(0,0,0,0.75)',
        }}
      >
        <span>{props.series_tag || props.category.toUpperCase()}</span>
        <span style={{ color: accent }}>{BRAND_HANDLE}</span>
      </div>

      {activeCaption && (
        <div style={{ position: 'absolute', bottom: 132, left: 54, right: 54, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '14px 30px',
              borderRadius: 16,
              background: 'rgba(6, 9, 15, 0.88)',
              backdropFilter: 'blur(10px)',
              border: `2px solid ${accent}`,
              fontSize: 40,
              fontWeight: 800,
              color: '#FFFFFF',
            }}
          >
            {activeCaption.text}
          </span>
        </div>
      )}

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};

const SceneFrame: React.FC<{ scene: Scene; accent: string; children: React.ReactNode }> = ({ scene, accent, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });

  return (
    <AbsoluteFill
      style={{
        padding: '150px 70px 280px 70px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 32,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [44, 0])}px)`,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '10px 22px',
          borderRadius: 10,
          background: `${accent}33`,
          backdropFilter: 'blur(8px)',
          border: `1.5px solid ${accent}`,
          color: '#FFFFFF',
          fontSize: 23,
          fontWeight: 800,
          letterSpacing: 1.8,
        }}
      >
        {scene.kicker}
      </div>
      <h1
        style={{
          fontSize: 70,
          lineHeight: 1.06,
          fontWeight: 800,
          margin: 0,
          letterSpacing: -1.6,
          textShadow: '0 4px 24px rgba(0,0,0,0.65)',
        }}
      >
        {scene.headline}
      </h1>
      {children}
    </AbsoluteFill>
  );
};

const HookCard: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 120 } });

  return (
    <div
      style={{
        padding: '44px 40px 38px',
        borderRadius: 32,
        background: 'rgba(9, 13, 22, 0.72)',
        backdropFilter: 'blur(16px)',
        border: `2px solid ${accent}aa`,
        boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
        transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
      }}
    >
      <div style={{ fontSize: 84, fontWeight: 900, color: accent, textAlign: 'center', lineHeight: 1.05, marginBottom: 18 }}>
        {scene.big_stat}
      </div>
      <AnimatedChartSVG trend={scene.chart_trend || 'volatile'} color={accent} frame={frame} fps={fps} />
      <div style={{ fontSize: 32, color: '#F8FAFC', marginTop: 18, fontWeight: 600, textAlign: 'center' }}>
        {scene.subtext}
      </div>
    </div>
  );
};