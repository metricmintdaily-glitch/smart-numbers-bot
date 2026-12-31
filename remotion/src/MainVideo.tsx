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

const INK = '#0F172A';
const GREEN = '#059669';
const RED = '#DC2626';
const AMBER = '#D97706';

export type CaptionChunk = { text: string; start: number; end: number };
export type Mood = 'shocked' | 'thinking' | 'explaining' | 'happy';

export type Scene = {
  id: 'hook' | 'process' | 'impact' | 'takeaway';
  tab_label?: string;
  speaker?: 'rohan' | 'priya';
  rohan_mood?: Mood;
  priya_mood?: Mood;
  kicker: string;
  headline: string;
  big_stat?: string;
  subtext?: string;
  analogy_line?: string;
  chart_trend?: 'up' | 'down' | 'volatile' | 'none';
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
  visual_metaphor?: string;
  has_real_data?: boolean;
  durationInSeconds: number;
  captions: CaptionChunk[];
  scenes: Scene[];
};

const SCENE_BG: Record<Scene['id'], string> = {
  hook: '#FEF3C7',      // warm cream yellow
  process: '#E0F2FE',   // crisp sky blue
  impact: '#EDE9FE',    // soft lavender
  takeaway: '#DCFCE7',  // fresh mint
};

/** 2D SVG Character with blinking, expressions, and speaking bounce */
const CharacterSVG: React.FC<{
  name: 'Rohan' | 'Priya';
  isSpeaking: boolean;
  mood: Mood;
  shirtColor: string;
  accent: string;
}> = ({ name, isSpeaking, mood, shirtColor, accent }) => {
  const frame = useCurrentFrame();
  const bounce = isSpeaking ? Math.abs(Math.sin(frame * 0.32)) * -10 : Math.sin(frame * 0.06) * -3;
  const blink = frame % 95 > 89;
  const mouthOpen = isSpeaking ? 6 + Math.abs(Math.sin(frame * 0.45)) * 10 : mood === 'shocked' ? 12 : 4;
  const isPriya = name === 'Priya';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `translateY(${bounce}px) scale(${isSpeaking ? 1.05 : 0.94})`,
        opacity: isSpeaking ? 1 : 0.82,
      }}
    >
      {/* Active speaker pill */}
      <div
        style={{
          marginBottom: 8,
          padding: '6px 18px',
          borderRadius: 999,
          background: isSpeaking ? accent : '#FFFFFF',
          color: isSpeaking ? '#FFFFFF' : '#475569',
          border: `3px solid ${INK}`,
          fontSize: 22,
          fontWeight: 900,
        }}
      >
        {name.toUpperCase()}
      </div>

      <svg width="240" height="270" viewBox="0 0 240 270">
        {/* Soft floor shadow */}
        <ellipse cx="120" cy="256" rx="74" ry="12" fill="rgba(15,23,42,0.14)" />

        {/* Shoulders / torso */}
        <path
          d="M 48 252 Q 48 184 120 184 Q 192 184 192 252 Z"
          fill={shirtColor}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <path d="M 96 186 L 120 214 L 144 186" fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />

        {/* Neck */}
        <rect x="104" y="158" width="32" height="32" rx="10" fill="#E8B896" stroke={INK} strokeWidth="5" />

        {/* Back hair for Priya */}
        {isPriya && (
          <path
            d="M 60 112 Q 52 178 82 184 L 158 184 Q 188 178 180 112 Z"
            fill="#1E293B"
            stroke={INK}
            strokeWidth="5"
          />
        )}

        {/* Ears */}
        <circle cx="62" cy="112" r="14" fill="#E8B896" stroke={INK} strokeWidth="5" />
        <circle cx="178" cy="112" r="14" fill="#E8B896" stroke={INK} strokeWidth="5" />

        {/* Head */}
        <ellipse cx="120" cy="108" rx="58" ry="62" fill="#F1C7A8" stroke={INK} strokeWidth="6" />

        {/* Front Hair */}
        {isPriya ? (
          <path
            d="M 62 96 Q 68 42 124 44 Q 174 44 178 96 Q 150 66 116 74 Q 82 70 62 96 Z"
            fill="#1E293B"
            stroke={INK}
            strokeWidth="5"
          />
        ) : (
          <path
            d="M 62 96 Q 62 42 120 42 Q 178 42 178 96 Q 154 70 120 74 Q 86 70 62 96 Z"
            fill="#1E293B"
            stroke={INK}
            strokeWidth="5"
          />
        )}

        {/* Brows */}
        <path
          d={mood === 'shocked' ? 'M 86 82 Q 98 72 108 82' : 'M 86 88 Q 98 83 108 88'}
          fill="none"
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={mood === 'shocked' ? 'M 132 82 Q 142 72 154 82' : 'M 132 88 Q 142 83 154 88'}
          fill="none"
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Eyes */}
        {blink ? (
          <>
            <line x1="88" y1="104" x2="106" y2="104" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="134" y1="104" x2="152" y2="104" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="97" cy="104" r={mood === 'shocked' ? 8 : 6.5} fill={INK} />
            <circle cx="143" cy="104" r={mood === 'shocked' ? 8 : 6.5} fill={INK} />
            <circle cx="99" cy="101" r="2.2" fill="#FFFFFF" />
            <circle cx="145" cy="101" r="2.2" fill="#FFFFFF" />
          </>
        )}

        {/* Glasses for Priya */}
        {isPriya && (
          <g fill="none" stroke={INK} strokeWidth="4">
            <rect x="82" y="92" width="30" height="24" rx="7" />
            <rect x="128" y="92" width="30" height="24" rx="7" />
            <line x1="112" y1="104" x2="128" y2="104" />
          </g>
        )}

        {/* Cheeks */}
        <circle cx="84" cy="124" r="8" fill="#F43F5E" opacity="0.22" />
        <circle cx="156" cy="124" r="8" fill="#F43F5E" opacity="0.22" />

        {/* Mouth */}
        {mood === 'happy' && !isSpeaking ? (
          <path d="M 102 134 Q 120 152 138 134" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        ) : mood === 'thinking' && !isSpeaking ? (
          <line x1="108" y1="138" x2="134" y2="135" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        ) : (
          <ellipse cx="120" cy="138" rx={isSpeaking ? 13 : 11} ry={mouthOpen} fill="#7F1D1D" stroke={INK} strokeWidth="4" />
        )}

        {/* Small speech indicator bubble for active speaker */}
        {isSpeaking && (
          <g transform={`translate(${isPriya ? -6 : 196}, 30)`}>
            <circle cx="24" cy="24" r="20" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx="16" cy="24" r="3" fill={accent} />
            <circle cx="24" cy="24" r="3" fill={accent} />
            <circle cx="32" cy="24" r="3" fill={accent} />
          </g>
        )}
      </svg>
    </div>
  );
};

/** Top whiteboard progress tabs (inspired by reference explainer board) */
const BoardTabs: React.FC<{ scenes: Scene[]; activeIdx: number; accent: string }> = ({
  scenes,
  activeIdx,
  accent,
}) => (
  <div style={{ display: 'flex', gap: 10, paddingBottom: 18, borderBottom: '3px solid #E2E8F0' }}>
    {scenes.map((s, idx) => {
      const active = idx === activeIdx;
      const done = idx < activeIdx;
      return (
        <div
          key={s.id}
          style={{
            flex: 1,
            textAlign: 'center',
            padding: '10px 8px',
            borderRadius: 12,
            background: active ? accent : done ? INK : '#F1F5F9',
            color: active || done ? '#FFFFFF' : '#64748B',
            fontSize: 20,
            fontWeight: 900,
            letterSpacing: 0.6,
          }}
        >
          {s.tab_label || s.id.toUpperCase()}
        </div>
      );
    })}
  </div>
);

/** Whiteboard inner content per scene */
const WhiteboardContent: React.FC<{
  scene: Scene;
  accent: string;
  metaphor?: string;
  durationInFrames: number;
}> = ({ scene, accent, metaphor, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 210 } });

  if (scene.id === 'hook') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, paddingTop: 28, textAlign: 'center', alignItems: 'center' }}>
        <div
          style={{
            padding: '8px 20px',
            borderRadius: 999,
            background: `${accent}18`,
            border: `2.5px solid ${accent}`,
            color: accent,
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: 1.2,
          }}
        >
          {scene.kicker}
        </div>

        {scene.big_stat && (
          <div
            style={{
              fontSize: 108,
              lineHeight: 0.96,
              fontWeight: 900,
              color: accent,
              letterSpacing: -3.5,
              transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
            }}
          >
            {scene.big_stat}
          </div>
        )}

        <h1
          style={{
            fontSize: 56,
            lineHeight: 1.06,
            fontWeight: 900,
            color: INK,
            margin: 0,
            letterSpacing: -1.6,
          }}
        >
          {scene.headline}
        </h1>

        {scene.subtext && (
          <div
            style={{
              padding: '16px 26px',
              borderRadius: 16,
              background: '#F8FAFC',
              border: `3px dashed ${INK}`,
              fontSize: 32,
              fontWeight: 800,
              color: '#1E293B',
            }}
          >
            {scene.subtext}
          </div>
        )}

        {(scene.analogy_line || metaphor) && (
          <div style={{ fontSize: 26, fontWeight: 800, color: '#475569' }}>
            Example: <span style={{ color: accent }}>{scene.analogy_line || metaphor}</span>
          </div>
        )}
      </div>
    );
  }

  if (scene.id === 'process') {
    const steps = scene.steps || [];
    const perStep = Math.max(1, durationInFrames / Math.max(1, steps.length));
    const activeStep = Math.min(Math.max(0, steps.length - 1), Math.floor(frame / perStep));

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingTop: 22 }}>
        <div style={{ fontSize: 24, fontWeight: 900, color: accent, letterSpacing: 1.4 }}>
          {scene.kicker}
        </div>
        <h2 style={{ fontSize: 48, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
          {scene.headline}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 6 }}>
          {steps.map((st, idx) => {
            const lit = idx === activeStep;
            return (
              <div
                key={st.code}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  padding: '22px 24px',
                  borderRadius: 18,
                  background: lit ? '#FFFBEB' : '#F8FAFC',
                  border: `3.5px solid ${lit ? accent : '#CBD5E1'}`,
                  transform: `scale(${lit ? 1.02 : 0.98})`,
                }}
              >
                <div
                  style={{
                    minWidth: 68,
                    height: 68,
                    borderRadius: 14,
                    background: lit ? accent : INK,
                    color: '#FFFFFF',
                    fontSize: 30,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {st.code}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 36, fontWeight: 900, color: INK, lineHeight: 1.08 }}>
                    {st.label}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: '#334155', marginTop: 4 }}>
                    {st.detail}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (scene.id === 'impact') {
    const items = scene.items || [];
    const activeIdx = Math.min(
      Math.max(0, items.length - 1),
      Math.floor((frame / Math.max(1, durationInFrames)) * Math.max(1, items.length))
    );

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingTop: 22 }}>
        <div style={{ fontSize: 24, fontWeight: 900, color: accent, letterSpacing: 1.4 }}>
          {scene.kicker}
        </div>
        <h2 style={{ fontSize: 48, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
          {scene.headline}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 6 }}>
          {items.map((item, i) => {
            const lit = i === activeIdx;
            const upper = (item.tag || '').toUpperCase();
            const isWatch = upper.includes('WATCH') || upper.includes('FLAT');
            const color = isWatch ? AMBER : item.direction === 'up' ? GREEN : RED;

            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  padding: '22px 24px',
                  borderRadius: 18,
                  background: lit ? '#FFFFFF' : '#F8FAFC',
                  borderLeft: `10px solid ${color}`,
                  border: `3px solid ${lit ? color : '#E2E8F0'}`,
                  transform: `scale(${lit ? 1.02 : 0.98})`,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 38, fontWeight: 900, color: INK, lineHeight: 1.08 }}>
                    {item.asset}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: '#475569', marginTop: 4 }}>
                    {item.note}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  {item.move && (
                    <div style={{ fontSize: 34, fontWeight: 900, color }}>{item.move}</div>
                  )}
                  <div
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      background: color,
                      color: '#FFFFFF',
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    {isWatch ? '● ' : item.direction === 'up' ? '▲ ' : '▼ '}
                    {upper}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Takeaway
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26, paddingTop: 34, alignItems: 'center', textAlign: 'center' }}>
      <div
        style={{
          padding: '8px 22px',
          borderRadius: 999,
          background: accent,
          color: '#FFFFFF',
          fontSize: 24,
          fontWeight: 900,
          letterSpacing: 1.2,
        }}
      >
        {scene.kicker}
      </div>
      <h2 style={{ fontSize: 54, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
        {scene.headline}
      </h2>
      {scene.action_point && (
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 18,
            background: '#F0FDF4',
            border: `3.5px solid ${accent}`,
            fontSize: 36,
            fontWeight: 800,
            color: INK,
            lineHeight: 1.28,
          }}
        >
          {scene.action_point}
        </div>
      )}
      <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <div style={{ padding: '12px 22px', borderRadius: 12, background: INK, color: '#FFFFFF', fontSize: 24, fontWeight: 900 }}>
          IG {IG_HANDLE}
        </div>
        <div style={{ padding: '12px 22px', borderRadius: 12, background: accent, color: '#FFFFFF', fontSize: 24, fontWeight: 900 }}>
          YT {YT_HANDLE}
        </div>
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

  const activeSceneIdx = Math.max(
    0,
    props.scenes.findIndex((s) => t >= s.start && t < s.end)
  );
  const currentIdx =
    t >= (props.scenes[props.scenes.length - 1]?.start ?? 999)
      ? props.scenes.length - 1
      : activeSceneIdx;
  const scene = props.scenes[currentIdx] || props.scenes[0];
  const bg = SCENE_BG[scene?.id] || '#FEF3C7';
  const activeCaption = props.captions.find((c) => t >= c.start && t <= c.end + 0.16);
  const sceneStartFrame = Math.round((scene?.start || 0) * fps);
  const sceneDurFrames = Math.max(20, Math.round(((scene?.end || 10) - (scene?.start || 0)) * fps));

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: bg, overflow: 'hidden' }}>
      {/* Soft notebook dot grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(15,23,42,0.08) 2px, transparent 2px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Top progress bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: 'rgba(15,23,42,0.1)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      {/* Header bar */}
      <div
        style={{
          position: 'absolute',
          top: 42,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            padding: '8px 18px',
            borderRadius: 10,
            background: INK,
            color: '#FFFFFF',
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 1,
          }}
        >
          {props.series_tag || props.category.toUpperCase()}
        </div>
        <span style={{ fontSize: 24, fontWeight: 900, color: INK }}>{IG_HANDLE}</span>
      </div>

      {/* MAIN WHITEBOARD */}
      <div
        style={{
          position: 'absolute',
          top: 118,
          left: 44,
          right: 44,
          height: 830,
          borderRadius: 34,
          background: '#FFFFFF',
          border: `5px solid ${INK}`,
          boxShadow: '10px 12px 0px #0F172A',
          padding: '28px 34px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <BoardTabs scenes={props.scenes} activeIdx={currentIdx} accent={accent} />
        <Sequence from={sceneStartFrame} durationInFrames={sceneDurFrames} layout="none">
          <WhiteboardContent
            scene={scene}
            accent={accent}
            metaphor={props.visual_metaphor}
            durationInFrames={sceneDurFrames}
          />
        </Sequence>
      </div>

      {/* PUNCHY HINGLISH CAPTION BAR (safe zone above buttons/descriptions) */}
      {activeCaption && (
        <div
          style={{
            position: 'absolute',
            top: 992,
            left: 52,
            right: 52,
            textAlign: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '14px 28px',
              borderRadius: 16,
              background: INK,
              color: '#FFFFFF',
              fontSize: 44,
              fontWeight: 900,
              lineHeight: 1.15,
              boxShadow: `0 6px 0 ${accent}`,
            }}
          >
            {activeCaption.text}
          </span>
        </div>
      )}

      {/* 2D CHARACTER DUO STAGE */}
      <div
        style={{
          position: 'absolute',
          bottom: 340,
          left: 60,
          right: 60,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <CharacterSVG
          name="Rohan"
          isSpeaking={scene?.speaker !== 'priya'}
          mood={scene?.rohan_mood || 'thinking'}
          shirtColor="#2563EB"
          accent={accent}
        />
        <CharacterSVG
          name="Priya"
          isSpeaking={scene?.speaker === 'priya'}
          mood={scene?.priya_mood || 'explaining'}
          shirtColor="#0D9488"
          accent={accent}
        />
      </div>

      {/* Bottom accent bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 310,
          background: 'rgba(15,23,42,0.06)',
          borderTop: `4px solid ${INK}`,
        }}
      />

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};