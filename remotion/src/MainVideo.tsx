import React from 'react';
import {
  AbsoluteFill, Audio, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily } = loadFont();

export type DataPoint = { label: string; value: number; display: string };
export type CaptionChunk = { text: string; start: number; end: number };
export type VideoProps = {
  category: string;
  accent_color: string;
  hook: string;
  subhook: string;
  visual_type: 'bar_chart' | 'vs_comparison' | 'stat_counter' | 'timeline';
  headline_stat: string;
  data_points: DataPoint[];
  takeaway: string;
  durationInSeconds: number;
  captions: CaptionChunk[];
};

const BRAND_HANDLE = '@metricmint.in'; // Update to match your exact handle if different

export const MainVideo: React.FC<VideoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const progress = (frame / Math.max(durationInFrames - 1, 1)) * 100;
  const hookIn = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.12);

  return (
    <AbsoluteFill
      style={{
        fontFamily,
        backgroundColor: '#070B14',
        color: '#F8FAFC',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -200,
          background: `radial-gradient(circle at ${50 + Math.sin(t * 0.4) * 12}% 25%, ${props.accent_color}33 0%, transparent 55%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: 'rgba(255,255,255,0.08)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: props.accent_color }} />
      </div>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          padding: '130px 76px 260px 76px',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              padding: '12px 24px',
              borderRadius: 999,
              background: `${props.accent_color}22`,
              border: `1.5px solid ${props.accent_color}66`,
              color: props.accent_color,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 0.8,
            }}
          >
            {props.category.toUpperCase()}
          </div>
          <div style={{ fontSize: 28, color: '#94A3B8', fontWeight: 600 }}>{BRAND_HANDLE}</div>
        </div>

        <div
          style={{
            transform: `translateY(${interpolate(hookIn, [0, 1], [40, 0])}px)`,
            opacity: hookIn,
            marginTop: 20,
          }}
        >
          <h1 style={{ fontSize: 78, lineHeight: 1.08, fontWeight: 800, margin: 0, letterSpacing: -1.5 }}>
            {props.hook}
          </h1>
          <p style={{ fontSize: 34, color: '#94A3B8', marginTop: 20, fontWeight: 500 }}>{props.subhook}</p>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1.5px solid rgba(255,255,255,0.12)',
            borderRadius: 36,
            padding: '48px 44px',
            boxShadow: '0 24px 80px rgba(0,0,0,0.45)',
          }}
        >
          {props.visual_type === 'stat_counter' && (
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ fontSize: 126, fontWeight: 800, color: props.accent_color, lineHeight: 1 }}>
                {props.headline_stat}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
            {props.data_points.map((item, idx) => {
              const appear = spring({ frame: frame - (idx * 10 + 12), fps, config: { damping: 15 } });
              const widthPct = Math.max(8, Math.min(100, item.value)) * appear;

              if (props.visual_type === 'timeline') {
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 24, opacity: appear }}>
                    <div style={{ width: 52, height: 52, borderRadius: 999, background: props.accent_color, color: '#070B14', fontSize: 28, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 34, fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: 30, color: props.accent_color, fontWeight: 700 }}>{item.display}</div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={idx} style={{ opacity: appear }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 32, fontWeight: 700 }}>
                    <span>{item.label}</span>
                    <span style={{ color: props.accent_color }}>{item.display}</span>
                  </div>
                  <div style={{ width: '100%', height: 28, background: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${widthPct}%`, height: '100%', background: props.accent_color, borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            padding: '26px 32px',
            borderLeft: `6px solid ${props.accent_color}`,
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 16,
            fontSize: 30,
            fontWeight: 600,
            color: '#E2E8F0',
          }}
        >
          {props.takeaway}
        </div>
      </div>

      {activeCaption && (
        <div style={{ position: 'absolute', bottom: 135, left: 60, right: 60, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '14px 32px',
              borderRadius: 18,
              background: 'rgba(7,11,20,0.9)',
              border: `2px solid ${props.accent_color}88`,
              fontSize: 42,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: -0.5,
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
