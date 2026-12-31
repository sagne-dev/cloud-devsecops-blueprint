import { useRef } from 'react';
import { gates, type Gate } from '../content/gates.ts';
import { photos } from '../content/photos.ts';
import { LockStage } from './LockStage.tsx';
import { ArrowLink } from './Link.tsx';
import { Picture } from './Picture.tsx';

const openGates = gates.filter((gate) => gate.opened).length;

export function Flight() {
  const steps = useRef<HTMLOListElement>(null);
  return (
    <section className="flight" id="gates" aria-labelledby="gates-title">
      <div className="flight-intro">
        <Picture
          photo={photos.chamber}
          className="flight-photo"
          sizes="(min-width: 60rem) 60vw, 100vw"
        />
        <div>
          <h2 id="gates-title">A change travels like a ship through locks</h2>
          <p>
            A lock lifts a ship one step at a time. The gate ahead stays shut until the water is
            level, and nobody can talk it open. Here, each check is a gate and your change is the
            ship.
          </p>
          <p>
            Scroll to take one upstream. The first seven gates run side by side on GitHub, in about
            two minutes. They are drawn one after another so that each gets its turn.
          </p>
        </div>
      </div>
      <div className="flight-run">
        <div className="stage-frame">
          <LockStage gateCount={gates.length} openGates={openGates} steps={steps} />
        </div>
        <ol className="gate-list" ref={steps}>
          {gates.map((gate, index) => (
            <GateStep key={gate.name} gate={gate} number={index + 1} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function GateStep({ gate, number }: { gate: Gate; number: number }) {
  return (
    <li className={gate.opened ? 'gate' : 'gate gate-closed'}>
      <div className="gate-card">
        <h3>
          <span className="gate-number">{number}</span>
          {gate.name}
        </h3>
        {!gate.opened && <p className="gate-state">This gate has never opened</p>}
        <p className="gate-what">{gate.what}</p>
        <p>{gate.detail}</p>
        <dl>
          <div>
            <dt>Stops</dt>
            <dd>{gate.stops}</dd>
          </div>
          <div>
            <dt>With</dt>
            <dd>{gate.tools}</dd>
          </div>
        </dl>
        <ArrowLink href={gate.link.href}>{gate.link.label}</ArrowLink>
      </div>
    </li>
  );
}
