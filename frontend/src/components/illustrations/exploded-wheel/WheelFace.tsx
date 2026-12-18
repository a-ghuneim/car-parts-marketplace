import { useId } from 'react';
import { around } from './geometry';

// Front view of the tyre and rim. The hero squashes it into perspective, the footer uses it flat.

export const TYRE_R = 230;
export const RIM_R = 152;
const SPOKE_COUNT = 5;

const INK = 'var(--ink)';

function buildSpokes() {
  // One twin spoke pointing up, repeated around the hub
  const left = 'M-30 -34 L-44 -142 L-18 -146 L-7 -42 Z';
  const right = 'M30 -34 L44 -142 L18 -146 L7 -42 Z';
  return Array.from({ length: SPOKE_COUNT }, (_, i) => ({ angle: (360 / SPOKE_COUNT) * i, d: left + right }));
}
const SPOKES = buildSpokes();
const BOLT_HOLES = around(5, 29, -54);

/** Only the spokes and hub, so it can be stacked to fake thickness */
export function Spokes({ fill, outlined = false }: { fill: string; outlined?: boolean }) {
  const shapes = (
    <>
      {SPOKES.map((s) => (
        <path key={s.angle} d={s.d} transform={`rotate(${s.angle})`} />
      ))}
      <circle r="50" />
    </>
  );
  return (
    <>
      {outlined && <g fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round">{shapes}</g>}
      <g fill={fill}>{shapes}</g>
    </>
  );
}

export function HubDetails() {
  return (
    <>
      <circle r="42" fill="var(--metal-2)" />
      {BOLT_HOLES.map(([u, v], i) => (
        <circle key={i} cx={u} cy={v} r="7.5" fill="var(--rubber-3)" />
      ))}
      <circle r="15" fill="var(--accent)" stroke={INK} strokeWidth="2" />
      <path d="M0 -8 6.9 -4V4L0 8-6.9 4V-4Z" fill={INK} />
    </>
  );
}

/** Tyre wall: a ring with the rim opening left open */
export function Sidewall() {
  const id = useId();
  const r = 190;
  return (
    <>
      <path
        fillRule="evenodd"
        fill="var(--rubber-2)"
        d={`M${-TYRE_R} 0a${TYRE_R} ${TYRE_R} 0 1 0 ${2 * TYRE_R} 0a${TYRE_R} ${TYRE_R} 0 1 0 ${-2 * TYRE_R} 0ZM${-RIM_R} 0a${RIM_R} ${RIM_R} 0 1 0 ${2 * RIM_R} 0a${RIM_R} ${RIM_R} 0 1 0 ${-2 * RIM_R} 0Z`}
      />
      <circle r={TYRE_R - 12} fill="none" stroke="var(--rubber-1)" strokeWidth="5" />
      <circle r={RIM_R + 12} fill="none" stroke="var(--rubber-1)" strokeWidth="3" />
      <path id={id} d={`M${-r + 5} 0a${r - 5} ${r - 5} 0 1 1 ${2 * (r - 5)} 0a${r - 5} ${r - 5} 0 1 1 ${-2 * (r - 5)} 0`} fill="none" />
      <text className="tyre-text">
        <textPath href={`#${id}`} startOffset="12%">PARTLINE</textPath>
      </text>
      <text className="tyre-text tyre-text--size">
        <textPath href={`#${id}`} startOffset="62%">205/55 R16 91V</textPath>
      </text>
    </>
  );
}

/** Rim edge: two rings around the opening */
export function RimLip() {
  return (
    <>
      <circle r={RIM_R - 3} fill="none" stroke={INK} strokeWidth="14" />
      <circle r={RIM_R - 3} fill="none" stroke="var(--metal-1)" strokeWidth="9" />
      <circle r={RIM_R - 9} fill="none" stroke="var(--metal-3)" strokeWidth="3" />
    </>
  );
}

/** The complete wheel seen straight on */
export default function WheelFace() {
  return (
    <>
      <circle r={RIM_R} fill="var(--rubber-3)" />
      <circle r="112" fill="none" stroke="var(--metal-4)" strokeWidth="40" opacity="0.55" />
      <Sidewall />
      <Spokes fill="var(--metal-2)" outlined />
      <RimLip />
      <HubDetails />
    </>
  );
}
