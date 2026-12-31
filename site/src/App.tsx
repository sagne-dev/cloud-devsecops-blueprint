import { Architecture } from './components/Architecture.tsx';
import { Costs } from './components/Costs.tsx';
import { Decisions } from './components/Decisions.tsx';
import { Failures } from './components/Failures.tsx';
import { Flight } from './components/Flight.tsx';
import { Footer } from './components/Footer.tsx';
import { Hero } from './components/Hero.tsx';
import { Proof } from './components/Proof.tsx';
import { RunIt } from './components/RunIt.tsx';
import { Security } from './components/Security.tsx';
import { Status } from './components/Status.tsx';

export function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <Hero />
      <main id="main">
        <Status />
        <Flight />
        <Proof />
        <Security />
        <Architecture />
        <Failures />
        <Costs />
        <Decisions />
        <RunIt />
      </main>
      <Footer />
    </>
  );
}
