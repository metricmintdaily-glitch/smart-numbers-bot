import { Composition } from 'remotion';
import { MainVideo, VideoProps } from './MainVideo';

const defaultProps: VideoProps = {
  category: 'Market Impact',
  accent_color: '#F59E0B',
  durationInSeconds: 12,
  captions: [],
  scenes: [
    {
      id: 'hook',
      kicker: 'BREAKING SHIFT',
      headline: 'Crude Spikes, Markets Watch',
      big_stat: 'HIGH VOLATILITY',
      subtext: 'What it means for Indian investors',
      narration: 'Preview scene',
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
      durationInFrames: Math.ceil((props.durationInSeconds || 35) * 30),
    })}
  />
);
