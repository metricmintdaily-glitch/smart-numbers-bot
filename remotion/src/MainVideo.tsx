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
  id: 'hook' | 'context' | 'impact' | 'takeaway';
  kicker: string;
  headline: string;
  big_stat?: string;
  subtext?: string;
  points?: { step: string; title: string; detail: string }[];
  items?: { asset: string; direction: 'up' | 'down' | 'neutral'; tag: string; note: string }[];
  action_point?: string;
  cta?: string;
  narration: string;
  start: number;
  end: number;
};

export type VideoProps = {
  category: string;
  accent_color: string;
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

const SceneShell: React.FC<{ scene: Scene; accent: string; children: React.ReactNode }> = ({
  scene, accent, children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });

  return (
    <AbsoluteFill
      style={{
        padding: '150px 72px 280px 72px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 34,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [48, 0])}px)`,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '10px 22px',
          borderRadius: 10,
          background: `${accent}26`,
          border: `1.5px solid ${accent}`,
          color: accent,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 1.8,
        }}
      >
        {scene.kicker}
      </div>

      <h1 style={{ fontSize: 72, lineHeight: 1.06, fontWeight: 800, margin: 0, letterSpacing: -1.8 }}>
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
  const accent = props.accent_color || '#F59E0B';
  const progress = (frame / Math.max(durationInFrames - 1, 1)) * 100;
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.14);

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: '#0B0E14', color: '#F8FAFC', overflow: 'hidden' }}>
      {/* Animated background glow */}
      <div
        style={{
          position: 'absolute',
          inset: -250,
          background: `radial-gradient(circle at ${50 + Math.sin(t * 0.55) * 18}% ${30 + Math.cos(t * 0.4) * 10}%, ${accent}38 0%, transparent 52%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '58px 58px',
          transform: `translateY(${(t * 14) % 58}px)`,
        }}
      />

      {/* Top progress bar & brand header */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: 'rgba(255,255,255,0.08)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 60,
          left: 72,
          right: 72,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 26,
          fontWeight: 700,
          color: '#CBD5E1',
        }}
      >
        <span>{props.category.toUpperCase()}</span>
        <span style={{ color: accent }}>{BRAND_HANDLE}</span>
      </div>

      {/* Render each scene in sequence */}
      {props.scenes.map((scene, idx) => {
        const from = Math.round(scene.start * fps);
        const dur = Math.max(15, Math.round((scene.end - scene.start) * fps));

        return (
          <Sequence key={scene.id + idx} from={from} durationInFrames={dur}>
            <SceneShell scene={scene} accent={accent}>
              {scene.id === 'hook' && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '54px 44px',
                    borderRadius: 32,
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: `2px solid ${accent}66`,
                    textAlign: 'center',
                    boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
                  }}
                >
                  <div style={{ fontSize: 106, fontWeight: 900, color: accent, letterSpacing: -2, lineHeight: 1.05 }}>
                    {scene.big_stat}
                  </div>
                  <div style={{ fontSize: 34, color: '#E2E8F0', marginTop: 22, fontWeight: 600 }}>
                    {scene.subtext}
                  </div>
                </div>
              )}

              {scene.id === 'context' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
                  {(scene.points || []).map((pt, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 24,
                        padding: '28px 32px',
                        borderRadius: 24,
                        background: 'rgba(15, 23, 42, 0.82)',
                        border: '1.5px solid rgba(255,255,255,0.12)',
                      }}
                    >
                      <div
                        style={{
                          minWidth: 74,
                          height: 74,
                          borderRadius: 18,
                          background: accent,
                          color: '#0B0E14',
                          fontSize: 32,
                          fontWeight: 900,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {pt.step}
                      </div>
                      <div>
                        <div style={{ fontSize: 36, fontWeight: 800 }}>{pt.title}</div>
                        <div style={{ fontSize: 28, color: '#94A3B8', marginTop: 4 }}>{pt.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {scene.id === 'impact' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {(scene.items || []).map((item, i) => {
                    const color = item.direction === 'up' ? '#10B981' : item.direction === 'down' ? '#EF4444' : '#F59E0B';
                    return (
                      <div
                        key={i}
                        style={{
                          padding: '30px 34px',
                          borderRadius: 24,
                          background: 'rgba(15, 23, 42, 0.86)',
                          borderLeft: `8px solid ${color}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 36, fontWeight: 800 }}>{item.asset}</div>
                          <div style={{ fontSize: 26, color: '#CBD5E1', marginTop: 6 }}>{item.note}</div>
                        </div>
                        <div
                          style={{
                            padding: '12px 22px',
                            borderRadius: 999,
                            background: `${color}22`,
                            border: `1.5px solid ${color}`,
                            color,
                            fontSize: 24,
                            fontWeight: 800,
                          }}
                        >
                          {item.tag}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {scene.id === 'takeaway' && (
                <div
                  style={{
                    padding: '46px 40px',
                    borderRadius: 28,
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: `2px solid ${accent}88`,
                  }}
                >
                  <div style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.35, color: '#F8FAFC' }}>
                    {scene.action_point}
                  </div>
                  <div
                    style={{
                      marginTop: 32,
                      paddingTop: 26,
                      borderTop: '1px solid rgba(255,255,255,0.14)',
                      fontSize: 30,
                      fontWeight: 800,
                      color: accent,
                    }}
                  >
                    {scene.cta}
                  </div>
                </div>
              )}
            </SceneShell>
          </Sequence>
        );
      })}

      {/* Synced captions */}
      {activeCaption && (
        <div style={{ position: 'absolute', bottom: 130, left: 56, right: 56, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '14px 30px',
              borderRadius: 16,
              background: 'rgba(11, 14, 20, 0.94)',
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
