import { m, type MotionValue } from 'motion/react';
import type { ReactNode } from 'react';
import { around, barrel, extrudeSides, projectX, ring, sideArc, sideLines, slab, SQUASH, toPath } from './geometry';
import { HubDetails, RIM_R, RimLip, Sidewall, Spokes, TYRE_R } from './WheelFace';

// Each part is drawn around its own origin on the axle. Paths are built once, at import time.

const INK = 'var(--ink)';
const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' } as const;

/** Draws its children flat, then tilts them into the view at depth z */
function Face({ z, children }: { z: number; children: ReactNode }) {
  return <g transform={`translate(${projectX(0, z)} 0) scale(${SQUASH} 1)`}>{children}</g>;
}

/** Turns its children around the axle. The clear circle keeps the pivot dead centre. */
function Spin({ angle, children }: { angle: MotionValue<number>; children: ReactNode }) {
  return (
    <m.g style={{ rotate: angle }}>
      <circle r={TYRE_R} fill="none" />
      {children}
    </m.g>
  );
}

export function MaterialDefs() {
  return (
    <defs>
      <linearGradient id="xw-metal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--metal-2)" />
        <stop offset=".18" stopColor="var(--metal-1)" />
        <stop offset=".42" stopColor="var(--metal-2)" />
        <stop offset=".78" stopColor="var(--metal-4)" />
        <stop offset="1" stopColor="var(--metal-3)" />
      </linearGradient>
      <linearGradient id="xw-face" x1="0" y1="0" x2=".7" y2="1">
        <stop offset="0" stopColor="var(--metal-1)" />
        <stop offset=".5" stopColor="var(--metal-2)" />
        <stop offset="1" stopColor="var(--metal-3)" />
      </linearGradient>
      <linearGradient id="xw-rubber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--rubber-1)" />
        <stop offset=".35" stopColor="var(--rubber-2)" />
        <stop offset="1" stopColor="var(--rubber-3)" />
      </linearGradient>
      <linearGradient id="xw-caliper" x1="0" y1="0" x2=".25" y2="1">
        <stop offset="0" stopColor="var(--caliper-1)" />
        <stop offset=".35" stopColor="var(--caliper-2)" />
        <stop offset="1" stopColor="var(--caliper-3)" />
      </linearGradient>
    </defs>
  );
}

/** Side walls of an extruded shape, outlined once around the outside */
function Sides({ d, fill }: { d: string; fill: string }) {
  return (
    <>
      <path d={d} fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d={d} fill={fill} stroke={fill} strokeWidth="0.75" />
    </>
  );
}

/* ---------- Wheel hub ---------- */
const STUDS = around(5, 52, -54);

export function Hub() {
  return (
    <>
      <path d={barrel(46, -78, -8)} fill="url(#xw-metal)" {...line} />
      <path d={sideArc(46, -58) + sideArc(46, -50)} fill="none" stroke="var(--metal-4)" strokeWidth="2" />
      <path d={barrel(78, -10, 6)} fill="url(#xw-metal)" {...line} />
      <path d={ring(78, 6)} fill="url(#xw-face)" {...line} />
      {STUDS.map(([u, v], i) => (
        <g key={i} transform={`translate(${u * SQUASH} ${v})`}>
          <path d={barrel(7, 6, 48)} fill="var(--metal-2)" {...line} />
          <path d={sideLines(7, 18, 46, 1) + [22, 28, 34, 40].map((z) => sideArc(7, z)).join('')} fill="none" stroke="var(--metal-4)" strokeWidth="1.5" />
          <path d={ring(7, 48)} fill="var(--metal-1)" {...line} strokeWidth={1.5} />
        </g>
      ))}
      <path d={barrel(26, 6, 34)} fill="url(#xw-metal)" {...line} />
      <path d={ring(26, 34)} fill="var(--metal-2)" {...line} />
      <path d={ring(14, 34)} fill="var(--rubber-2)" />
    </>
  );
}

/* ---------- Brake disc ---------- */
const DISC_R = 140;
const DRILLED = [100, 113, 126].flatMap((radius, row) => around(12, radius, row * 9));
const HAT_BOLTS = around(5, 52, -54);

export function Disc() {
  return (
    <>
      <path d={barrel(DISC_R, -16, 14)} fill="var(--rubber-2)" {...line} />
      <path d={sideLines(DISC_R, -8, 5, 34)} fill="none" stroke="var(--metal-3)" strokeWidth="3" />
      <path d={barrel(DISC_R, -16, -8)} fill="none" stroke="var(--metal-3)" strokeWidth="1" />
      <path d={barrel(DISC_R, 5, 14)} fill="url(#xw-metal)" {...line} />
      <path d={ring(DISC_R, 14)} fill="url(#xw-face)" {...line} />
      <path d={ring(133, 14) + ring(90, 14)} fill="none" stroke="var(--metal-3)" strokeWidth="1.5" />
      <Face z={14}>
        {DRILLED.map(([u, v], i) => <circle key={i} cx={u} cy={v} r="4" fill="var(--rubber-2)" />)}
      </Face>
      <path d={barrel(76, 14, 42)} fill="url(#xw-metal)" {...line} />
      <path d={ring(76, 42)} fill="var(--metal-2)" {...line} />
      <Face z={42}>
        {HAT_BOLTS.map(([u, v], i) => <circle key={i} cx={u} cy={v} r="9" fill="var(--rubber-2)" />)}
      </Face>
      <path d={ring(27, 42)} fill="var(--rubber-2)" {...line} />
    </>
  );
}

/* ---------- Brake pads ---------- */
const PAD_PLATE = slab(146, 90, -158, -98, 5);
const PAD_LINING = slab(141, 95, -154, -102, 4);

function Pad({ z }: { z: number }) {
  return (
    <>
      <Sides d={extrudeSides(PAD_LINING, z - 18, z)} fill="var(--rubber-1)" />
      <Sides d={extrudeSides(PAD_PLATE, z, z + 8)} fill="var(--metal-4)" />
      <path d={toPath(PAD_PLATE, z + 8)} fill="url(#xw-face)" {...line} />
    </>
  );
}

const [PIN_A, PIN_B] = [around(1, 118, -146)[0]!, around(1, 118, -110)[0]!];

export function Pads() {
  return (
    <>
      <Pad z={-34} />
      <Pad z={26} />
      <Face z={34}>
        <circle cx={PIN_A[0]} cy={PIN_A[1]} r="6" fill="var(--metal-4)" stroke={INK} strokeWidth="2" />
        <circle cx={PIN_B[0]} cy={PIN_B[1]} r="6" fill="var(--metal-4)" stroke={INK} strokeWidth="2" />
      </Face>
    </>
  );
}

/* ---------- Caliper ---------- */
const CALIPER_BODY = slab(172, 84, -168, -88, 9);
const CALIPER_SIDES = extrudeSides(CALIPER_BODY, -44, 46);
const PISTONS = [around(1, 122, -147)[0]!, around(1, 122, -109)[0]!];
const CALIPER_RIB = slab(166, 150, -156, -100, 3);

export function Caliper() {
  return (
    <>
      <Sides d={CALIPER_SIDES} fill="url(#xw-caliper)" />
      <path d={toPath(CALIPER_BODY, 46)} fill="var(--caliper-2)" {...line} />
      <path d={toPath(CALIPER_RIB, 46)} fill="var(--caliper-1)" />
      <Face z={46}>
        {PISTONS.map(([u, v], i) => (
          <g key={i} transform={`translate(${u} ${v})`}>
            <circle r="27" fill="var(--caliper-3)" />
            <circle r="23" fill="var(--caliper-1)" />
            <circle r="15" fill="var(--caliper-2)" />
            <path d="M0 -9 7.8 -4.5V4.5L0 9-7.8 4.5V-4.5Z" fill="var(--metal-2)" stroke={INK} strokeWidth="1.5" />
          </g>
        ))}
      </Face>
    </>
  );
}

/* ---------- Wheel ---------- */
const TYRE_BACK = -82;
const TYRE_FRONT = 68;
const FACE_Z = 78;
const RIM_Z = 70;

/** The inside of the rim. Painted before the disc so the brakes show through the spokes. */
export function WheelInside() {
  return (
    <>
      <path d={ring(RIM_R, RIM_Z)} fill="var(--rubber-3)" />
      <clipPath id="xw-rim-opening"><path d={ring(RIM_R, RIM_Z)} /></clipPath>
      <g clipPath="url(#xw-rim-opening)">
        <path d={ring(RIM_R - 4, 10)} fill="none" stroke="var(--metal-4)" strokeWidth="12" />
        <path d={ring(RIM_R - 8, -40)} fill="none" stroke="var(--rubber-1)" strokeWidth="20" />
      </g>
    </>
  );
}

const TREAD = `${barrel(TYRE_R, TYRE_BACK, TYRE_FRONT)}${ring(RIM_R, RIM_Z)}`;
const TREAD_GROOVES = [-44, -12, 22].map((z) => sideArc(TYRE_R, z)).join('');
const TREAD_BLOCKS =
  sideLines(TYRE_R, TYRE_BACK, -52, 30, 4) + sideLines(TYRE_R, -38, -18, 30, -3) + sideLines(TYRE_R, -6, 16, 30, 3) + sideLines(TYRE_R, 30, TYRE_FRONT, 30, -4);

export function WheelOutside({ angle }: { angle: MotionValue<number> }) {
  return (
    <>
      <path d={TREAD} fillRule="evenodd" fill="url(#xw-rubber)" {...line} />
      <clipPath id="xw-tread"><path d={barrel(TYRE_R, TYRE_BACK, TYRE_FRONT)} /></clipPath>
      <g clipPath="url(#xw-tread)" fill="none" stroke="var(--rubber-3)">
        <path d={TREAD_BLOCKS} strokeWidth="3" />
        <path d={TREAD_GROOVES} strokeWidth="6" />
      </g>
      <Face z={FACE_Z - 6}><Spin angle={angle}><Sidewall /></Spin></Face>
      {/* Darker copies behind the front face give the spokes their thickness */}
      <g clipPath="url(#xw-rim-opening)">
        <Face z={RIM_Z - 18}><Spin angle={angle}><Spokes fill="var(--metal-4)" outlined /></Spin></Face>
        <Face z={RIM_Z - 10}><Spin angle={angle}><Spokes fill="var(--metal-4)" /></Spin></Face>
      </g>
      <Face z={RIM_Z}>
        <Spin angle={angle}>
          <Spokes fill="url(#xw-face)" outlined />
          <HubDetails />
        </Spin>
        <RimLip />
      </Face>
    </>
  );
}

/* ---------- Lug nuts ---------- */
const NUT_POINTS = around(5, 29, -54);
const HEX = 'M0 -13 11.3 -6.5V6.5L0 13-11.3 6.5V-6.5Z';
const NUT_LAYERS = Array.from({ length: 11 }, (_, i) => RIM_Z + 2 + i * 1.8);

/** Every layer of every nut, stacked to look solid */
function NutStack({ angle, stroke, strokeWidth }: { angle: MotionValue<number>; stroke: string; strokeWidth: number }) {
  return (
    <>
      {NUT_LAYERS.map((z) => (
        <Face key={z} z={z}>
          <Spin angle={angle}>
            {NUT_POINTS.map(([u, v], i) => (
              <path key={i} d={HEX} transform={`translate(${u} ${v})`} fill="var(--metal-3)" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
            ))}
          </Spin>
        </Face>
      ))}
    </>
  );
}

export function LugNuts({ angle }: { angle: MotionValue<number> }) {
  return (
    <>
      <NutStack angle={angle} stroke={INK} strokeWidth={4} />
      <NutStack angle={angle} stroke="var(--metal-3)" strokeWidth={0.5} />
      <Face z={RIM_Z + 22}>
        <Spin angle={angle}>
          {NUT_POINTS.map(([u, v], i) => (
            <g key={i} transform={`translate(${u} ${v})`}>
              <path d={HEX} fill="var(--metal-1)" {...line} />
              <circle r="6.5" fill="var(--rubber-2)" />
            </g>
          ))}
        </Spin>
      </Face>
    </>
  );
}
