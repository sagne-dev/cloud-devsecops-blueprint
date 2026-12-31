import { useEffect, useRef, type RefObject } from 'react';
import {
  cameraPosition,
  chamberWidth,
  depth,
  gateOffset,
  progressAt,
  rise,
  shipPosition,
  waterLevel,
} from '../lib/lock-flight.ts';

interface LockStageProps {
  gateCount: number;
  openGates: number;
  steps: RefObject<HTMLOListElement | null>;
}

const view = { width: 900, height: 1000, shipX: 400, shipY: 610 };

/** Side view of the lock flight. It moves with the reader, and is hidden from screen readers. */
export function LockStage({ gateCount, openGates, steps }: LockStageProps) {
  const world = useRef<SVGGElement>(null);
  const ship = useRef<SVGGElement>(null);

  useEffect(() => {
    const scene = world.current;
    const vessel = ship.current;
    const list = steps.current;
    if (!scene || !vessel || !list) return;

    const gates = [...scene.querySelectorAll<SVGGElement>('[data-gate]')];
    const waters = [...scene.querySelectorAll<SVGGElement>('[data-water]')];
    const lamps = [...scene.querySelectorAll<SVGCircleElement>('[data-lamp]')];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = -1;
    let frame = 0;
    let before = 0;

    const draw = (progress: number) => {
      const camera = cameraPosition(progress, gateCount);
      const position = shipPosition(progress, openGates);
      const passable = Math.min(progress, openGates);
      scene.setAttribute(
        'transform',
        `translate(${view.shipX - camera.x} ${view.shipY - camera.y})`,
      );
      vessel.setAttribute('transform', `translate(${position.x} ${position.y})`);
      gates.forEach((gate, index) => {
        gate.setAttribute('transform', `translate(0 ${gateOffset(index, passable)})`);
      });
      waters.forEach((water, index) => {
        water.setAttribute('transform', `translate(0 ${waterLevel(index, passable)})`);
      });
      lamps.forEach((lamp, index) => {
        lamp.classList.toggle('lamp-go', index < openGates && progress - index > 0.5);
      });
    };

    const step = (now: number) => {
      const target = progressAt(
        innerHeight * 0.55,
        [...list.children].map((child) => child.getBoundingClientRect()),
      );
      // Follow with a little weight, like a ship. Jump when motion is unwanted.
      const pull = 1 - Math.exp((before - now) / 110);
      before = now;
      shown = shown < 0 || calm.matches ? target : shown + (target - shown) * pull;
      if (Math.abs(target - shown) < 0.0005) shown = target;
      draw(shown);
      frame = shown === target ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (frame) return;
      before = performance.now() - 16;
      frame = requestAnimationFrame(step);
    };

    wake();
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', wake);
      removeEventListener('resize', wake);
    };
  }, [gateCount, openGates, steps]);

  const start = cameraPosition(0, gateCount);
  const chambers = Array.from({ length: gateCount }, (_, index) => index);

  return (
    <svg
      className="stage"
      viewBox={`0 0 ${view.width} ${view.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="stage-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#1257ad" />
          <stop offset="0.72" stopColor="#8fc0ea" />
        </linearGradient>
      </defs>
      <rect x={-1000} width={2900} height={view.height} fill="url(#stage-sky)" />
      <g ref={world} transform={`translate(${view.shipX - start.x} ${view.shipY - start.y})`}>
        {[-1, ...chambers, gateCount].map((index) => (
          <Basin key={index} index={index} flooded={index <= openGates} />
        ))}
        {chambers.map((index) => (
          <Gate key={index} index={index} />
        ))}
        <g ref={ship} transform={`translate(${shipPosition(0, openGates).x} 0)`}>
          <Ship />
        </g>
        {[-1, ...chambers, gateCount].map((index) => (
          <Ground key={index} index={index} />
        ))}
        {chambers.map((index) => (
          <Tower key={index} index={index} open={index < openGates} />
        ))}
      </g>
    </svg>
  );
}

/** The far wall of a chamber, and the water in front of it. */
function Basin({ index, flooded }: { index: number; flooded: boolean }) {
  const x = index * chamberWidth;
  const floor = -rise * index + depth;
  const rim = floor - depth - rise - 26;
  const water = index < 0 ? 0 : waterLevel(index, 0);
  const lines = [0.25, 0.5, 0.75].map((part) => `M${x + chamberWidth * part} ${rim}V${floor}`);
  const posts = Array.from({ length: 12 }, (_, post) => `M${x + 24 + post * 47} ${rim}v-30`);
  return (
    <g>
      <path className="stage-rail" d={`M${x} ${rim - 30}h${chamberWidth}${posts.join('')}`} />
      <rect className="stage-wall" x={x} y={rim} width={chamberWidth + 1} height={floor - rim} />
      <rect className="stage-rim" x={x} y={rim} width={chamberWidth + 1} height={9} />
      <path className="stage-wall-joint" d={lines.join('')} />
      {flooded && (
        <g data-water={index < 0 ? undefined : index} transform={`translate(0 ${water})`}>
          <rect className="stage-water" x={x} width={chamberWidth + 1} height={depth + rise + 20} />
          <rect className="stage-surface" x={x} width={chamberWidth + 1} height={5} />
          <path
            className="stage-ripple"
            d={`M${x + 60} 24h70M${x + 210} 42h110M${x + 390} 22h54M${x + 440} 58h80M${x + 96} 66h60`}
          />
        </g>
      )}
    </g>
  );
}

function Ground({ index }: { index: number }) {
  const x = index * chamberWidth;
  const top = -rise * index + depth;
  return (
    <g>
      <rect className="stage-ground" x={x - 14} y={top} width={chamberWidth + 28} height={1400} />
      <path
        className="stage-joint"
        d={`M${x - 14} ${top + 64}h${chamberWidth + 28}M${x - 14} ${top + 160}h${chamberWidth + 28}M${x + 130} ${top + 64}v96M${x + 410} ${top + 64}v96`}
      />
    </g>
  );
}

/** The rails and the panel that slides up between them. */
function Gate({ index }: { index: number }) {
  const x = (index + 1) * chamberWidth;
  const high = -rise * (index + 1);
  const floor = -rise * index + depth;
  const top = high - 30;
  const ribs = [30, 72, 114, 156, 198].map((y) => `M${x - 22} ${top + y}h44`);
  return (
    <g>
      <path
        className="stage-post"
        d={`M${x - 30} ${high - 150}V${floor}M${x + 30} ${high - 150}V${floor}`}
      />
      <g data-gate={index}>
        <rect className="stage-gate" x={x - 23} y={top} width={46} height={floor - top} />
        <path className="stage-gate-rib" d={ribs.join('')} />
      </g>
    </g>
  );
}

function Tower({ index, open }: { index: number; open: boolean }) {
  const x = (index + 1) * chamberWidth;
  const bottom = -rise * (index + 1) - 132;
  const top = bottom - 262;
  const panels = [86, 116, 146, 176, 206, 236].map((y) => `M${x - 44} ${top + y}h88`);
  return (
    <g className={open ? undefined : 'tower-waiting'}>
      <rect className="tower-side" x={x - 44} y={top + 60} width={88} height={202} />
      <path className="tower-panel" d={panels.join('')} />
      <rect className="tower-shade" x={x + 18} y={top + 60} width={26} height={202} />
      <rect className="tower-side" x={x - 60} y={top} width={120} height={66} />
      <rect className="tower-shade" x={x + 34} y={top} width={26} height={66} />
      <rect className="tower-roof" x={x - 64} y={top - 7} width={128} height={8} />
      <path className="tower-mast" d={`M${x - 30} ${top - 7}v-46M${x - 18} ${top - 7}v-24`} />
      <path
        className="tower-glass"
        d={`M${x - 52} ${top + 18}h22v26h-22zm27 0h22v26h-22zm27 0h22v26h-22zm27 0h22v26h-22z`}
      />
      <text className="tower-number" x={x - 2} y={top + 150}>
        {index + 1}
      </text>
      <rect className="lamp-box" x={x - 24} y={top + 184} width={44} height={44} rx={5} />
      <circle data-lamp={index} className="lamp" cx={x - 2} cy={top + 206} r={13} />
    </g>
  );
}

const cargo = [
  { x: -118, row: 0, tone: 'light' },
  { x: -50, row: 0, tone: 'gold' },
  { x: 18, row: 0, tone: 'light' },
  { x: 86, row: 0, tone: 'blue' },
  { x: -118, row: 1, tone: 'blue' },
  { x: -50, row: 1, tone: 'light' },
] as const;

function Ship() {
  return (
    <g>
      {cargo.map((box) => (
        <g key={`${box.x}-${box.row}`} transform={`translate(${box.x} ${-68 - box.row * 35})`}>
          <rect className={`cargo cargo-${box.tone}`} width={66} height={34} />
          <path className="cargo-rib" d="M11 5v24M22 5v24M33 5v24M44 5v24M55 5v24" />
        </g>
      ))}
      <path className="ship-mast" d="M-164 -104v-26M-152 -104v-14M176 -34v-26" />
      <path className="ship-house" d="M-204 -34v-38h12v-32h54v70z" />
      <path
        className="ship-glass"
        d="M-186 -96h12v17h-12zm16 0h12v17h-12zm16 0h12v17h-12zM-196 -62h9v9h-9zm16 0h9v9h-9zm16 0h9v9h-9z"
      />
      <path className="ship-hull" d="M-216 -34H190Q184 -4 160 36H-196Q-216 36 -216 14Z" />
      <path className="ship-line" d="M-216 14H175Q168 26 160 36H-196Q-216 36 -216 14Z" />
      <path className="ship-band" d="M-216 -34H190L188 -25H-216Z" />
      <text className="ship-name" x={-16} y={5}>
        PULL REQUEST 3
      </text>
    </g>
  );
}
