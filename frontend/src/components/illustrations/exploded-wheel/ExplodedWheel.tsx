import { animate, m, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { easeInOut } from '@/lib/motion';
import { PART_LINKS, type PartId } from './partLinks';
import { Caliper, Disc, Hub, LugNuts, MaterialDefs, Pads, WheelInside, WheelOutside } from './parts';
import './exploded-wheel.css';

interface SceneLayout {
  viewBox: string;
  axisY: number;
  /** Where the wheel sits. Every other part travels to this point. */
  home: number;
  /** Taken-apart position of each part along the axle */
  x: Record<PartId, number>;
}

const WIDE: SceneLayout = {
  viewBox: '0 0 1440 560',
  axisY: 262,
  home: 1075,
  x: { hub: 190, disc: 394, pads: 616, caliper: 806, wheel: 1075, nuts: 1262 },
};

const COMPACT: SceneLayout = {
  viewBox: '0 0 850 560',
  axisY: 290,
  home: 580,
  x: { hub: 92, disc: 208, pads: 338, caliper: 424, wheel: 580, nuts: 730 },
};

/** Sideways nudge that centres a label under a part drawn off its own origin */
const LABEL_OFFSET: Partial<Record<PartId, number>> = { pads: -30, caliper: -36, nuts: 78 };

/** Share of the timeline each part waits for, so the disc seats first and the nuts last */
const SEATING: Record<PartId, [start: number, end: number]> = {
  hub: [0.42, 1],
  disc: [0.34, 1],
  pads: [0.24, 0.94],
  caliper: [0.16, 0.88],
  wheel: [0, 1],
  nuts: [0, 0.62],
};

interface ExplodedWheelProps {
  /** true puts the parts together, false takes them apart */
  assembled: boolean;
  /** Optional 0 to 1 scroll progress: the parts close up as it reaches 1 */
  progress?: MotionValue<number>;
}

/** A wheel and brake assembly, taken apart along its axle. Every part links to its shop page. */
export default function ExplodedWheel({ assembled, progress }: ExplodedWheelProps) {
  const reduceMotion = useReducedMotion();
  const compact = useMediaQuery('(max-width: 1023px)');
  const scene = compact ? COMPACT : WIDE;

  const still = useMotionValue(0);
  const scroll = progress ?? still;
  const apart = useMotionValue(0);
  const spin = useMotionValue(0);
  const nudge = useSpring(0, { stiffness: 60, damping: 18 });

  const firstRun = useRef(true);
  useEffect(() => {
    const target = assembled ? 0 : 1;
    if (reduceMotion) {
      apart.set(target);
      return;
    }
    const delay = firstRun.current ? 0.45 : 0;
    const moves = [animate(apart, target, { duration: 1.5, delay, ease: easeInOut })];
    // Once everything is bolted on, the wheel spins freely and slows down
    if (assembled) moves.push(animate(spin, spin.get() + 792, { duration: 3.2, delay: 1.1, ease: [0.1, 0.7, 0.1, 1] }));
    return () => {
      moves.forEach((move) => move.stop());
      firstRun.current = false;
    };
  }, [assembled, apart, spin, reduceMotion]);

  const spread = useTransform([apart, scroll, nudge], ([a = 0, s = 0, n = 0]: number[]) => {
    const value = a * (1 - s);
    return value + n * value;
  });
  const angle = useTransform([spread, spin], ([s = 0, free = 0]: number[]) => (1 - s) * 126 + free);
  const labelOpacity = useTransform(spread, [0.7, 0.95], [0, 1]);

  // The parts breathe slightly apart as the pointer moves across the drawing
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    nudge.set(((event.clientX - box.left) / box.width - 0.5) * -0.09);
  };

  const shared = { scene, spread, labelOpacity };

  return (
    <svg
      className="xw"
      viewBox={scene.viewBox}
      role="group"
      aria-label="Wheel and brake parts. Choose a part to shop for it."
      onPointerMove={onPointerMove}
      onPointerLeave={() => nudge.set(0)}
    >
      <MaterialDefs />
      <path className="xw__axis" d={`M-1600 ${scene.axisY}H3400`} />
      <g transform={`translate(0 ${scene.axisY})`}>
        <Travel id="wheel" {...shared}><WheelInside /></Travel>
        <Part id="hub" radius={78} {...shared}><Hub /></Part>
        <Part id="disc" radius={140} {...shared}><Disc /></Part>
        <Part id="pads" radius={8} {...shared}><Pads /></Part>
        <Part id="caliper" radius={8} {...shared}><Caliper /></Part>
        <Part id="wheel" radius={230} {...shared}><WheelOutside angle={angle} /></Part>
        <Part id="nuts" radius={50} {...shared}><LugNuts angle={angle} /></Part>
      </g>
    </svg>
  );
}

interface TravelProps {
  id: PartId;
  scene: SceneLayout;
  spread: MotionValue<number>;
  children: ReactNode;
}

/** Slides a part along the axle between its taken-apart and fitted positions */
function Travel({ id, scene, spread, children }: TravelProps) {
  const x = useTransform(spread, (value) => {
    const [start, end] = SEATING[id];
    const local = Math.min(Math.max((value - start) / (end - start), 0), 1.06);
    return scene.home + (scene.x[id] - scene.home) * local;
  });
  return <m.g style={{ x }}>{children}</m.g>;
}

interface PartProps extends TravelProps {
  /** Lowest point of the part, so the label clears it */
  radius: number;
  labelOpacity: MotionValue<number>;
}

function Part({ radius, labelOpacity, children, ...travel }: PartProps) {
  const label = PART_LINKS[travel.id];
  const width = label.text.length * 10.4 + 30;
  return (
    <Travel {...travel}>
      <Link to={label.url} className="xw-part" aria-label={`Shop ${label.text.toLowerCase()}`}>
        <g className="xw-part__body">{children}</g>
        <m.g className="xw-part__label" style={{ opacity: labelOpacity }} aria-hidden="true">
          <g transform={`translate(${LABEL_OFFSET[travel.id] ?? 0} ${radius + 22})`}>
            <path className="xw-part__leader" d="M0 -16V0" />
            <rect x={-width / 2} y="0" width={width} height="34" rx="6" />
            <text y="23" textAnchor="middle">{label.text}</text>
          </g>
        </m.g>
      </Link>
    </Travel>
  );
}
