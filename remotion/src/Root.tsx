import { Composition } from 'remotion';
import { MainVideo, VideoProps } from './MainVideo';

const defaultProps: VideoProps = {
  category: 'Stocks & Economy',
  series_tag: 'MONEY STORY • PART 1',
  accent_color: '#10B981',
  visual_metaphor: 'open market currency valve',
  has_real_data: false,
  real_data_points: [],
  durationInSeconds: 12,
  captions: [{ text: 'RBI changed the rule.', start: 0, end: 2.2 }],
  scenes: [
    {
      id: 'hook',
      kicker: 'KEY SHIFT',
      headline: 'RBI Eases Dollar Rules',
      big_stat: 'RULE WATCH',
      subtext: 'What it means for oil refiners and the rupee',
      chart_trend: 'none',
      narration: 'RBI just changed how oil refiners buy dollars.',
      start: 0,
      end: 12,
    },
  ],
};

export const RemotionRoot = () => (
  <Composition
    id="MainVideo"
    component={MainVideo}
    width={1080}
    height={1920}
    fps={30}
    defaultProps={defaultProps}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.ceil((props.durationInSeconds || 30) * 30),
    })}
  />
);