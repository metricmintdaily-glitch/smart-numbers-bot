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
  hook: '#FEF3C7',
  process: '#E0F2FE',
  impact: '#EDE9FE',
  takeaway: '#DCFCE7',
};

/** 2D SVG Character with distinct male/female design and animated arms/hands */
const CharacterSVG: React.FC<{
  name: 'Rohan' | 'Priya';
  isSpeaking: boolean;
  mood: Mood;
  shirtColor: string;
  accent: string;
}> = ({ name, isSpeaking, mood, shirtColor, accent }) => {
  const frame = useCurrentFrame();
  const isPriya = name === 'Priya';

  const bounce = isSpeaking ? Math.abs(Math.sin(frame * 0.28)) * -9 : Math.sin(frame * 0.06) * -3;
  const headTilt = isSpeaking ? Math.sin(frame * 0.14) * 3 : 0;
  const blink = frame % 92 > 86;
  const mouthH = isSpeaking ? 5 + Math.abs(Math.sin(frame * 0.44)) * 9 : mood === 'shocked' ? 11 : 4;

  // Hand animation angles based on mood & speaker
  const leftArmAngle = isSpeaking
    ? mood === 'shocked'
      ? -48 + Math.sin(frame * 0.28) * 10
      : mood === 'happy'
        ? -24 + Math.sin(frame * 0.22) * 18
        : -18 + Math.sin(frame * 0.2) * 16
    : mood === 'shocked'
      ? -40
      : 10;

  const rightArmAngle = isSpeaking
    ? mood === 'shocked'
      ? 48 + Math.cos(frame * 0.28) * 10
      : mood === 'thinking'
        ? -130 + Math.sin(frame * 0.16) * 5
        : isPriya
          ? -105 + Math.sin(frame * 0.24) * 14 // gestures up toward whiteboard
          : 22 + Math.cos(frame * 0.22) * 16
    : mood === 'thinking'
      ? -126
      : -10;

  const skin = '#F2C6A0';
  const skinShadow = '#E3AF86';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `translateY(${bounce}px) scale(${isSpeaking ? 1.06 : 0.94})`,
        opacity: isSpeaking ? 1 : 0.85,
      }}
    >
      <div
        style={{
          marginBottom: 8,
          padding: '6px 20px',
          borderRadius: 999,
          background: isSpeaking ? accent : '#FFFFFF',
          color: isSpeaking ? '#FFFFFF' : '#475569',
          border: `3.5px solid ${INK}`,
          fontSize: 22,
          fontWeight: 900,
        }}
      >
        {name.toUpperCase()}
      </div>

      <svg width="310" height="330" viewBox="0 0 310 330" style={{ overflow: 'visible' }}>
        {/* Floor shadow */}
        <ellipse cx="155" cy="316" rx="92" ry="13" fill="rgba(15,23,42,0.16)" />

        {/* PRIYA BACK HAIR — drawn BEHIND shoulders so it never looks like a beard */}
        {isPriya && (
          <path
            d="M 88 122 C 74 176 72 246 90 278 L 220 278 C 238 246 236 176 222 122 Z"
            fill="#271B18"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
        )}

        {/* LEFT ARM (animated) */}
        <g transform={`translate(90, 224) rotate(${leftArmAngle})`}>
          <path
            d="M 0 0 L -26 68"
            stroke={shirtColor}
            strokeWidth="28"
            strokeLinecap="round"
          />
          <path
            d="M 0 0 L -26 68"
            stroke={INK}
            strokeWidth="36"
            strokeLinecap="round"
            opacity="0.99"
            style={{ mixBlendMode: 'destination-over' }}
          />
          <path d="M 0 0 L -26 68" stroke={shirtColor} strokeWidth="26" strokeLinecap="round" />
          <circle cx="-29" cy="76" r="15" fill={skin} stroke={INK} strokeWidth="5" />
        </g>

        {/* RIGHT ARM (animated) */}
        <g transform={`translate(220, 224) rotate(${rightArmAngle})`}>
          <path
            d="M 0 0 L 26 68"
            stroke={INK}
            strokeWidth="36"
            strokeLinecap="round"
          />
          <path d="M 0 0 L 26 68" stroke={shirtColor} strokeWidth="26" strokeLinecap="round" />
          <circle cx="29" cy="76" r="15" fill={skin} stroke={INK} strokeWidth="5" />
          {/* Pointing finger when Priya explains */}
          {isPriya && isSpeaking && mood === 'explaining' && (
            <line
              x1="34"
              y1="66"
              x2="46"
              y2="46"
              stroke={skin}
              strokeWidth="10"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* TORSO / SHIRT */}
        <path
          d="M 80 310 Q 82 212 155 212 Q 228 212 230 310 Z"
          fill={shirtColor}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Collar / Kurti neckline */}
        {isPriya ? (
          <path
            d="M 132 214 L 155 244 L 178 214"
            fill="#FDE68A"
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 130 214 L 155 246 L 180 214"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}

        {/* HEAD GROUP */}
        <g transform={`rotate(${headTilt} 155 186)`}>
          {/* Neck */}
          <rect x="139" y="182" width="32" height="36" rx="10" fill={skinShadow} stroke={INK} strokeWidth="5" />

          {/* Ears + Priya earrings */}
          <circle cx="96" cy="130" r="14" fill={skinShadow} stroke={INK} strokeWidth="5" />
          <circle cx="214" cy="130" r="14" fill={skinShadow} stroke={INK} strokeWidth="5" />
          {isPriya && (
            <>
              <circle cx="96" cy="148" r="6" fill="#F59E0B" stroke={INK} strokeWidth="3.5" />
              <circle cx="214" cy="148" r="6" fill="#F59E0B" stroke={INK} strokeWidth="3.5" />
            </>
          )}

          {/* Face */}
          <ellipse cx="155" cy="126" rx="58" ry="62" fill={skin} stroke={INK} strokeWidth="6" />

          {/* Front Hair */}
          {isPriya ? (
            <path
              d="M 94 114 C 96 54 214 54 216 114 C 194 82 146 76 94 114 Z"
              fill="#271B18"
              stroke={INK}
              strokeWidth="5"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M 96 114 C 98 54 212 54 214 114 C 188 84 122 84 96 114 Z"
              fill="#1E293B"
              stroke={INK}
              strokeWidth="5"
              strokeLinejoin="round"
            />
          )}

          {/* Eyebrows */}
          <path
            d={mood === 'shocked' ? 'M 120 98 Q 132 88 144 98' : 'M 120 104 Q 132 98 144 104'}
            fill="none"
            stroke={INK}
            strokeWidth={isPriya ? 4 : 5.5}
            strokeLinecap="round"
          />
          <path
            d={mood === 'shocked' ? 'M 166 98 Q 178 88 190 98' : 'M 166 104 Q 178 98 190 104'}
            fill="none"
            stroke={INK}
            strokeWidth={isPriya ? 4 : 5.5}
            strokeLinecap="round"
          />

          {/* Eyes */}
          {blink ? (
            <>
              <line x1="124" y1="122" x2="142" y2="122" stroke={INK} strokeWidth="5" strokeLinecap="round" />
              <line x1="168" y1="122" x2="186" y2="122" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="133" cy="122" r={mood === 'shocked' ? 8 : 6.5} fill={INK} />
              <circle cx="177" cy="122" r={mood === 'shocked' ? 8 : 6.5} fill={INK} />
              <circle cx="135" cy="119" r="2.2" fill="#FFFFFF" />
              <circle cx="179" cy="119" r="2.2" fill="#FFFFFF" />
              {isPriya && (
                <>
                  <line x1="124" y1="115" x2="119" y2="111" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                  <line x1="186" y1="115" x2="191" y2="111" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                </>
              )}
            </>
          )}

          {/* Small bindi for Priya */}
          {isPriya && <circle cx="155" cy="101" r="3.2" fill="#DC2626" />}

          {/* Glasses for Priya */}
          {isPriya && (
            <g fill="none" stroke={INK} strokeWidth="4">
              <rect x="116" y="109" width="32" height="25" rx="8" />
              <rect x="162" y="109" width="32" height="25" rx="8" />
              <line x1="148" y1="121" x2="162" y2="121" />
            </g>
          )}

          {/* Blush */}
          <circle cx="118" cy="142" r="8" fill="#F43F5E" opacity="0.22" />
          <circle cx="192" cy="142" r="8" fill="#F43F5E" opacity="0.22" />

          {/* Mouth */}
          {mood === 'happy' && !isSpeaking ? (
            <path d="M 137 152 Q 155 170 173 152" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          ) : mood === 'thinking' && !isSpeaking ? (
            <line x1="143" y1="156" x2="169" y2="153" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          ) : (
            <ellipse
              cx="155"
              cy="156"
              rx={isSpeaking ? 13 : 11}
              ry={mouthH}
              fill={isPriya ? '#BE123C' : '#7F1D1D'}
              stroke={INK}
              strokeWidth="4"
            />
          )}
        </g>

        {/* Active speech dots */}
        {isSpeaking && (
          <g transform={`translate(${isPriya ? 26 : 236}, 46)`}>
            <circle cx="24" cy="24" r="21" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx="16" cy="24" r="3.5" fill={accent} />
            <circle cx="24" cy="24" r="3.5" fill={accent} />
            <circle cx="32" cy="24" r="3.5" fill={accent} />
          </g>
        )}
      </svg>
    </div>
  );
};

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
            padding: '12px 8px',
            borderRadius: 12,
            background: active ? accent : done ? INK : '#F1F5F9',
            color: active || done ? '#FFFFFF' : '#64748B',
            fontSize: 22,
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
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          gap: 28,
        }}
      >
        <div
          style={{
            padding: '10px 24px',
            borderRadius: 999,
            background: `${accent}18`,
            border: `2.5px solid ${accent}`,
            color: accent,
            fontSize: 26,
            fontWeight: 900,
            letterSpacing: 1.2,
          }}
        >
          {scene.kicker}
        </div>

        {scene.big_stat && (
          <div
            style={{
              fontSize: 122,
              lineHeight: 0.94,
              fontWeight: 900,
              color: accent,
              letterSpacing: -4,
              transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
            }}
          >
            {scene.big_stat}
          </div>
        )}

        <h1
          style={{
            fontSize: 60,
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
              padding: '20px 30px',
              borderRadius: 18,
              background: '#F8FAFC',
              border: `3.5px dashed ${INK}`,
              fontSize: 34,
              fontWeight: 800,
              color: '#1E293B',
            }}
          >
            {scene.subtext}
          </div>
        )}

        {(scene.analogy_line || metaphor) && (
          <div style={{ fontSize: 28, fontWeight: 800, color: '#475569' }}>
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
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
        <div style={{ fontSize: 26, fontWeight: 900, color: accent, letterSpacing: 1.4 }}>
          {scene.kicker}
        </div>
        <h2 style={{ fontSize: 52, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
          {scene.headline}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 8 }}>
          {steps.map((st, idx) => {
            const lit = idx === activeStep;
            return (
              <div
                key={st.code}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  padding: '26px 28px',
                  borderRadius: 20,
                  background: lit ? '#FFFBEB' : '#F8FAFC',
                  border: `3.5px solid ${lit ? accent : '#CBD5E1'}`,
                  transform: `scale(${lit ? 1.02 : 0.98})`,
                }}
              >
                <div
                  style={{
                    minWidth: 74,
                    height: 74,
                    borderRadius: 16,
                    background: lit ? accent : INK,
                    color: '#FFFFFF',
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
                  <div style={{ fontSize: 40, fontWeight: 900, color: INK, lineHeight: 1.08 }}>
                    {st.label}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 600, color: '#334155', marginTop: 6 }}>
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
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
        <div style={{ fontSize: 26, fontWeight: 900, color: accent, letterSpacing: 1.4 }}>
          {scene.kicker}
        </div>
        <h2 style={{ fontSize: 52, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
          {scene.headline}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 8 }}>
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
                  padding: '26px 26px',
                  borderRadius: 20,
                  background: lit ? '#FFFFFF' : '#F8FAFC',
                  borderLeft: `10px solid ${color}`,
                  border: `3.5px solid ${lit ? color : '#E2E8F0'}`,
                  transform: `scale(${lit ? 1.02 : 0.98})`,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 42, fontWeight: 900, color: INK, lineHeight: 1.08 }}>
                    {item.asset}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 600, color: '#475569', marginTop: 6 }}>
                    {item.note}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                  {item.move && (
                    <div style={{ fontSize: 38, fontWeight: 900, color }}>{item.move}</div>
                  )}
                  <div
                    style={{
                      padding: '8px 18px',
                      borderRadius: 10,
                      background: color,
                      color: '#FFFFFF',
                      fontSize: 24,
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

  return (
    <div
      style={{
        flex: 1,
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
          padding: '10px 24px',
          borderRadius: 999,
          background: accent,
          color: '#FFFFFF',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 1.2,
        }}
      >
        {scene.kicker}
      </div>
      <h2 style={{ fontSize: 58, fontWeight: 900, color: INK, margin: 0, lineHeight: 1.06 }}>
        {scene.headline}
      </h2>
      {scene.action_point && (
        <div
          style={{
            padding: '28px 34px',
            borderRadius: 20,
            background: '#F0FDF4',
            border: `4px solid ${accent}`,
            fontSize: 38,
            fontWeight: 800,
            color: INK,
            lineHeight: 1.28,
          }}
        >
          {scene.action_point}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%', marginTop: 10 }}>
        <div
          style={{
            padding: '18px 26px',
            borderRadius: 16,
            background: INK,
            color: '#FFFFFF',
            fontSize: 30,
            fontWeight: 900,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ color: '#FDE047', fontSize: 22 }}>FOLLOW ON IG</span>
          <span>{IG_HANDLE}</span>
        </div>
        <div
          style={{
            padding: '18px 26px',
            borderRadius: 16,
            background: accent,
            color: '#FFFFFF',
            fontSize: 30,
            fontWeight: 900,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 22, opacity: 0.92 }}>SUBSCRIBE ON YT</span>
          <span>{YT_HANDLE}</span>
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
  const isLastScene = currentIdx === props.scenes.length - 1;
  const sceneDurFrames = isLastScene
    ? Math.max(20, durationInFrames - sceneStartFrame)
    : Math.max(20, Math.round(((scene?.end || 10) - (scene?.start || 0)) * fps));

  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: bg, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(15,23,42,0.08) 2px, transparent 2px)',
          backgroundSize: '36px 36px',
        }}
      />

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: 'rgba(15,23,42,0.1)' }}>
        <div style={{ height: '100%', width: `${progress}%`, background: accent }} />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 44,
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
          height: 920,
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

      {/* CAPTION BAR */}
      {activeCaption && (
        <div
          style={{
            position: 'absolute',
            top: 1086,
            left: 52,
            right: 52,
            textAlign: 'center',
            zIndex: 10,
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

      {/* Compact studio desk floor */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 150,
          background: '#E2E8F0',
          borderTop: `5px solid ${INK}`,
        }}
      />

      {/* 2D CHARACTER DUO STAGE */}
      <div
        style={{
          position: 'absolute',
          bottom: 120,
          left: 36,
          right: 36,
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
          shirtColor="#DB2777"
          accent={accent}
        />
      </div>

      <Sequence from={0}>
        <Audio src={staticFile('voice.mp3')} />
      </Sequence>
    </AbsoluteFill>
  );
};