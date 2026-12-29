import { Composition } from 'remotion';
import { MainVideo, VideoProps } from './MainVideo';

const defaultProps: VideoProps = {
  category: 'Personal Finance',
  accent_color: '#10B981',
  hook: 'Where Every Rupee Goes',
  subhook: 'A quick 2026 cost breakdown',
  visual_type: 'bar_chart',
  headline_stat: '3.4x',
  data_points: [
    { label: 'Housing', value: 85, display: '42%' },
    { label: 'Food & Daily', value: 55, display: '26%' },
    { label: 'Investments', value: 42, display: '20%' },
  ],
  takeaway: 'Automate savings before lifestyle costs grow.',
  durationInSeconds: 12,
  captions: [],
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
