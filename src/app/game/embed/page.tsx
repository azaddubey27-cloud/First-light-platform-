import RoadRunnerGame from '../page';

export const metadata = {
  title: 'Dog Dash — First Light Arcade',
  robots: { index: false, follow: true },
};

export default function EmbeddedDogDash() {
  return <RoadRunnerGame embedded />;
}
